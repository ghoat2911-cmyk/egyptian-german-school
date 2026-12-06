"""JSON API for the EGS platform."""

import datetime
import re

from . import auth, db


class ApiError(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status
        self.message = message


def now(delta_minutes=0):
    t = datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0)
    return (t + datetime.timedelta(minutes=delta_minutes)).isoformat()


ROUTES = []


def route(method, pattern, roles=None):
    def deco(fn):
        ROUTES.append((method, re.compile("^" + pattern + "$"),
                       set(roles) if roles else None, fn))
        return fn
    return deco


class Ctx:
    def __init__(self, conn, user, body, query):
        self.db = conn
        self.user = user
        self.body = body or {}
        self.query = query or {}

    @property
    def uid(self):
        return self.user["id"]

    @property
    def role(self):
        return self.user["role"]

    def int_q(self, key, default=None):
        try:
            return int(self.query.get(key, default))
        except (TypeError, ValueError):
            return default

    def text(self, key, required=True, max_len=4000, default=""):
        value = self.body.get(key, default)
        if value is None:
            value = ""
        value = str(value).strip()
        if required and not value:
            raise ApiError(400, f"{key.replace('_', ' ').capitalize()} is required.")
        if len(value) > max_len:
            raise ApiError(400, f"{key.replace('_', ' ').capitalize()} is too long.")
        return value


def dispatch(conn, method, path, query, body, user):
    for m, rx, roles, fn in ROUTES:
        if m != method:
            continue
        match = rx.match(path)
        if not match:
            continue
        if roles and (not user or user["role"] not in roles):
            raise ApiError(403, "You do not have permission to do that.")
        return fn(Ctx(conn, user, body, query), **match.groupdict())
    raise ApiError(404, "Not found.")


# ---------------------------------------------------------------------------
# relationship helpers
# ---------------------------------------------------------------------------

def teacher_students(conn, tid):
    return [r["student_id"] for r in conn.execute(
        "SELECT student_id FROM enrollments WHERE teacher_id = ?", (tid,))]


def student_teachers(conn, sid):
    return [r["teacher_id"] for r in conn.execute(
        "SELECT teacher_id FROM enrollments WHERE student_id = ?", (sid,))]


def parent_children(conn, pid):
    return [r["student_id"] for r in conn.execute(
        "SELECT student_id FROM parent_links WHERE parent_id = ?", (pid,))]


def student_parents(conn, sid):
    return [r["parent_id"] for r in conn.execute(
        "SELECT parent_id FROM parent_links WHERE student_id = ?", (sid,))]


def teacher_parents(conn, tid):
    return [r["parent_id"] for r in conn.execute(
        """SELECT DISTINCT pl.parent_id FROM parent_links pl
           JOIN enrollments e ON e.student_id = pl.student_id
           WHERE e.teacher_id = ?""", (tid,))]


def parent_teachers(conn, pid):
    return [r["teacher_id"] for r in conn.execute(
        """SELECT DISTINCT e.teacher_id FROM enrollments e
           JOIN parent_links pl ON pl.student_id = e.student_id
           WHERE pl.parent_id = ?""", (pid,))]


def teaches_student(conn, tid, sid):
    return bool(conn.execute(
        "SELECT 1 FROM enrollments WHERE teacher_id = ? AND student_id = ?",
        (tid, sid)).fetchone())


def can_view_student(conn, user, sid):
    if user["role"] == "admin" or user["id"] == sid:
        return True
    if user["role"] == "teacher":
        return teaches_student(conn, user["id"], sid)
    if user["role"] == "parent":
        return sid in parent_children(conn, user["id"])
    return False


def can_teach_class(conn, tid, cid):
    if conn.execute(
        "SELECT 1 FROM classes WHERE id = ? AND homeroom_teacher_id = ?",
        (cid, tid)).fetchone():
        return True
    return bool(conn.execute(
        """SELECT 1 FROM enrollments e
           JOIN class_members cm ON cm.student_id = e.student_id
           WHERE e.teacher_id = ? AND cm.class_id = ? LIMIT 1""",
        (tid, cid)).fetchone())


def unread_count(conn, uid):
    row = conn.execute(
        """SELECT COUNT(*) AS c FROM messages m
           JOIN conversation_members cm
             ON cm.conversation_id = m.conversation_id AND cm.user_id = ?
           WHERE m.sender_id != ?
             AND (cm.last_read_at IS NULL OR m.created_at > cm.last_read_at)""",
        (uid, uid)).fetchone()
    return row["c"]


def direct_conversation(conn, a, b):
    row = conn.execute(
        """SELECT c.id FROM conversations c
           JOIN conversation_members m1 ON m1.conversation_id = c.id AND m1.user_id = ?
           JOIN conversation_members m2 ON m2.conversation_id = c.id AND m2.user_id = ?
           WHERE (SELECT COUNT(*) FROM conversation_members x WHERE x.conversation_id = c.id) = 2
           LIMIT 1""",
        (a, b)).fetchone()
    return row["id"] if row else None


def contact_ids(conn, user):
    role, me = user["role"], user["id"]
    if role == "admin":
        return {r["id"] for r in conn.execute(
            "SELECT id FROM users WHERE status = 'active' AND id != ?", (me,))}
    if role == "teacher":
        ids = set()
        ids.update(teacher_students(conn, me))
        ids.update(teacher_parents(conn, me))
        ids.update(r["id"] for r in conn.execute(
            "SELECT id FROM users WHERE role = 'teacher' AND status = 'active' AND id != ?", (me,)))
        return ids
    if role == "student":
        ids = set(student_teachers(conn, me))
        ids.update(r["id"] for r in conn.execute(
            "SELECT id FROM users WHERE role = 'admin' AND status = 'active'"))
        return ids
    if role == "parent":
        ids = set(parent_teachers(conn, me))
        ids.update(r["id"] for r in conn.execute(
            "SELECT id FROM users WHERE role = 'admin' AND status = 'active'"))
        return ids
    return set()


def build_contacts(conn, user):
    allowed = contact_ids(conn, user)
    if not allowed:
        return []
    marks = ",".join("?" * len(allowed))
    rows = [dict(r) for r in conn.execute(
        f"""SELECT id, role, full_name, grade, subject, avatar_color
            FROM users WHERE id IN ({marks}) AND status = 'active'
            ORDER BY CASE role WHEN 'admin' THEN 0 WHEN 'teacher' THEN 1
                      WHEN 'parent' THEN 2 ELSE 3 END, full_name""",
        tuple(allowed))]

    children_by_parent = {}
    for r in conn.execute(
            """SELECT pl.parent_id, u.full_name FROM parent_links pl
               JOIN users u ON u.id = pl.student_id ORDER BY u.full_name"""):
        children_by_parent.setdefault(r["parent_id"], []).append(r["full_name"])

    for row in rows:
        if row["role"] == "admin":
            row["subtitle"] = "School Administration"
        elif row["role"] == "teacher":
            row["subtitle"] = (row["subject"] or "Teacher") + " · Teacher"
        elif row["role"] == "student":
            row["subtitle"] = (row["grade"] or "Student") + " · Student"
        else:
            kids = children_by_parent.get(row["id"], [])
            row["subtitle"] = ("Parent of " + ", ".join(kids)) if kids else "Parent"
    return rows


# ---------------------------------------------------------------------------
# auth
# ---------------------------------------------------------------------------

