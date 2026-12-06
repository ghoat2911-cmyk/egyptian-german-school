"""Egyptian German School platform — local and production web server.

Run with:  python server.py
Then open: http://127.0.0.1:8000

Deployment (Render, Docker, VPS):
  EGS_HOST=0.0.0.0 EGS_PRODUCTION=1 EGS_ADMIN_PASSWORD=... python server.py --no-browser
"""

import json
import mimetypes
import os
import sys
import threading
import urllib.parse
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from egs import api, auth, db

ROOT = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(ROOT, "static")
PRODUCTION = os.environ.get("EGS_PRODUCTION") == "1"
HOST = os.environ.get("EGS_HOST", "127.0.0.1")
PORT = int(os.environ.get("EGS_PORT") or os.environ.get("PORT") or "8000")
SECURE_COOKIES = os.environ.get(
    "EGS_SECURE_COOKIES", "1" if PRODUCTION else "0"
) == "1"
COOKIE_SECURE = "; Secure" if SECURE_COOKIES else ""
MAX_BODY = 4 * 1024 * 1024

MIME = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".ico": "image/x-icon",
    ".woff2": "font/woff2",
    ".txt": "text/plain; charset=utf-8",
}

SECURITY_HEADERS = {
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "same-origin",
    "X-Frame-Options": "SAMEORIGIN",
    "Content-Security-Policy": (
        "default-src 'self'; img-src 'self' data: blob:; "
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
        "font-src 'self' https://fonts.gstatic.com data:; "
        "script-src 'self'; connect-src 'self'; frame-ancestors 'self'"
    ),
}


def parse_cookies(header):
    cookies = {}
    for part in (header or "").split(";"):
        if "=" in part:
            key, value = part.split("=", 1)
            cookies[key.strip()] = value.strip()
    return cookies


