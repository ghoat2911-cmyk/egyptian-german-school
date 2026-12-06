"""Seed the database with a realistic demo school."""

import datetime
import os
import random
import secrets

from . import db
from .auth import hash_password

PALETTE = [
    "#C8102E", "#1B4B9B", "#9E0B24", "#123A7B", "#E85468",
    "#0E2450", "#7F0A1E", "#46587A", "#0A1C3D", "#1F4E79",
]


def now(delta_minutes: int = 0) -> str:
    t = datetime.datetime.now(datetime.timezone.utc).replace(microsecond=0)
    return (t + datetime.timedelta(minutes=delta_minutes)).isoformat()


TEACHERS = [
    ("Sarah Müller", "German Language", "#C8102E",
     "Guten Tag! I have been teaching German at EGS since 2014. I believe every learner can fall in love with a new language."),
    ("Omar El-Sawy", "Mathematics", "#1B4B9B",
     "Mathematics is the music of reason. Let's solve problems together, one step at a time."),
    ("Nadine Farouk", "English Language", "#9E0B24",
     "Reading opens doors. I coach our debate team and love creative writing workshops."),
    ("Karim Abdel-Aziz", "Science", "#123A7B",
     "Curiosity is the engine of science. Our lab is always open for a good question."),
    ("Heba Mansour", "Arabic Language", "#E85468",
     "اللغة العربية هوية وذوق. I teach Arabic with stories, poetry and lots of conversation."),
    ("Jonas Weber", "ICT & Media", "#0E2450",
     "From block coding to film editing — I help students build with technology responsibly."),
    ("Mariam Adly", "Social Studies", "#46587A", ""),
    ("Layla Nabil", "Art & Design", "#7F0A1E", ""),
]

CLASSES = [
    ("Grade 6A", "Grade 6", "Room 104", 1),
    ("Grade 6B", "Grade 6", "Room 106", 4),
    ("Grade 7A", "Grade 7", "Room 201", 0),
    ("Grade 7B", "Grade 7", "Room 203", 2),
    ("Grade 8A", "Grade 8", "Room 302", 3),
]

CORE_TEACHERS = [0, 1, 2, 3, 4, 5]  # German, Math, English, Science, Arabic, ICT

STUDENT_SEED = [
    ("Lina Hassan", "female", "Grade 7A"),
    ("Ziad Hassan", "male", "Grade 6A"),
    ("Nour El-Sayed", "female", "Grade 7A"),
    ("Adam Fahmy", "male", "Grade 7A"),
    ("Malak Adel", "female", "Grade 6A"),
    ("Youssef Sami", "male", "Grade 6A"),
    ("Jana Rashad", "female", "Grade 7B"),
    ("Omar Halim", "male", "Grade 7B"),
    ("Farida Nabil", "female", "Grade 8A"),
    ("Seif Fouad", "male", "Grade 8A"),
]

MALE_NAMES = [
    "Ali", "Hassan", "Karim", "Mahmoud", "Tarek", "Yassin", "Marwan",
    "Khaled", "Amr", "Sherif", "Fares", "Louay", "Ibrahim", "Mostafa", "Amin",
]
FEMALE_NAMES = [
    "Mariam", "Salma", "Yara", "Hana", "Dina", "Aya", "Rania", "Sofia",
    "Nada", "Hala", "Engy", "Menna", "Rokaya", "Layla", "Nourhan",
]
FAMILY_NAMES = [
    "Hassan", "El-Sayed", "Mostafa", "Fahmy", "Adel", "Sami", "Rashad",
    "Halim", "Nabil", "Fouad", "Kamal", "Salem", "Zaki", "Sabry", "Gamal",
    "Riad", "Shawky", "Talaat", "Mansour", "Fathi",
]