@route("POST", r"/api/auth/login")
def login(ctx):
    email = ctx.text("email", max_len=120).lower()
    password = str(ctx.body.get("password") or "")
    row = ctx.db.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    if not row or not auth.verify_password(password, row["password_hash"]):
        raise ApiError(401, "Incorrect email or password.")
    if row["status"] == "pending":
        raise ApiError(403, "Your account is awaiting administrator approval.")
    if row["status"] == "suspended":
        raise ApiError(403, "Your account has been suspended. Please contact the school.")
    if row["status"] == "rejected":
        raise ApiError(403, "Your registration was not approved. Please contact the school.")
    ctx.db.execute("UPDATE users SET last_login = ? WHERE id = ?", (now(), row["id"]))
    token = auth.create_session(ctx.db, row["id"])
    fresh = dict(ctx.db.execute("SELECT * FROM users WHERE id = ?", (row["id"],)).fetchone())
    return {"session": token, "user": auth.public_user(fresh)}


@route("POST", r"/api/auth/register")
def register(ctx):
    role = str(ctx.body.get("role") or "").lower()
    if role not in ("teacher", "student", "parent"):
        raise ApiError(400, "Please choose Teacher, Student or Parent.")
    full_name = ctx.text("full_name", max_len=120)
    email = ctx.text("email", max_len=120).lower()
    if "@" not in email or "." not in email.split("@")[-1]:
        raise ApiError(400, "Please enter a valid email address.")
    password = str(ctx.body.get("password") or "")
    if len(password) < 6:
        raise ApiError(400, "Password must be at least 6 characters.")
    if ctx.db.execute("SELECT 1 FROM users WHERE email = ?", (email,)).fetchone():
        raise ApiError(409, "An account with this email already exists.")
    grade = str(ctx.body.get("grade") or "").strip()[:40]
    subject = str(ctx.body.get("subject") or "").strip()[:80]
    phone = str(ctx.body.get("phone") or "").strip()[:40]
    if role == "student" and not grade:
        raise ApiError(400, "Please choose your grade.")
    if role == "teacher" and not subject:
        raise ApiError(400, "Please enter the subject you teach.")
    colors = ["#C8102E", "#1B4B9B", "#9E0B24", "#123A7B", "#E85468", "#0E2450"]
    color = colors[len(full_name) % len(colors)]
    ctx.db.execute(
        """INSERT INTO users(role, full_name, email, password_hash, phone, grade,
                             subject, avatar_color, status, created_at)
           VALUES(?,?,?,?,?,?,?,?,'pending',?)""",
        (role, full_name, email, auth.hash_password(password), phone, grade,
         subject, color, now()))
    return {
        "ok": True,
        "message": ("Your registration has been submitted. A school administrator will "
                    "review and activate your account shortly."),
    }


@route("POST", r"/api/auth/logout")
def logout(ctx):
    token = ctx.query.get("_token")
    auth.destroy_session(ctx.db, token)
    return {"ok": True, "clear_session": True}


@route("GET", r"/api/bootstrap")
def bootstrap(ctx):
    settings = db.get_settings(ctx.db)
    data = {
        "user": auth.public_user(ctx.user),
        "settings": settings,
        "unread_messages": unread_count(ctx.db, ctx.uid),
    }
    if ctx.role == "admin":
        data["pending_approvals"] = ctx.db.execute(
            "SELECT COUNT(*) AS c FROM users WHERE status = 'pending'").fetchone()["c"]
    if ctx.role == "parent":
        data["children_count"] = len(parent_children(ctx.db, ctx.uid))
    if ctx.role == "student":
        data["teacher_count"] = len(student_teachers(ctx.db, ctx.uid))
    return data


@route("PATCH", r"/api/me")
def update_me(ctx):
    name = str(ctx.body.get("full_name") or ctx.user["full_name"]).strip()
    if len(name) < 2:
        raise ApiError(400, "Name is too short.")
    phone = str(ctx.body.get("phone") or "").strip()[:40]
    bio = str(ctx.body.get("bio") or "").strip()[:400]
    color = str(ctx.body.get("avatar_color") or ctx.user["avatar_color"]).strip()[:20]
    ctx.db.execute(
        "UPDATE users SET full_name = ?, phone = ?, bio = ?, avatar_color = ? WHERE id = ?",
        (name, phone, bio, color, ctx.uid))
    row = dict(ctx.db.execute("SELECT * FROM users WHERE id = ?", (ctx.uid,)).fetchone())
    return {"user": auth.public_user(row)}


@route("POST", r"/api/me/password")
def change_password(ctx):
    current = str(ctx.body.get("current_password") or "")
    new = str(ctx.body.get("new_password") or "")
    if len(new) < 6:
        raise ApiError(400, "New password must be at least 6 characters.")
    if not auth.verify_password(current, ctx.user["password_hash"]):
        raise ApiError(400, "Current password is incorrect.")
    ctx.db.execute("UPDATE users SET password_hash = ? WHERE id = ?",
                   (auth.hash_password(new), ctx.uid))
    return {"ok": True}


# ---------------------------------------------------------------------------
# feed
# ---------------------------------------------------------------------------

FEED_WHERE = """
    p.audience = 'school'
    OR p.author_id = :me
    OR (:is_admin = 1)
    OR (:role IN ('teacher','admin') AND p.audience = 'teachers')
    OR (p.audience = 'class' AND (
         EXISTS (SELECT 1 FROM class_members cm
                 WHERE cm.class_id = p.class_id AND cm.student_id = :me)
      OR EXISTS (SELECT 1 FROM classes c2
                 WHERE c2.id = p.class_id AND c2.homeroom_teacher_id = :me)
      OR EXISTS (SELECT 1 FROM parent_links pl
                 JOIN class_members cm ON cm.student_id = pl.student_id
                 WHERE pl.parent_id = :me AND cm.class_id = p.class_id)
      OR EXISTS (SELECT 1 FROM enrollments e
                 JOIN class_members cm ON cm.student_id = e.student_id
                 WHERE e.teacher_id = :me AND cm.class_id = p.class_id)
    ))
"""


@route("GET", r"/api/feed")
def feed(ctx):
    limit = max(1, min(80, ctx.int_q("limit", 30)))
    rows = [dict(r) for r in ctx.db.execute(
        f"""SELECT p.id, p.body, p.audience, p.class_id, p.pinned, p.created_at,
                   u.id AS author_id, u.full_name, u.role, u.avatar_color,
                   c.name AS class_name,
                   (SELECT COUNT(*) FROM post_likes pl WHERE pl.post_id = p.id) AS likes,
                   (SELECT COUNT(*) FROM post_comments pc WHERE pc.post_id = p.id) AS comments,
                   EXISTS(SELECT 1 FROM post_likes pl
                          WHERE pl.post_id = p.id AND pl.user_id = :me) AS liked
            FROM posts p
            JOIN users u ON u.id = p.author_id
            LEFT JOIN classes c ON c.id = p.class_id
            WHERE {FEED_WHERE}
            ORDER BY p.pinned DESC, p.created_at DESC
            LIMIT :limit""",
        {"me": ctx.uid, "role": ctx.role,
         "is_admin": 1 if ctx.role == "admin" else 0, "limit": limit})]
    return {"posts": rows}


