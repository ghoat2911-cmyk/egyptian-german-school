"""Password hashing and session helpers."""

import datetime
import hashlib
import secrets

from . import db

SESSION_DAYS = 14
COOKIE_NAME = "egs_session"


def now():
    return datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0).isoformat()


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(
        password.encode("utf-8"), salt=salt, n=2**14, r=8, p=1, dklen=32
    )
    return f"scrypt${salt.hex()}${digest.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        algo, salt_hex, digest_hex = stored.split("$")
        if algo != "scrypt":
            return False
        digest = hashlib.scrypt(
            password.encode("utf-8"),
            salt=bytes.fromhex(salt_hex),
            n=2**14,
            r=8,
            p=1,
            dklen=32,
        )
        return hmac_compare(digest.hex(), digest_hex)
    except Exception:
        return False


def hmac_compare(a: str, b: str) -> bool:
    return secrets.compare_digest(a.encode(), b.encode())


def create_session(db_conn, user_id: int) -> str:
    token = secrets.token_urlsafe(32)
    created = datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0)
    expires = created + datetime.timedelta(days=SESSION_DAYS)
    db_conn.execute(
        "INSERT INTO sessions(token, user_id, created_at, expires_at) VALUES(?,?,?,?)",
        (token, user_id, created.isoformat(), expires.isoformat()),
    )
    db_conn.execute(
        "DELETE FROM sessions WHERE expires_at < ?",
        (datetime.datetime.now(datetime.timezone.utc).isoformat(),),
    )
    return token


def user_from_token(db_conn, token: str):
    if not token:
        return None
    row = db_conn.execute(
        """
        SELECT u.* FROM sessions s
        JOIN users u ON u.id = s.user_id
        WHERE s.token = ? AND s.expires_at > ?
        """,
        (token, datetime.datetime.now(datetime.timezone.utc).isoformat()),
    ).fetchone()
    return dict(row) if row else None


def destroy_session(db_conn, token: str):
    if token:
        db_conn.execute("DELETE FROM sessions WHERE token = ?", (token,))


def public_user(user: dict) -> dict:
    if not user:
        return {}
    keys = (
        "id", "role", "full_name", "email", "phone", "grade", "subject",
        "bio", "avatar_color", "status", "created_at", "last_login",
    )
    return {k: user.get(k) for k in keys}