PARENT_NAMES = [
    ("Hassan Mahmoud", "father"),
    ("Dalia Nabil", "mother"),
    ("Mona Kamal", "mother"),
    ("Ahmed Sabry", "father"),
    ("Rania Fouad", "mother"),
    ("Sherif Adel", "father"),
    ("Hala Mansour", "mother"),
    ("Tarek Salem", "father"),
    ("Nevine Zaki", "mother"),
    ("Amr Fathy", "father"),
    ("Sahar Riad", "mother"),
    ("Khaled Shawky", "father"),
    ("Ghada Talaat", "mother"),
    ("Mostafa Gamal", "father"),
    ("Yasmin Rashed", "mother"),
    ("Hany El-Banna", "father"),
    ("Rokaya Samir", "mother"),
    ("Ashraf Helal", "father"),
    ("Noha Amin", "mother"),
    ("Wael Shoukry", "father"),
    ("Doaa Farid", "mother"),
    ("Hesham Attia", "father"),
    ("Sally Magdy", "mother"),
    ("Ehab Galal", "father"),
    ("Mai Selim", "mother"),
    ("Tamer Younis", "father"),
    ("Rasha Naguib", "mother"),
    ("Bassem Hazem", "father"),
    ("Nermine Ezzat", "mother"),
    ("Ayman Ragab", "father"),
]

PARENT_CHILDREN = ["Lina Hassan", "Ziad Hassan", "Nour El-Sayed"]

REASONS = [
    "Outstanding participation in class",
    "Helped a classmate",
    "Excellent homework",
    "Great presentation",
    "Perfect attendance this week",
    "Creative thinking",
    "Tidy and organized work",
    "Late submission",
    "Talking during lesson",
    "Missing equipment",
]

COMMENTS = [
    "This is fantastic — thank you!",
    "Well done everyone 👏",
    "Count me in!",
    "Dankeschön!",
    "So proud of this group.",
    "Can't wait for the next session.",
    "Great initiative.",
]


def email_for(full_name: str, domain: str = "egs.edu.eg") -> str:
    parts = full_name.lower().replace("ü", "ue").replace("ö", "oe").replace("ä", "ae")
    slug = ".".join("".join(c for c in p if c.isalnum()) for p in parts.split())
    return f"{slug}@{domain}"