@route("POST", r"/api/posts", roles=("teacher", "admin"))
def create_post(ctx):
    body = ctx.text("body", max_len=3000)
    audience = str(ctx.body.get("audience") or "school")
    if audience not in ("school", "class", "teachers"):
        raise ApiError(400, "Invalid audience.")
    class_id = ctx.body.get("class_id")
    if audience == "class":
        try:
            class_id = int(class_id)
        except (TypeError, ValueError):
            raise ApiError(400, "Choose a class for this post.")
        row = ctx.db.execute("SELECT * FROM classes WHERE id = ?", (class_id,)).fetchone()
        if not row:
            raise ApiError(404, "Class not found.")
        if ctx.role != "admin" and not can_teach_class(ctx.db, ctx.uid, class_id):
            raise ApiError(403, "You can only post to classes you teach.")
    else:
        class_id = None
    cur = ctx.db.execute(
        "INSERT INTO posts(author_id, body, audience, class_id, pinned, created_at) VALUES(?,?,?,?,0,?)",
        (ctx.uid, body, audience, class_id, now()))
    return {"id": cur.lastrowid}


@route("DELETE", r"/api/posts/(?P<post_id>\d+)", roles=("teacher", "admin"))
def delete_post(ctx, post_id):
    row = ctx.db.execute("SELECT * FROM posts WHERE id = ?", (int(post_id),)).fetchone()
    if not row:
        raise ApiError(404, "Post not found.")
    if ctx.role != "admin" and row["author_id"] != ctx.uid:
        raise ApiError(403, "You can only delete your own posts.")
    ctx.db.execute("DELETE FROM posts WHERE id = ?", (int(post_id),))
    return {"ok": True}


@route("POST", r"/api/posts/(?P<post_id>\d+)/like")
def toggle_like(ctx, post_id):
    pid = int(post_id)
    if not ctx.db.execute("SELECT 1 FROM posts WHERE id = ?", (pid,)).fetchone():
        raise ApiError(404, "Post not found.")
    existing = ctx.db.execute(
        "SELECT 1 FROM post_likes WHERE post_id = ? AND user_id = ?", (pid, ctx.uid)).fetchone()
    if existing:
        ctx.db.execute("DELETE FROM post_likes WHERE post_id = ? AND user_id = ?", (pid, ctx.uid))
        liked = False
    else:
        ctx.db.execute("INSERT INTO post_likes(post_id, user_id) VALUES(?,?)", (pid, ctx.uid))
        liked = True
    total = ctx.db.execute(
        "SELECT COUNT(*) AS c FROM post_likes WHERE post_id = ?", (pid,)).fetchone()["c"]
    return {"liked": liked, "likes": total}


@route("GET", r"/api/posts/(?P<post_id>\d+)/comments")
def list_comments(ctx, post_id):
    rows = [dict(r) for r in ctx.db.execute(
        """SELECT pc.id, pc.body, pc.created_at, u.id AS author_id, u.full_name,
                  u.role, u.avatar_color
           FROM post_comments pc JOIN users u ON u.id = pc.author_id
           WHERE pc.post_id = ? ORDER BY pc.created_at ASC""", (int(post_id),))]
    return {"comments": rows}


@route("POST", r"/api/posts/(?P<post_id>\d+)/comments")
def add_comment(ctx, post_id):
    pid = int(post_id)
    if not ctx.db.execute("SELECT 1 FROM posts WHERE id = ?", (pid,)).fetchone():
        raise ApiError(404, "Post not found.")
    body = ctx.text("body", max_len=1000)
    cur = ctx.db.execute(
        "INSERT INTO post_comments(post_id, author_id, body, created_at) VALUES(?,?,?,?)",
        (pid, ctx.uid, body, now()))
    row = dict(ctx.db.execute(
        """SELECT pc.id, pc.body, pc.created_at, u.id AS author_id, u.full_name,
                  u.role, u.avatar_color
           FROM post_comments pc JOIN users u ON u.id = pc.author_id
           WHERE pc.id = ?""", (cur.lastrowid,)).fetchone())
    return {"comment": row}


# ---------------------------------------------------------------------------
# messaging
# ---------------------------------------------------------------------------

@route("GET", r"/api/contacts")
def contacts(ctx):
    return {"contacts": build_contacts(ctx.db, ctx.user)}


SUB = """(SELECT body FROM messages m WHERE m.conversation_id = c.id
          ORDER BY m.id DESC LIMIT 1)"""


@route("GET", r"/api/conversations")
def conversations(ctx):
    rows = [dict(r) for r in ctx.db.execute(
        f"""SELECT c.id, c.created_at,
                   {SUB} AS last_body,
                   (SELECT sender_id FROM messages m WHERE m.conversation_id = c.id
                    ORDER BY m.id DESC LIMIT 1) AS last_sender,
                   (SELECT created_at FROM messages m WHERE m.conversation_id = c.id
                    ORDER BY m.id DESC LIMIT 1) AS last_at,
                   (SELECT COUNT(*) FROM messages m
                    WHERE m.conversation_id = c.id AND m.sender_id != :me
                      AND (cm.last_read_at IS NULL OR m.created_at > cm.last_read_at)) AS unread,
                   u.id AS other_id, u.full_name AS other_name, u.role AS other_role,
                   u.avatar_color AS other_color
            FROM conversations c
            JOIN conversation_members cm
              ON cm.conversation_id = c.id AND cm.user_id = :me
            JOIN conversation_members cm2
              ON cm2.conversation_id = c.id AND cm2.user_id != :me
            JOIN users u ON u.id = cm2.user_id
            ORDER BY COALESCE(last_at, c.created_at) DESC""",
        {"me": ctx.uid})]
    return {"conversations": rows}


@route("POST", r"/api/conversations")
def open_conversation(ctx):
    try:
        other_id = int(ctx.body.get("user_id"))
    except (TypeError, ValueError):
        raise ApiError(400, "Choose a person to message.")
    other = ctx.db.execute("SELECT * FROM users WHERE id = ?", (other_id,)).fetchone()
    if not other or other["status"] != "active":
        raise ApiError(404, "Person not found.")
    if other_id not in contact_ids(ctx.db, ctx.user):
        raise ApiError(403, "You are not allowed to message this person.")
    cid = direct_conversation(ctx.db, ctx.uid, other_id)
    if not cid:
        cur = ctx.db.execute("INSERT INTO conversations(created_at) VALUES(?)", (now(),))
        cid = cur.lastrowid
        ctx.db.execute(
            "INSERT INTO conversation_members(conversation_id, user_id, last_read_at) VALUES(?,?,?)",
            (cid, ctx.uid, now()))
        ctx.db.execute(
            "INSERT INTO conversation_members(conversation_id, user_id, last_read_at) VALUES(?,?,NULL)",
            (cid, other_id))
    return {"conversation_id": cid}


def conversation_member(conn, cid, uid):
    return conn.execute(
        "SELECT 1 FROM conversation_members WHERE conversation_id = ? AND user_id = ?",
        (cid, uid)).fetchone()


@route("GET", r"/api/conversations/(?P<cid>\d+)")
def conversation_detail(ctx, cid):
    cid = int(cid)
    if not conversation_member(ctx.db, cid, ctx.uid):
        raise ApiError(403, "You are not part of this conversation.")
    other = ctx.db.execute(
        """SELECT u.id, u.full_name, u.role, u.subject, u.grade, u.avatar_color, u.email
           FROM conversation_members cm JOIN users u ON u.id = cm.user_id
           WHERE cm.conversation_id = ? AND cm.user_id != ? LIMIT 1""",
        (cid, ctx.uid)).fetchone()
    msgs = [dict(r) for r in ctx.db.execute(
        """SELECT m.id, m.body, m.created_at, m.sender_id, u.full_name, u.avatar_color
           FROM messages m JOIN users u ON u.id = m.sender_id
           WHERE m.conversation_id = ? ORDER BY m.id ASC""", (cid,))]
    ctx.db.execute(
        "UPDATE conversation_members SET last_read_at = ? WHERE conversation_id = ? AND user_id = ?",
        (now(), cid, ctx.uid))
    return {"conversation": {"id": cid, "other": dict(other) if other else None},
            "messages": msgs}