class Handler(BaseHTTPRequestHandler):
    server_version = "EGSPlatform/1.0"

    # -- helpers -------------------------------------------------------
    def log_message(self, fmt, *args):
        if os.environ.get("EGS_VERBOSE"):
            sys.stderr.write("%s - %s\n" % (self.address_string(), fmt % args))

    def send_json(self, status, payload, extra_headers=None):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        for key, value in SECURITY_HEADERS.items():
            self.send_header(key, value)
        for key, value in (extra_headers or {}).items():
            self.send_header(key, value)
        self.end_headers()
        self.wfile.write(body)

    def send_file(self, path):
        if not os.path.isfile(path):
            self.send_json(404, {"error": "File not found."})
            return
        ext = os.path.splitext(path)[1].lower()
        content_type = MIME.get(ext) or mimetypes.guess_type(path)[0] or "application/octet-stream"
        with open(path, "rb") as fh:
            data = fh.read()
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-cache")
        for key, value in SECURITY_HEADERS.items():
            self.send_header(key, value)
        self.end_headers()
        self.wfile.write(data)

    def read_body(self):
        try:
            length = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            length = 0
        if length <= 0:
            return {}
        if length > MAX_BODY:
            raise api.ApiError(413, "Request body is too large.")
        raw = self.rfile.read(length)
        try:
            parsed = json.loads(raw.decode("utf-8") or "{}")
            return parsed if isinstance(parsed, dict) else {}
        except (ValueError, UnicodeDecodeError):
            raise api.ApiError(400, "Invalid JSON body.")

    def current_session_token(self):
        cookies = parse_cookies(self.headers.get("Cookie"))
        token = cookies.get(auth.COOKIE_NAME)
        if not token:
            authz = self.headers.get("Authorization") or ""
            if authz.lower().startswith("bearer "):
                token = authz[7:].strip()
        return token

    def do_OPTIONS(self):
        self.send_response(204)
        for key, value in SECURITY_HEADERS.items():
            self.send_header(key, value)
        self.end_headers()

    # -- routing -------------------------------------------------------
    def do_GET(self):
        self.handle_any("GET")

    def do_POST(self):
        self.handle_any("POST")

    def do_PATCH(self):
        self.handle_any("PATCH")

    def do_DELETE(self):
        self.handle_any("DELETE")

    def handle_any(self, method):
        parsed = urllib.parse.urlparse(self.path)
        path = urllib.parse.unquote(parsed.path)
        query = {k: v[0] for k, v in urllib.parse.parse_qs(parsed.query).items()}

        if path.startswith("/api/"):
            self.handle_api(method, path, query)
            return

        if method != "GET":
            self.send_json(405, {"error": "Method not allowed."})
            return

        if path in ("/", "/index.html", "/app"):
            self.send_file(os.path.join(STATIC_DIR, "index.html"))
            return
        if path == "/favicon.ico":
            self.send_file(os.path.join(STATIC_DIR, "assets", "logo.svg"))
            return

        safe_path = os.path.normpath(path.lstrip("/")).replace("\\", "/")
        if safe_path.startswith("..") or os.path.isabs(safe_path):
            self.send_json(403, {"error": "Forbidden."})
            return
        full = os.path.join(STATIC_DIR, safe_path)
        if os.path.commonpath([os.path.abspath(full), STATIC_DIR]) != STATIC_DIR:
            self.send_json(403, {"error": "Forbidden."})
            return
        self.send_file(full)

    def handle_api(self, method, path, query):
        token = self.current_session_token()
        try:
            body = self.read_body() if method in ("POST", "PATCH", "DELETE") else {}
            with db.get_db() as conn:
                user = auth.user_from_token(conn, token) if token else None
                if path == "/api/health":
                    self.send_json(200, {"ok": True})
                    return
                if not user and path not in ("/api/auth/login", "/api/auth/register"):
                    self.send_json(401, {"error": "Please sign in to continue."})
                    return
                query = dict(query)
                query["_token"] = token
                result = api.dispatch(conn, method, path, query, body, user) or {}
                # Persist before the response leaves the server so an immediate
                # follow-up request (e.g. register -> login) always sees the write.
                conn.commit()

                extra_headers = {}
                if result.get("session"):
                    new_token = result.pop("session")
                    extra_headers["Set-Cookie"] = (
                        f"{auth.COOKIE_NAME}={new_token}; Path=/; HttpOnly; "
                        f"SameSite=Lax; Max-Age={auth.SESSION_DAYS * 86400}{COOKIE_SECURE}"
                    )
                if result.get("clear_session"):
                    result.pop("clear_session")
                    extra_headers["Set-Cookie"] = (
                        f"{auth.COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; "
                        f"Max-Age=0{COOKIE_SECURE}"
                    )
                self.send_json(200, result, extra_headers)
        except api.ApiError as exc:
            self.send_json(exc.status, {"error": exc.message})
        except Exception as exc:  # pragma: no cover
            import traceback
            traceback.print_exc()
            self.send_json(500, {"error": "Something went wrong on the server.",
                                 "detail": str(exc) if os.environ.get("EGS_DEBUG") else None})


def main():
    seeded = db.init()
    api.auth  # keep import explicit for clarity
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    server.daemon_threads = True
    url = f"http://{HOST}:{PORT}"
    print("=" * 66)
    print("  Egyptian German School — Learning Platform")
    print("=" * 66)
    print(f"  Server:  {url}")
    print(f"  Data:    {db.DB_PATH}")
    print(f"  Mode:    {'production' if PRODUCTION else 'local demo'}")
    print(f"  Seed:    {'created demo school data' if seeded else 'existing database loaded'}")
    print("")
    if not PRODUCTION:
        print("  Demo accounts")
        print("  ------------------------------------------------")
        print("  Admin    admin@egs.edu.eg        Admin@123")
        print("  Teacher  sarah.mueller@egs.edu.eg Teacher@123")
        print("  Student  lina.hassan@egs.edu.eg  Student@123")
        print("  Parent   hassan.mahmoud@egs.edu.eg Parent@123")
    else:
        print("  Demo logins are disabled in production.")
        print("  Sign in with EGS_ADMIN_EMAIL / EGS_ADMIN_PASSWORD.")
    print("=" * 66)
    print("  Press Ctrl+C to stop the server.")
    print("")

    if "--no-browser" not in sys.argv:
        threading.Timer(0.9, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down...")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