def run():
    rng = random.Random(20260815)

    # In production the public demo passwords must never work. The admin
    # account uses the credentials supplied by the hosting environment; every
    # other seeded account gets a random password and can be reset from the
    # admin console.
    production = os.environ.get("EGS_PRODUCTION") == "1"
    admin_email = os.environ.get("EGS_ADMIN_EMAIL", "admin@egs.edu.eg").strip().lower()
    admin_password = os.environ.get("EGS_ADMIN_PASSWORD", "")
    if production and not admin_password:
        admin_password = secrets.token_urlsafe(12)
        print("=" * 66)
        print("  PRODUCTION: EGS_ADMIN_PASSWORD was not set.")
        print(f"  Generated admin password: {admin_password}")
        print("  Save it now, then set EGS_ADMIN_PASSWORD in your host.")
        print("=" * 66)

    with db.get_db() as conn:
        db.ensure_settings(conn)
        used_emails = set()

        def add_user(role, name, email, password, **kw):
            if production:
                if role == "admin":
                    email = admin_email
                    password = admin_password
                else:
                    password = secrets.token_urlsafe(18)
            email = email.lower()
            base, _, domain = email.partition("@")
            n = 2
            while email in used_emails or conn.execute(
                "SELECT 1 FROM users WHERE email = ?", (email,)
            ).fetchone():
                email = f"{base}{n}@{domain}"
                n += 1
            used_emails.add(email)
            cur = conn.execute(
                """INSERT INTO users
                   (role, full_name, email, password_hash, phone, grade, subject,
                    bio, avatar_color, status, created_at)
                   VALUES (?,?,?,?,?,?,?,?,?,'active',?)""",
                (
                    role, name, email, hash_password(password),
                    kw.get("phone", ""), kw.get("grade", ""), kw.get("subject", ""),
                    kw.get("bio", ""), kw.get("color", rng.choice(PALETTE)),
                    now(-rng.randint(8000, 20000)),
                ),
            )
            return cur.lastrowid, email

        # ---- admin -------------------------------------------------------
        admin_id, _ = add_user(
            "admin", "Dr. Yasmine Hassan", "admin@egs.edu.eg", "Admin@123",
            phone="+20 100 554 1200", color="#0B1220",
            bio="School principal and platform administrator.",
        )

        # ---- teachers ----------------------------------------------------
        teacher_ids = []
        teacher_emails = []
        for name, subject, color, bio in TEACHERS:
            tid, mail = add_user(
                "teacher", name, email_for(name), "Teacher@123",
                subject=subject, color=color, bio=bio,
                phone=f"+20 12{rng.randint(10000000, 99999999)}",
            )
            teacher_ids.append(tid)
            teacher_emails.append(mail)
        sarah_id = teacher_ids[0]
        omar_id = teacher_ids[1]
        nadine_id = teacher_ids[2]
        karim_id = teacher_ids[3]
        heba_id = teacher_ids[4]
        jonas_id = teacher_ids[5]
        mariam_id = teacher_ids[6]
        layla_id = teacher_ids[7]

        # ---- classes -----------------------------------------------------
        class_ids = {}
        for name, grade, room, homeroom_idx in CLASSES:
            cur = conn.execute(
                "INSERT INTO classes(name, grade, room, homeroom_teacher_id, created_at) VALUES(?,?,?,?,?)",
                (name, grade, room, teacher_ids[homeroom_idx], now(-30000)),
            )
            class_ids[name] = cur.lastrowid

        # ---- students ----------------------------------------------------
        students = list(STUDENT_SEED)
        by_class = {}
        for name, sex, klass in students:
            by_class.setdefault(klass, []).append(name)

        # fill every class to 8 students
        for cname in class_ids:
            need = 8 - len(by_class.get(cname, []))
            while need > 0:
                sex = "female" if rng.random() < 0.5 else "male"
                first = rng.choice(FEMALE_NAMES if sex == "female" else MALE_NAMES)
                full = f"{first} {rng.choice(FAMILY_NAMES)}"
                if full in [s[0] for s in students]:
                    continue
                students.append((full, sex, cname))
                by_class.setdefault(cname, []).append(full)
                need -= 1

        student_ids = {}
        for name, sex, klass in students:
            sid, _mail = add_user(
                "student", name, email_for(name), "Student@123",
                grade=klass, color=rng.choice(PALETTE),
                phone=f"+20 11{rng.randint(10000000, 99999999)}",
            )
            student_ids[name] = sid
            conn.execute(
                "INSERT INTO class_members(class_id, student_id) VALUES(?,?)",
                (class_ids[klass], sid),
            )
            for ti in CORE_TEACHERS:
                conn.execute(
                    "INSERT INTO enrollments(teacher_id, student_id, subject, created_at) VALUES(?,?,?,?)",
                    (teacher_ids[ti], sid, TEACHERS[ti][1], now(-25000)),
                )

        # ---- parents -----------------------------------------------------
        parent_ids = {}
        remaining = [s[0] for s in students if s[0] not in PARENT_CHILDREN]
        demo_parent_id = None
        for idx, (pname, relation) in enumerate(PARENT_NAMES):
            pid, _mail = add_user(
                "parent", pname, email_for(pname), "Parent@123",
                phone=f"+20 10{rng.randint(10000000, 99999999)}",
                color=rng.choice(PALETTE),
                bio=f"{relation.capitalize()} of an EGS learner.",
            )
            parent_ids[pname] = pid
            if idx == 0:
                demo_parent_id = pid
            if idx == 0:
                children = ["Lina Hassan", "Ziad Hassan"]
            elif idx == 1:
                children = ["Nour El-Sayed"]
            else:
                take = 2 if rng.random() < 0.32 else 1
                children = remaining[:take]
                remaining = remaining[take:]
            for child in children:
                if child in student_ids:
                    conn.execute(
                        "INSERT OR IGNORE INTO parent_links(parent_id, student_id) VALUES(?,?)",
                        (pid, student_ids[child]),
                    )
        # any unlinked student gets the demo parent
        for sname, sid in student_ids.items():
            if not conn.execute(
                "SELECT 1 FROM parent_links WHERE student_id = ?", (sid,)
            ).fetchone():
                conn.execute(
                    "INSERT INTO parent_links(parent_id, student_id) VALUES(?,?)",
                    (demo_parent_id, sid),
                )

        lina_id = student_ids["Lina Hassan"]
        ziad_id = student_ids["Ziad Hassan"]

        # ---- posts -------------------------------------------------------
        def add_post(author_id, body, audience="school", class_name=None,
                     minutes=-120, pinned=0):
            cur = conn.execute(
                "INSERT INTO posts(author_id, body, audience, class_id, pinned, created_at) VALUES(?,?,?,?,?,?)",
                (author_id, body, audience,
                 class_ids.get(class_name) if class_name else None, pinned, now(minutes)),
            )
            return cur.lastrowid

        def visible_users_for(post_id, audience, class_name):
            if audience == "teachers":
                return teacher_ids + [admin_id]
            if audience == "class":
                ids = [r["student_id"] for r in conn.execute(
                    "SELECT student_id FROM class_members WHERE class_id = ?",
                    (class_ids[class_name],))]
                ids += teacher_ids + [admin_id]
                return ids
            return [u for u in student_ids.values()] + teacher_ids + [admin_id]

        def like(post_id, audience, class_name, count):
            pool = visible_users_for(post_id, audience, class_name)
            for uid in rng.sample(pool, min(count, len(pool))):
                conn.execute(
                    "INSERT OR IGNORE INTO post_likes(post_id, user_id) VALUES(?,?)",
                    (post_id, uid))

        def comment(post_id, author_id, body, minutes):
            conn.execute(
                "INSERT INTO post_comments(post_id, author_id, body, created_at) VALUES(?,?,?,?)",
                (post_id, author_id, body, now(minutes)))

        p = add_post(admin_id,
                     "Welcome back, EGS families! The 2026 / 2027 academic year begins on Sunday, September 6. "
                     "You can find the full calendar, uniform guidelines and bus routes in the Parents' Handbook. "
                     "We wish every learner a year full of curiosity and growth.",
                     "school", minutes=-2880, pinned=1)
        like(p, "school", None, 18)
        comment(p, student_ids["Lina Hassan"], "Looking forward to it!", -2800)
        comment(p, demo_parent_id, "Thank you, Dr. Yasmine.", -2700)

        p = add_post(admin_id,
                     "Parent–Teacher Conference: Thursday, December 18, 15:00–18:00. "
                     "Book your 10-minute slot through your child's homeroom teacher. Childcare will be available in the library.",
                     "school", minutes=-600, pinned=1)
        like(p, "school", None, 11)
        comment(p, demo_parent_id, "Booked. See you there.", -540)

        p = add_post(sarah_id,
                     "Guten Morgen, Grade 7A! This week we are preparing our 'Meine Familie' posters. "
                     "Bring photos or drawings of your family members — we will present on Thursday. "
                     "Remember: no online translators for the final text! 😊",
                     "class", "Grade 7A", minutes=-240)
        like(p, "class", "Grade 7A", 14)
        comment(p, lina_id, "Can I bring a drawing of my grandmother too?", -220)
        comment(p, sarah_id, "Of course, Lina — the more the better!", -210)
        comment(p, student_ids["Nour El-Sayed"], "I already started mine!", -190)

        p = add_post(omar_id,
                     "Grade 7A: the algebra revision sheet is now in the homework tab. "
                     "Those who score above 90% on Friday's quiz earn a bonus star. Bring your compass and ruler.",
                     "class", "Grade 7A", minutes=-420)
        like(p, "class", "Grade 7A", 9)
        comment(p, student_ids["Adam Fahmy"], "Is the quiz on chapter 4 only?", -390)
        comment(p, omar_id, "Chapters 3 and 4, Adam.", -380)

        p = add_post(nadine_id,
                     "English Club auditions are next Tuesday in the auditorium. "
                     "Prepare a one-minute monologue — any theme. All grades welcome!",
                     "school", minutes=-520)
        like(p, "school", None, 22)
        comment(p, student_ids["Jana Rashad"], "Is it okay to perform a poem?", -480)
        comment(p, nadine_id, "Absolutely, Jana.", -470)

        p = add_post(karim_id,
                     "Science Fair 2026: projects are due January 14. Teams of three, maximum budget 500 EGP. "
                     "This year's theme is 'Sustainable Cities'. I can't wait to see your prototypes!",
                     "school", minutes=-1500)
        like(p, "school", None, 16)

        p = add_post(heba_id,
                     "أحسنت يا طلاب الصف السادس! مجلة الفصل الجديدة جاهزة، وننتظر مشاركاتكم في قسم القصص القصيرة.",
                     "class", "Grade 6B", minutes=-900)
        like(p, "class", "Grade 6B", 7)

        p = add_post(jonas_id,
                     "Staff reminder: the digital report cards must be finalised by Wednesday 16:00. "
                     "I have added a short tutorial in the shared drive. Ping me for help.",
                     "teachers", minutes=-1100)
        like(p, "teachers", None, 6)

        p = add_post(sarah_id,
                     "Reminder for the Grade 7B book club: we meet in Room 201 on Sunday after school. "
                     "This month's book is 'Emil und die Detektive'.",
                     "class", "Grade 7B", minutes=-1600)
        like(p, "class", "Grade 7B", 8)

        p = add_post(mariam_id,
                     "Grade 8A field trip to the National Museum of Egyptian Civilization is confirmed for December 2. "
                     "Permission slips must be signed by Thursday.",
                     "class", "Grade 8A", minutes=-2000)
        like(p, "class", "Grade 8A", 10)

        p = add_post(layla_id,
                     "Our winter art exhibition opens in the foyer next week. The theme is 'Two Cultures, One Canvas'. "
                     "Come and see what our students created!",
                     "school", minutes=-2400)
        like(p, "school", None, 13)

        # ---- points ------------------------------------------------------
        for sname, sid in student_ids.items():
            teachers_for_student = [r["teacher_id"] for r in conn.execute(
                "SELECT teacher_id FROM enrollments WHERE student_id = ?", (sid,))]
            for _ in range(rng.randint(3, 6)):
                amount = rng.choice([1, 1, 2, 2, 2, 3, -1])
                conn.execute(
                    "INSERT INTO points(student_id, teacher_id, amount, reason, created_at) VALUES(?,?,?,?,?)",
                    (sid, rng.choice(teachers_for_student), amount,
                     rng.choice(REASONS), now(-rng.randint(10, 20000))),
                )

        # ---- assignments -------------------------------------------------
        assignment_titles = {
            "German Language": ["Family poster & presentation", "Vocabulary journal: Woche 4", "Reading: Emil und die Detektive"],
            "Mathematics": ["Algebra revision sheet", "Fractions problem set", "Geometry project: city map"],
            "English Language": ["Persuasive essay draft", "Book review: Holes", "Debate preparation notes"],
            "Science": ["Sustainable cities proposal", "Lab report: water filtration", "Ecosystems worksheet"],
            "Arabic Language": ["قصة قصيرة: مجلة الفصل", "إعراب الجمل", "قراءة: رحلة إلى الأقصر"],
            "ICT & Media": ["Scratch animation project", "Digital citizenship poster", "Podcast episode script"],
        }
        subject_names = {i: TEACHERS[i][1] for i in CORE_TEACHERS}
        for cname, cid in class_ids.items():
            for ti in CORE_TEACHERS:
                titles = assignment_titles[subject_names[ti]]
                title = rng.choice(titles)
                due = now(rng.randint(60, 14000))
                cur = conn.execute(
                    "INSERT INTO assignments(teacher_id, class_id, subject, title, description, due_date, created_at) VALUES(?,?,?,?,?,?,?)",
                    (teacher_ids[ti], cid, subject_names[ti], title,
                     "Please complete the task carefully and submit it in class. Ask questions before the deadline.",
                     due, now(-rng.randint(500, 4000))),
                )
                aid = cur.lastrowid
                members = [r["student_id"] for r in conn.execute(
                    "SELECT student_id FROM class_members WHERE class_id = ?", (cid,))]
                for member in members:
                    if rng.random() < 0.45:
                        conn.execute(
                            "INSERT INTO assignment_status(assignment_id, student_id, status, updated_at) VALUES(?,?,?,?)",
                            (aid, member, "done", now(-rng.randint(10, 900))),
                        )

        # ---- conversations ----------------------------------------------
        def conversation(a_id, b_id, lines):
            cur = conn.execute(
                "INSERT INTO conversations(created_at) VALUES(?)", (now(-3000),))
            cid = cur.lastrowid
            conn.execute(
                "INSERT INTO conversation_members(conversation_id, user_id, last_read_at) VALUES(?,?,?)",
                (cid, a_id, None))
            conn.execute(
                "INSERT INTO conversation_members(conversation_id, user_id, last_read_at) VALUES(?,?,?)",
                (cid, b_id, None))
            last_at = now(-3000)
            for sender, body, minutes in lines:
                conn.execute(
                    "INSERT INTO messages(conversation_id, sender_id, body, created_at) VALUES(?,?,?,?)",
                    (cid, sender, body, now(minutes)))
                last_at = now(minutes)
            conn.execute(
                "UPDATE conversation_members SET last_read_at = ? WHERE conversation_id = ?",
                (last_at, cid))
            return cid

        c1 = conversation(sarah_id, lina_id, [
            (sarah_id, "Good morning Lina! I loved your pronunciation in class today. Keep it up!", -320),
            (lina_id, "Thank you Frau Müller! I practiced with the audio you sent.", -300),
            (sarah_id, "Wonderful. Could you bring your family photos for the poster tomorrow?", -285),
        ])
        c2 = conversation(sarah_id, demo_parent_id, [
            (sarah_id, "Good evening Mr. Hassan. Lina is doing beautifully in German — she earned 6 stars this month.", -1500),
            (demo_parent_id, "That's wonderful to hear. She practices at home every night.", -1440),
            (sarah_id, "It shows! I'd love to discuss her progress at the conference on the 18th.", -1400),
        ])
        conversation(sarah_id, omar_id, [
            (omar_id, "Sarah, can we swap the Grade 7A quiz slot on Thursday? The lab is free only in the morning.", -800),
            (sarah_id, "Sure, I'll take the 11:00 slot. I'll update the calendar.", -760),
            (omar_id, "Danke! 🙌", -750),
        ])
        conversation(omar_id, lina_id, [
            (omar_id, "Lina, your revision sheet looks great. Question 7 needs one more step — try again and send me a photo.", -2200),
            (lina_id, "I fixed it, sir. Is it correct now?", -2100),
            (omar_id, "Perfect. Well done!", -2050),
        ])
        conversation(nadine_id, lina_id, [
            (nadine_id, "Your book review draft is strong, Lina. Watch the past tense in paragraph 3.", -3000),
            (lina_id, "Thank you Miss Nadine, I'll correct it tonight.", -2950),
        ])
        conversation(nadine_id, demo_parent_id, [
            (nadine_id, "Good afternoon Mr. Hassan, I'd like to recommend Lina for the debate team.", -5000),
            (demo_parent_id, "She would love that. Please go ahead.", -4900),
        ])
        conversation(karim_id, demo_parent_id, [
            (karim_id, "Mr. Hassan, Ziad's science project idea is excellent. We need two more team members.", -700),
            (demo_parent_id, "I'll ask him to speak to his classmates tomorrow.", -650),
        ])
        conversation(heba_id, lina_id, [
            (heba_id, "أحسنت يا لينا في درس اليوم، استمري في القراءة.", -1200),
            (lina_id, "شكراً يا أستاذة هبة، سأقرأ القصة كاملة هذا الأسبوع.", -1150),
        ])
        conversation(admin_id, sarah_id, [
            (admin_id, "Sarah, the parents' portal is live. Please make sure your Grade 7A feed is up to date.", -4000),
            (sarah_id, "Done — the family poster task is posted. I'll add the rubric tomorrow.", -3900),
        ])
        conversation(admin_id, demo_parent_id, [
            (admin_id, "Welcome to the EGS parent portal, Mr. Hassan! You can now message your children's teachers directly.", -4100),
            (demo_parent_id, "Thank you. This is much easier than email chains!", -4050),
        ])
        conversation(jonas_id, omar_id, [
            (jonas_id, "Omar, I uploaded the report card tutorial. Let me know if the export fails.", -3300),
            (omar_id, "Works fine on my side. Thanks Jonas.", -3250),
        ])
        conversation(nadine_id, ziad_id, [
            (nadine_id, "Ziad, great job on the vocabulary quiz! 18/20.", -900),
        ])

        # make a few threads unread for demo users
        conn.execute(
            """UPDATE conversation_members SET last_read_at = ?
               WHERE conversation_id = ? AND user_id = ?""",
            (now(-400), c1, lina_id))
        conn.execute(
            """UPDATE conversation_members SET last_read_at = ?
               WHERE conversation_id = ? AND user_id = ?""",
            (now(-2000), c2, demo_parent_id))