@route("POST", r"/api/conversations/(?P<cid>\d+)/messages")
def send_message(ctx, cid):
    cid = int(cid)
    if not conversation_member(ctx.db, cid, ctx.uid):
        raise ApiError(403, "You are not part of this conversation.")
    body = ctx.text("body", max_len=2000)
    cur = ctx.db.execute(
        "INSERT INTO messages(conversation_id, sender_id, body, created_at) VALUES(?,?,?,?)",
        (cid, ctx.uid, body, now()))
    ctx.db.execute(
        "UPDATE conversation_members SET last_read_at = ? WHERE conversation_id = ? AND user_id = ?",
        (now(), cid, ctx.uid))
    row = dict(ctx.db.execute(
        """SELECT m.id, m.body, m.created_at, m.sender_id, u.full_name, u.avatar_color
           FROM messages m JOIN users u ON u.id = m.sender_id WHERE m.id = ?""",
        (cur.lastrowid,)).fetchone())
    return {"message": row}


@route("POST", r"/api/conversations/(?P<cid>\d+)/read")
def mark_read(ctx, cid):
    cid = int(cid)
    if not conversation_member(ctx.db, cid, ctx.uid):
        raise ApiError(403, "You are not part of this conversation.")
    ctx.db.execute(
        "UPDATE conversation_members SET last_read_at = ? WHERE conversation_id = ? AND user_id = ?",
        (now(), cid, ctx.uid))
    return {"ok": True}


# ---------------------------------------------------------------------------
# students & points
# ---------------------------------------------------------------------------

@route("GET", r"/api/students", roles=("teacher", "admin"))
def students(ctx):
    if ctx.role == "admin":
        rows = ctx.db.execute(
            """SELECT u.id, u.full_name, u.avatar_color, u.grade, u.email, u.status,
                      c.name AS class_name,
                      COALESCE((SELECT SUM(amount) FROM points p WHERE p.student_id = u.id), 0) AS points
               FROM users u
               LEFT JOIN class_members cm ON cm.student_id = u.id
               LEFT JOIN classes c ON c.id = cm.class_id
               WHERE u.role = 'student'
               ORDER BY c.name, u.full_name""").fetchall()
    else:
        rows = ctx.db.execute(
            """SELECT u.id, u.full_name, u.avatar_color, u.grade, u.email, u.status,
                      c.name AS class_name,
                      COALESCE((SELECT SUM(amount) FROM points p WHERE p.student_id = u.id), 0) AS points
               FROM enrollments e
               JOIN users u ON u.id = e.student_id
               LEFT JOIN class_members cm ON cm.student_id = u.id
               LEFT JOIN classes c ON c.id = cm.class_id
               WHERE e.teacher_id = ?
               ORDER BY c.name, u.full_name""", (ctx.uid,)).fetchall()
    out = []
    for r in rows:
        d = dict(r)
        d["parents"] = ", ".join(
            x["full_name"] for x in ctx.db.execute(
                """SELECT u.full_name FROM parent_links pl JOIN users u ON u.id = pl.parent_id
                   WHERE pl.student_id = ?""", (d["id"],)))
        out.append(d)
    return {"students": out}


@route("GET", r"/api/students/(?P<sid>\d+)")
def student_detail(ctx, sid):
    sid = int(sid)
    if not can_view_student(ctx.db, ctx.user, sid):
        raise ApiError(403, "You cannot view this student.")
    student = ctx.db.execute(
        """SELECT u.id, u.full_name, u.email, u.phone, u.grade, u.avatar_color, u.bio,
                  c.id AS class_id, c.name AS class_name
           FROM users u
           LEFT JOIN class_members cm ON cm.student_id = u.id
           LEFT JOIN classes c ON c.id = cm.class_id
           WHERE u.id = ? AND u.role = 'student'""", (sid,)).fetchone()
    if not student:
        raise ApiError(404, "Student not found.")
    teachers = [dict(r) for r in ctx.db.execute(
        """SELECT u.id, u.full_name, u.subject, u.avatar_color, e.subject AS enrollment_subject
           FROM enrollments e JOIN users u ON u.id = e.teacher_id
           WHERE e.student_id = ? ORDER BY u.full_name""", (sid,))]
    parents = [dict(r) for r in ctx.db.execute(
        """SELECT u.id, u.full_name, u.email, u.phone, u.avatar_color
           FROM parent_links pl JOIN users u ON u.id = pl.parent_id
           WHERE pl.student_id = ?""", (sid,))]
    points = [dict(r) for r in ctx.db.execute(
        """SELECT p.id, p.amount, p.reason, p.created_at, u.full_name AS teacher_name,
                  u.avatar_color AS teacher_color
           FROM points p JOIN users u ON u.id = p.teacher_id
           WHERE p.student_id = ? ORDER BY p.created_at DESC LIMIT 60""", (sid,))]
    assignments = [dict(r) for r in ctx.db.execute(
        """SELECT a.id, a.title, a.subject, a.due_date, a.due_date AS due,
                  u.full_name AS teacher_name,
                  COALESCE(s.status, 'pending') AS status
           FROM assignments a
           JOIN users u ON u.id = a.teacher_id
           LEFT JOIN assignment_status s ON s.assignment_id = a.id AND s.student_id = ?
           WHERE a.class_id IN (SELECT class_id FROM class_members WHERE student_id = ?)
           ORDER BY a.due_date ASC""", (sid, sid))]
    total = sum(p["amount"] for p in points)
    return {"student": dict(student), "teachers": teachers, "parents": parents,
            "points": points, "total_points": total, "assignments": assignments}


@route("POST", r"/api/points", roles=("teacher", "admin"))
def give_points(ctx):
    try:
        sid = int(ctx.body.get("student_id"))
        amount = int(ctx.body.get("amount"))
    except (TypeError, ValueError):
        raise ApiError(400, "Student and points amount are required.")
    if amount == 0 or amount < -5 or amount > 5:
        raise ApiError(400, "Points must be between -5 and 5 (excluding 0).")
    reason = str(ctx.body.get("reason") or "").strip()[:160] or "Classroom recognition"
    if not ctx.db.execute(
            "SELECT 1 FROM users WHERE id = ? AND role = 'student'", (sid,)).fetchone():
        raise ApiError(404, "Student not found.")
    if ctx.role == "teacher" and not teaches_student(ctx.db, ctx.uid, sid):
        raise ApiError(403, "You can only award points to your own students.")
    ctx.db.execute(
        "INSERT INTO points(student_id, teacher_id, amount, reason, created_at) VALUES(?,?,?,?,?)",
        (sid, ctx.uid, amount, reason, now()))
    total = ctx.db.execute(
        "SELECT COALESCE(SUM(amount),0) AS t FROM points WHERE student_id = ?",
        (sid,)).fetchone()["t"]
    return {"ok": True, "total": total}


@route("GET", r"/api/leaderboard")
def leaderboard(ctx):
    roles = ("teacher", "admin", "student", "parent")
    rows = []
    if ctx.role == "teacher":
        rows = ctx.db.execute(
            """SELECT u.id, u.full_name, u.avatar_color, u.grade,
                      c.name AS class_name,
                      COALESCE(SUM(p.amount), 0) AS points
               FROM enrollments e
               JOIN users u ON u.id = e.student_id
               LEFT JOIN points p ON p.student_id = u.id
               LEFT JOIN class_members cm ON cm.student_id = u.id
               LEFT JOIN classes c ON c.id = cm.class_id
               WHERE e.teacher_id = ?
               GROUP BY u.id ORDER BY points DESC LIMIT 10""", (ctx.uid,)).fetchall()
    elif ctx.role == "student":
        rows = ctx.db.execute(
            """SELECT u.id, u.full_name, u.avatar_color, u.grade, NULL AS class_name,
                      COALESCE(SUM(p.amount), 0) AS points
               FROM users u LEFT JOIN points p ON p.student_id = u.id
               WHERE u.role = 'student'
               GROUP BY u.id ORDER BY points DESC LIMIT 10""").fetchall()
    else:
        rows = ctx.db.execute(
            """SELECT u.id, u.full_name, u.avatar_color, u.grade,
                      c.name AS class_name, COALESCE(SUM(p.amount), 0) AS points
               FROM users u
               LEFT JOIN points p ON p.student_id = u.id
               LEFT JOIN class_members cm ON cm.student_id = u.id
               LEFT JOIN classes c ON c.id = cm.class_id
               WHERE u.role = 'student'
               GROUP BY u.id ORDER BY points DESC LIMIT 10""").fetchall()
    return {"leaderboard": [dict(r) for r in rows]}


@route("GET", r"/api/children", roles=("parent",))
def children(ctx):
    ids = parent_children(ctx.db, ctx.uid)
    out = []
    for sid in ids:
        row = ctx.db.execute(
            """SELECT u.id, u.full_name, u.grade, u.avatar_color,
                      c.id AS class_id, c.name AS class_name
               FROM users u
               LEFT JOIN class_members cm ON cm.student_id = u.id
               LEFT JOIN classes c ON c.id = cm.class_id
               WHERE u.id = ?""", (sid,)).fetchone()
        if not row:
            continue
        d = dict(row)
        d["points"] = ctx.db.execute(
            "SELECT COALESCE(SUM(amount),0) AS t FROM points WHERE student_id = ?",
            (sid,)).fetchone()["t"]
        d["teachers"] = [dict(r) for r in ctx.db.execute(
            """SELECT u.id, u.full_name, u.subject, u.avatar_color
               FROM enrollments e JOIN users u ON u.id = e.teacher_id
               WHERE e.student_id = ? ORDER BY u.full_name""", (sid,))]
        d["pending_homework"] = ctx.db.execute(
            """SELECT COUNT(*) AS c FROM assignments a
               WHERE a.class_id IN (SELECT class_id FROM class_members WHERE student_id = ?)
                 AND NOT EXISTS (SELECT 1 FROM assignment_status s
                                 WHERE s.assignment_id = a.id AND s.student_id = ?
                                   AND s.status = 'done')""", (sid, sid)).fetchone()["c"]
        d["recent_points"] = [dict(r) for r in ctx.db.execute(
            """SELECT p.amount, p.reason, p.created_at, u.full_name AS teacher_name
               FROM points p JOIN users u ON u.id = p.teacher_id
               WHERE p.student_id = ? ORDER BY p.created_at DESC LIMIT 3""", (sid,))]
        out.append(d)
    return {"children": out}


# ---------------------------------------------------------------------------
# student hub: one workspace per teacher
# ---------------------------------------------------------------------------

@route("GET", r"/api/my-teachers", roles=("student",))
def my_teachers(ctx):
    rows = [dict(r) for r in ctx.db.execute(
        """SELECT u.id, u.full_name, u.subject, u.bio, u.avatar_color, u.email,
                  e.subject AS enrollment_subject
           FROM enrollments e JOIN users u ON u.id = e.teacher_id
           WHERE e.student_id = ? ORDER BY u.full_name""", (ctx.uid,))]
    for row in rows:
        tid = row["id"]
        row["points"] = ctx.db.execute(
            "SELECT COALESCE(SUM(amount),0) AS t FROM points WHERE student_id = ? AND teacher_id = ?",
            (ctx.uid, tid)).fetchone()["t"]
        row["homework"] = ctx.db.execute(
            """SELECT COUNT(*) AS c FROM assignments a
               WHERE a.teacher_id = ?
                 AND a.class_id IN (SELECT class_id FROM class_members WHERE student_id = ?)
                 AND NOT EXISTS (SELECT 1 FROM assignment_status s
                                 WHERE s.assignment_id = a.id AND s.student_id = ?
                                   AND s.status = 'done')""", (tid, ctx.uid, ctx.uid)).fetchone()["c"]
        last = ctx.db.execute(
            """SELECT p.body, p.created_at FROM posts p
               WHERE p.author_id = ? ORDER BY p.created_at DESC LIMIT 1""", (tid,)).fetchone()
        row["last_post"] = dict(last) if last else None
        row["conversation_id"] = direct_conversation(ctx.db, ctx.uid, tid)
        row["unread"] = ctx.db.execute(
            """SELECT COUNT(*) AS c FROM messages m
               WHERE m.sender_id = ?
                 AND m.conversation_id IN (
                    SELECT c.id FROM conversations c
                    JOIN conversation_members a ON a.conversation_id = c.id AND a.user_id = ?
                    JOIN conversation_members b ON b.conversation_id = c.id AND b.user_id = ?
                 )
                 AND (SELECT last_read_at FROM conversation_members
                      WHERE conversation_id = m.conversation_id AND user_id = ?) < m.created_at""",
            (tid, ctx.uid, tid, ctx.uid)).fetchone()["c"]
    return {"teachers": rows}


@route("GET", r"/api/teachers/(?P<tid>\d+)/workspace")
def teacher_workspace(ctx, tid):
    tid = int(tid)
    teacher = ctx.db.execute(
        "SELECT id, full_name, subject, bio, avatar_color, email FROM users WHERE id = ? AND role = 'teacher'",
        (tid,)).fetchone()
    if not teacher:
        raise ApiError(404, "Teacher not found.")
    if ctx.role == "student":
        sid = ctx.uid
    else:
        sid = ctx.int_q("student_id")
    if not sid:
        raise ApiError(400, "Student is required.")
    if not can_view_student(ctx.db, ctx.user, sid):
        raise ApiError(403, "You cannot view this student.")
    if ctx.role != "admin" and not teaches_student(ctx.db, tid, sid):
        raise ApiError(403, "This student is not enrolled with this teacher.")
    student = ctx.db.execute(
        """SELECT u.id, u.full_name, u.avatar_color, u.grade, c.name AS class_name
           FROM users u LEFT JOIN class_members cm ON cm.student_id = u.id
           LEFT JOIN classes c ON c.id = cm.class_id WHERE u.id = ?""", (sid,)).fetchone()
    posts = [dict(r) for r in ctx.db.execute(
        """SELECT p.id, p.body, p.audience, p.created_at, p.class_id,
                  c.name AS class_name,
                  (SELECT COUNT(*) FROM post_likes pl WHERE pl.post_id = p.id) AS likes,
                  (SELECT COUNT(*) FROM post_comments pc WHERE pc.post_id = p.id) AS comments,
                  EXISTS(SELECT 1 FROM post_likes pl WHERE pl.post_id = p.id AND pl.user_id = ?) AS liked
           FROM posts p LEFT JOIN classes c ON c.id = p.class_id
           WHERE p.author_id = ? AND (p.audience = 'school' OR p.class_id IN
                (SELECT class_id FROM class_members WHERE student_id = ?))
           ORDER BY p.created_at DESC LIMIT 20""", (sid, tid, sid))]
    assignments = [dict(r) for r in ctx.db.execute(
        """SELECT a.id, a.title, a.description, a.subject, a.due_date,
                  COALESCE(s.status,'pending') AS status
           FROM assignments a
           LEFT JOIN assignment_status s ON s.assignment_id = a.id AND s.student_id = ?
           WHERE a.teacher_id = ?
             AND a.class_id IN (SELECT class_id FROM class_members WHERE student_id = ?)
           ORDER BY a.due_date ASC""", (sid, tid, sid))]
    points = [dict(r) for r in ctx.db.execute(
        """SELECT amount, reason, created_at FROM points
           WHERE student_id = ? AND teacher_id = ?
           ORDER BY created_at DESC LIMIT 30""", (sid, tid))]
    total = sum(p["amount"] for p in points)
    return {"teacher": dict(teacher), "student": dict(student), "posts": posts,
            "assignments": assignments, "points": points, "total_points": total,
            "conversation_id": direct_conversation(ctx.db, ctx.uid, tid)}


# ---------------------------------------------------------------------------
# classes & assignments
# ---------------------------------------------------------------------------

@route("GET", r"/api/classes")
def classes(ctx):
    if ctx.role == "admin":
        rows = ctx.db.execute(
            """SELECT c.*, u.full_name AS homeroom_name,
                      (SELECT COUNT(*) FROM class_members cm WHERE cm.class_id = c.id) AS student_count
               FROM classes c LEFT JOIN users u ON u.id = c.homeroom_teacher_id
               ORDER BY c.name""").fetchall()
    elif ctx.role == "teacher":
        rows = ctx.db.execute(
            """SELECT DISTINCT c.*, u.full_name AS homeroom_name,
                      (SELECT COUNT(*) FROM class_members cm2 WHERE cm2.class_id = c.id) AS student_count,
                      (c.homeroom_teacher_id = ?) AS is_homeroom
               FROM classes c
               LEFT JOIN users u ON u.id = c.homeroom_teacher_id
               LEFT JOIN class_members cm ON cm.class_id = c.id
               LEFT JOIN enrollments e ON e.student_id = cm.student_id AND e.teacher_id = ?
               WHERE c.homeroom_teacher_id = ? OR e.id IS NOT NULL
               ORDER BY c.name""", (ctx.uid, ctx.uid, ctx.uid)).fetchall()
    elif ctx.role == "student":
        rows = ctx.db.execute(
            """SELECT c.*, u.full_name AS homeroom_name,
                      (SELECT COUNT(*) FROM class_members cm2 WHERE cm2.class_id = c.id) AS student_count
               FROM classes c JOIN class_members cm ON cm.class_id = c.id
               LEFT JOIN users u ON u.id = c.homeroom_teacher_id
               WHERE cm.student_id = ?""", (ctx.uid,)).fetchall()
    else:
        rows = ctx.db.execute(
            """SELECT DISTINCT c.*, u.full_name AS homeroom_name,
                      (SELECT COUNT(*) FROM class_members cm2 WHERE cm2.class_id = c.id) AS student_count
               FROM classes c
               JOIN class_members cm ON cm.class_id = c.id
               JOIN parent_links pl ON pl.student_id = cm.student_id
               LEFT JOIN users u ON u.id = c.homeroom_teacher_id
               WHERE pl.parent_id = ? ORDER BY c.name""", (ctx.uid,)).fetchall()
    return {"classes": [dict(r) for r in rows]}


@route("POST", r"/api/classes", roles=("admin",))
def create_class(ctx):
    name = ctx.text("name", max_len=80)
    grade = ctx.text("grade", max_len=40)
    room = str(ctx.body.get("room") or "").strip()[:40]
    teacher_id = ctx.body.get("homeroom_teacher_id")
    try:
        teacher_id = int(teacher_id) if teacher_id else None
    except (TypeError, ValueError):
        teacher_id = None
    cur = ctx.db.execute(
        "INSERT INTO classes(name, grade, room, homeroom_teacher_id, created_at) VALUES(?,?,?,?,?)",
        (name, grade, room, teacher_id, now()))
    return {"id": cur.lastrowid}


@route("GET", r"/api/classes/(?P<cid>\d+)")
def class_detail(ctx, cid):
    cid = int(cid)
    cls = ctx.db.execute(
        """SELECT c.*, u.full_name AS homeroom_name, u.avatar_color AS homeroom_color
           FROM classes c LEFT JOIN users u ON u.id = c.homeroom_teacher_id
           WHERE c.id = ?""", (cid,)).fetchone()
    if not cls:
        raise ApiError(404, "Class not found.")
    allowed = ctx.role == "admin" or cls["homeroom_teacher_id"] == ctx.uid
    if not allowed and ctx.role == "student":
        allowed = bool(ctx.db.execute(
            "SELECT 1 FROM class_members WHERE class_id = ? AND student_id = ?",
            (cid, ctx.uid)).fetchone())
    if not allowed and ctx.role == "parent":
        allowed = bool(ctx.db.execute(
            """SELECT 1 FROM class_members cm JOIN parent_links pl ON pl.student_id = cm.student_id
               WHERE cm.class_id = ? AND pl.parent_id = ?""", (cid, ctx.uid)).fetchone())
    if not allowed and ctx.role == "teacher":
        allowed = can_teach_class(ctx.db, ctx.uid, cid)
    if not allowed:
        raise ApiError(403, "You cannot view this class.")
    students = [dict(r) for r in ctx.db.execute(
        """SELECT u.id, u.full_name, u.avatar_color, u.grade,
                  COALESCE((SELECT SUM(amount) FROM points p WHERE p.student_id = u.id), 0) AS points
           FROM class_members cm JOIN users u ON u.id = cm.student_id
           WHERE cm.class_id = ? ORDER BY u.full_name""", (cid,))]
    return {"class": dict(cls), "students": students}


@route("GET", r"/api/assignments")
def assignments(ctx):
    rows = []
    if ctx.role in ("teacher", "admin"):
        where = "" if ctx.role == "admin" else "WHERE a.teacher_id = %d" % ctx.uid
        rows = ctx.db.execute(
            f"""SELECT a.id, a.title, a.description, a.subject, a.due_date, a.created_at,
                       c.name AS class_name, c.id AS class_id,
                       u.full_name AS teacher_name, u.avatar_color AS teacher_color,
                       (SELECT COUNT(*) FROM class_members cm WHERE cm.class_id = a.class_id) AS total_students,
                       (SELECT COUNT(*) FROM assignment_status s
                        WHERE s.assignment_id = a.id AND s.status = 'done') AS done_count
                FROM assignments a
                LEFT JOIN classes c ON c.id = a.class_id
                JOIN users u ON u.id = a.teacher_id
                {where}
                ORDER BY a.due_date ASC""").fetchall()
    elif ctx.role == "student":
        rows = ctx.db.execute(
            """SELECT a.id, a.title, a.description, a.subject, a.due_date, a.created_at,
                      c.name AS class_name, c.id AS class_id,
                      u.full_name AS teacher_name, u.avatar_color AS teacher_color,
                      COALESCE(s.status,'pending') AS status
               FROM assignments a
               LEFT JOIN classes c ON c.id = a.class_id
               JOIN users u ON u.id = a.teacher_id
               LEFT JOIN assignment_status s ON s.assignment_id = a.id AND s.student_id = ?
               WHERE a.class_id IN (SELECT class_id FROM class_members WHERE student_id = ?)
               ORDER BY a.due_date ASC""", (ctx.uid, ctx.uid)).fetchall()
    else:
        rows = ctx.db.execute(
            """SELECT a.id, a.title, a.description, a.subject, a.due_date,
                      c.name AS class_name, u.full_name AS teacher_name,
                      u.avatar_color AS teacher_color,
                      s.full_name AS student_name, s.id AS student_id,
                      COALESCE(st.status,'pending') AS status
               FROM assignments a
               LEFT JOIN classes c ON c.id = a.class_id
               JOIN users u ON u.id = a.teacher_id
               JOIN class_members cm ON cm.class_id = a.class_id
               JOIN parent_links pl ON pl.student_id = cm.student_id AND pl.parent_id = ?
               JOIN users s ON s.id = cm.student_id
               LEFT JOIN assignment_status st
                 ON st.assignment_id = a.id AND st.student_id = cm.student_id
               ORDER BY a.due_date ASC""", (ctx.uid,)).fetchall()
    return {"assignments": [dict(r) for r in rows]}


@route("POST", r"/api/assignments", roles=("teacher", "admin"))
def create_assignment(ctx):
    title = ctx.text("title", max_len=160)
    description = str(ctx.body.get("description") or "").strip()[:2000]
    due = str(ctx.body.get("due_date") or "").strip()[:40]
    try:
        cid = int(ctx.body.get("class_id"))
    except (TypeError, ValueError):
        raise ApiError(400, "Choose a class.")
    if not ctx.db.execute("SELECT 1 FROM classes WHERE id = ?", (cid,)).fetchone():
        raise ApiError(404, "Class not found.")
    if ctx.role != "admin" and not can_teach_class(ctx.db, ctx.uid, cid):
        raise ApiError(403, "You can only assign homework to classes you teach.")
    subject = str(ctx.body.get("subject") or ctx.user.get("subject") or "General").strip()[:80]
    cur = ctx.db.execute(
        """INSERT INTO assignments(teacher_id, class_id, subject, title, description, due_date, created_at)
           VALUES(?,?,?,?,?,?,?)""",
        (ctx.uid, cid, subject, title, description, due, now()))
    return {"id": cur.lastrowid}


@route("POST", r"/api/assignments/(?P<aid>\d+)/toggle", roles=("student",))
def toggle_assignment(ctx, aid):
    aid = int(aid)
    row = ctx.db.execute(
        """SELECT a.id FROM assignments a
           JOIN class_members cm ON cm.class_id = a.class_id
           WHERE a.id = ? AND cm.student_id = ?""", (aid, ctx.uid)).fetchone()
    if not row:
        raise ApiError(404, "Assignment not found for your class.")
    existing = ctx.db.execute(
        "SELECT status FROM assignment_status WHERE assignment_id = ? AND student_id = ?",
        (aid, ctx.uid)).fetchone()
    new_status = "done" if not existing or existing["status"] != "done" else "pending"
    ctx.db.execute(
        """INSERT INTO assignment_status(assignment_id, student_id, status, updated_at)
           VALUES(?,?,?,?)
           ON CONFLICT(assignment_id, student_id)
           DO UPDATE SET status = excluded.status, updated_at = excluded.updated_at""",
        (aid, ctx.uid, new_status, now()))
    return {"status": new_status}


# ---------------------------------------------------------------------------
# admin
# ---------------------------------------------------------------------------

def admin_user_row(conn, uid):
    return dict(conn.execute(
        """SELECT u.*, c.name AS class_name,
                  (SELECT GROUP_CONCAT(p.full_name, ', ')
                   FROM parent_links pl JOIN users p ON p.id = pl.parent_id
                   WHERE pl.student_id = u.id) AS parents,
                  (SELECT GROUP_CONCAT(s.full_name, ', ')
                   FROM parent_links pl JOIN users s ON s.id = pl.student_id
                   WHERE pl.parent_id = u.id) AS children
           FROM users u
           LEFT JOIN class_members cm ON cm.student_id = u.id
           LEFT JOIN classes c ON c.id = cm.class_id
           WHERE u.id = ?""", (uid,)).fetchone())


@route("GET", r"/api/admin/overview", roles=("admin",))
def admin_overview(ctx):
    counts = {r["role"]: r["c"] for r in ctx.db.execute(
        "SELECT role, COUNT(*) AS c FROM users WHERE status = 'active' GROUP BY role")}
    pending = ctx.db.execute("SELECT COUNT(*) AS c FROM users WHERE status = 'pending'").fetchone()["c"]
    suspended = ctx.db.execute("SELECT COUNT(*) AS c FROM users WHERE status = 'suspended'").fetchone()["c"]
    totals = {
        "points": ctx.db.execute("SELECT COALESCE(SUM(amount),0) AS t FROM points").fetchone()["t"],
        "posts": ctx.db.execute("SELECT COUNT(*) AS c FROM posts").fetchone()["c"],
        "messages": ctx.db.execute("SELECT COUNT(*) AS c FROM messages").fetchone()["c"],
        "classes": ctx.db.execute("SELECT COUNT(*) AS c FROM classes").fetchone()["c"],
        "assignments": ctx.db.execute("SELECT COUNT(*) AS c FROM assignments").fetchone()["c"],
    }
    recent_pending = [dict(r) for r in ctx.db.execute(
        """SELECT id, full_name, email, role, subject, grade, created_at
           FROM users WHERE status = 'pending' ORDER BY created_at DESC LIMIT 8""")]
    recent_users = [dict(r) for r in ctx.db.execute(
        """SELECT id, full_name, email, role, avatar_color, created_at
           FROM users WHERE status = 'active' ORDER BY created_at DESC, id DESC LIMIT 6""")]
    classes = [dict(r) for r in ctx.db.execute(
        """SELECT c.id, c.name, c.grade, c.room, u.full_name AS homeroom_name,
                  (SELECT COUNT(*) FROM class_members cm WHERE cm.class_id = c.id) AS student_count
           FROM classes c LEFT JOIN users u ON u.id = c.homeroom_teacher_id
           ORDER BY c.name""")]
    return {"counts": counts, "pending": pending, "suspended": suspended,
            "totals": totals, "recent_pending": recent_pending,
            "recent_users": recent_users, "classes": classes}


@route("GET", r"/api/admin/users", roles=("admin",))
def admin_users(ctx):
    status = ctx.query.get("status", "all")
    role = ctx.query.get("role", "all")
    q = (ctx.query.get("q") or "").strip().lower()
    clauses, params = [], []
    if status in ("pending", "active", "suspended", "rejected"):
        clauses.append("u.status = ?")
        params.append(status)
    if role in ("admin", "teacher", "student", "parent"):
        clauses.append("u.role = ?")
        params.append(role)
    if q:
        clauses.append("(LOWER(u.full_name) LIKE ? OR LOWER(u.email) LIKE ?)")
        params += [f"%{q}%", f"%{q}%"]
    where = ("WHERE " + " AND ".join(clauses)) if clauses else ""
    users = [dict(r) for r in ctx.db.execute(
        f"""SELECT u.id, u.role, u.full_name, u.email, u.phone, u.grade, u.subject,
                   u.avatar_color, u.status, u.created_at, u.last_login,
                   c.name AS class_name,
                   (SELECT GROUP_CONCAT(p.full_name, ', ')
                    FROM parent_links pl JOIN users p ON p.id = pl.parent_id
                    WHERE pl.student_id = u.id) AS parents,
                   (SELECT GROUP_CONCAT(s.full_name, ', ')
                    FROM parent_links pl JOIN users s ON s.id = pl.student_id
                    WHERE pl.parent_id = u.id) AS children
            FROM users u
            LEFT JOIN class_members cm ON cm.student_id = u.id
            LEFT JOIN classes c ON c.id = cm.class_id
            {where}
            ORDER BY CASE u.status WHEN 'pending' THEN 0 ELSE 1 END,
                     u.role, u.full_name LIMIT 400""", tuple(params))]
    for u in users:
        u.pop("password_hash", None)
    return {"users": users}


@route("POST", r"/api/admin/users/(?P<uid>\d+)/status", roles=("admin",))
def admin_set_status(ctx, uid):
    uid = int(uid)
    status = str(ctx.body.get("status") or "")
    if status not in ("pending", "active", "suspended", "rejected"):
        raise ApiError(400, "Invalid status.")
    if uid == ctx.uid:
        raise ApiError(400, "You cannot change your own status.")
    if not ctx.db.execute("SELECT 1 FROM users WHERE id = ?", (uid,)).fetchone():
        raise ApiError(404, "User not found.")
    ctx.db.execute("UPDATE users SET status = ? WHERE id = ?", (status, uid))
    if status != "active":
        ctx.db.execute("DELETE FROM sessions WHERE user_id = ?", (uid,))
    return {"ok": True}


@route("PATCH", r"/api/admin/users/(?P<uid>\d+)", roles=("admin",))
def admin_update_user(ctx, uid):
    uid = int(uid)
    row = ctx.db.execute("SELECT * FROM users WHERE id = ?", (uid,)).fetchone()
    if not row:
        raise ApiError(404, "User not found.")
    name = str(ctx.body.get("full_name") or row["full_name"]).strip()[:120]
    role = str(ctx.body.get("role") or row["role"])
    if role not in ("admin", "teacher", "student", "parent"):
        raise ApiError(400, "Invalid role.")
    if uid == ctx.uid and role != "admin":
        raise ApiError(400, "You cannot remove your own administrator role.")
    email = str(ctx.body.get("email") or row["email"]).strip().lower()
    if email != row["email"] and ctx.db.execute(
            "SELECT 1 FROM users WHERE email = ? AND id != ?", (email, uid)).fetchone():
        raise ApiError(409, "That email is already in use.")
    grade = str(ctx.body.get("grade") or row["grade"]).strip()[:40]
    subject = str(ctx.body.get("subject") or row["subject"]).strip()[:80]
    ctx.db.execute(
        "UPDATE users SET full_name = ?, role = ?, email = ?, grade = ?, subject = ? WHERE id = ?",
        (name, role, email, grade, subject, uid))
    return {"ok": True, "user": admin_user_row(ctx.db, uid)}


@route("DELETE", r"/api/admin/users/(?P<uid>\d+)", roles=("admin",))
def admin_delete_user(ctx, uid):
    uid = int(uid)
    if uid == ctx.uid:
        raise ApiError(400, "You cannot delete your own account.")
    ctx.db.execute("DELETE FROM users WHERE id = ?", (uid,))
    return {"ok": True}


@route("GET", r"/api/admin/parents", roles=("admin",))
def admin_parents(ctx):
    rows = [dict(r) for r in ctx.db.execute(
        """SELECT u.id, u.full_name, u.email,
                  (SELECT GROUP_CONCAT(s.full_name, ', ')
                   FROM parent_links pl JOIN users s ON s.id = pl.student_id
                   WHERE pl.parent_id = u.id) AS children
           FROM users u WHERE u.role = 'parent' ORDER BY u.full_name""")]
    return {"parents": rows}


@route("POST", r"/api/admin/parent-links", roles=("admin",))
def admin_link_parent(ctx):
    try:
        parent_id = int(ctx.body.get("parent_id"))
    except (TypeError, ValueError):
        raise ApiError(400, "Choose a parent.")
    student_id = ctx.body.get("student_id")
    email = str(ctx.body.get("student_email") or "").strip().lower()
    if student_id:
        student_id = int(student_id)
    elif email:
        row = ctx.db.execute(
            "SELECT id FROM users WHERE email = ? AND role = 'student'", (email,)).fetchone()
        if not row:
            raise ApiError(404, "No student account found with that email.")
        student_id = row["id"]
    else:
        raise ApiError(400, "Enter the student's email.")
    if not ctx.db.execute(
            "SELECT 1 FROM users WHERE id = ? AND role = 'parent'", (parent_id,)).fetchone():
        raise ApiError(404, "Parent not found.")
    ctx.db.execute(
        "INSERT OR IGNORE INTO parent_links(parent_id, student_id) VALUES(?,?)",
        (parent_id, student_id))
    return {"ok": True}


@route("POST", r"/api/admin/settings", roles=("admin",))
def admin_settings(ctx):
    allowed = ("school_name", "school_name_ar", "tagline", "address", "phone",
               "email", "academic_year", "logo")
    for key in allowed:
        if key in ctx.body:
            value = str(ctx.body.get(key) or "")
            if key == "logo" and len(value) > 3_000_000:
                raise ApiError(400, "Logo image is too large (max 1.5 MB).")
            ctx.db.execute(
                "INSERT INTO settings(key, value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
                (key, value))
    return {"ok": True, "settings": db.get_settings(ctx.db)}


@route("POST", r"/api/admin/enrollments", roles=("admin",))
def admin_enroll(ctx):
    try:
        teacher_id = int(ctx.body.get("teacher_id"))
        student_id = int(ctx.body.get("student_id"))
    except (TypeError, ValueError):
        raise ApiError(400, "Choose a teacher and a student.")
    subject = str(ctx.body.get("subject") or "").strip()[:80]
    teacher = ctx.db.execute(
        "SELECT * FROM users WHERE id = ? AND role = 'teacher'", (teacher_id,)).fetchone()
    if not teacher:
        raise ApiError(404, "Teacher not found.")
    ctx.db.execute(
        """INSERT INTO enrollments(teacher_id, student_id, subject, created_at)
           VALUES(?,?,?,?)
           ON CONFLICT(teacher_id, student_id) DO UPDATE SET subject = excluded.subject""",
        (teacher_id, student_id, subject or teacher["subject"], now()))
    return {"ok": True}


@route("POST", r"/api/admin/class-members", roles=("admin",))
def admin_class_member(ctx):
    try:
        student_id = int(ctx.body.get("student_id"))
        class_id = int(ctx.body.get("class_id"))
    except (TypeError, ValueError):
        raise ApiError(400, "Choose a class and a student.")
    ctx.db.execute("DELETE FROM class_members WHERE student_id = ?", (student_id,))
    ctx.db.execute("INSERT INTO class_members(class_id, student_id) VALUES(?,?)",
                   (class_id, student_id))
    row = ctx.db.execute("SELECT grade FROM classes WHERE id = ?", (class_id,)).fetchone()
    if row:
        ctx.db.execute("UPDATE users SET grade = ? WHERE id = ?", (row["grade"], student_id))
    return {"ok": True}
