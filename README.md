# Egyptian German School — Learning Platform

A complete, English-language school community platform built exclusively for the
**Egyptian German School (المدرسة المصرية الألمانية)**. It brings teachers,
students and parents into one secure space: class feeds, star rewards, homework,
direct messaging and a full administrator console.

The whole application is self-contained: a Python standard-library web server, a
SQLite database and a hand-crafted single-page frontend. No Node.js, no npm, no
external services and no cloud account are required.

---

## Quick start

1. Install **Python 3.11 or newer** (only the standard library is used).
2. Double-click **`start.bat`**, or run:

   ```bat
   python server.py
   ```

3. The browser opens automatically at **http://127.0.0.1:8000**.

On first launch the server creates `data/school.db` and seeds a realistic demo
school: 8 teachers, 5 classes, 40 students, 30 parents, posts, comments, stars,
homework and conversations.

### Demo accounts

| Role    | Email                          | Password      |
| ------- | ------------------------------ | ------------- |
| Admin   | `admin@egs.edu.eg`             | `Admin@123`   |
| Teacher | `sarah.mueller@egs.edu.eg`     | `Teacher@123` |
| Student | `lina.hassan@egs.edu.eg`       | `Student@123` |
| Parent  | `hassan.mahmoud@egs.edu.eg`    | `Parent@123`  |

The sign-in screen also has one-click buttons for each demo role **when the site
is opened on the local machine**. On a public deployment those shortcuts are
hidden and the demo accounts receive random passwords automatically.

---

## What's inside

### School feed
- Announcements posted to the whole school, to a single class, or to teachers only.
- Likes, threaded comments, pinned posts and audience badges.
- Live leaderboard of students by stars, plus class and community highlights.

### Stars & student profiles
- Teachers award positive or negative points with a reason.
- Every student has a profile: star score, timeline of awards, classes, teachers,
  family links and quick actions.
- Printable-style progress cards and per-class rosters.

### Per-teacher student workspaces
- Students do **not** see one mixed stream. Each teacher has a separate
  classroom workspace, reachable from the student's **My teachers** hub.
- A workspace shows that teacher's subject, class posts, homework, the student's
  star history with that teacher and a direct message shortcut.
- Parents open the same workspace per child, labelled as their child's classroom.

### Homework
- Teachers create assignments with subject, class, due date, description and
  points, then track completion.
- Students tick work off; parents see their children's homework grouped per child.
- Owners see submission progress bars per assignment.

### Messaging
- Direct conversations between teacher ↔ teacher, teacher ↔ student and
  teacher ↔ parent, plus parent ↔ teacher replies.
- Unread counters in the sidebar, conversation search and live chat view.
- Permission checks prevent messaging people outside a legitimate relationship.

### Classes
- Class pages with homeroom teacher, room, roster, class feed and assignments.
- Teachers see their own classes highlighted; admins manage every class.

### Admin console
- **Overview** — student, teacher, parent and class totals, pending approvals and
  recent activity.
- **Approvals** — review every new registration, approve, suspend or reject.
- **People** — search and filter all accounts, edit roles and details, delete
  accounts, and link parents to students.
- **Classes** — create classes, choose homeroom teachers and manage rosters.
- **Settings** — school name (English + Arabic), tagline, academic year, address,
  phone, email and **the school logo**.

### Accounts & security
- Self-registration as **teacher**, **student** or **parent**; new accounts are
  **pending** until an administrator approves them.
- Passwords hashed with `scrypt`; sessions stored server-side in SQLite and sent as
  `HttpOnly`, `SameSite=Lax` cookies.
- Strict Content-Security-Policy, role-based API permissions and parameterised SQL.
- Profile page for every user: update details, change password, sign out.

### Design
- Clean school identity: white surfaces with deep navy, school red and blue accents only.
  Sora for headings with Manrope for text and Cairo for Arabic script.
- Fully responsive: desktop sidebar becomes a slide-in drawer on small screens.
- Accessible forms, keyboard-friendly modals, toast notifications and reduced-motion
  support.
- The official school logo is transparent, so it sits cleanly on white and blue
  surfaces. It appears on the sign-in screen, sidebar, boot screen and admin settings,
  and can be replaced from the admin console.

---

## Project structure

```
Default Project/
├─ server.py              HTTP server, static files, cookies, CSP
├─ start.bat              one-click Windows launcher
├─ egs/
│  ├─ db.py               SQLite schema, connections, settings defaults
│  ├─ auth.py             scrypt hashing, sessions, public user shape
│  ├─ seed.py             demo school data
│  └─ api.py              JSON API: routes, permissions, business logic
├─ static/
│  ├─ index.html          SPA shell
│  ├─ css/app.css         full design system
│  ├─ js/app.js           hash router, views, actions
│  └─ assets/             school logo and crest
└─ data/school.db         created automatically on first run
```

---

## Configuration

Environment variables (optional):

| Variable            | Default       | Purpose                                      |
| ------------------- | ------------- | -------------------------------------------- |
| `EGS_HOST`          | `127.0.0.1`   | Bind address (`0.0.0.0` on a host)           |
| `EGS_PORT`          | `8000`        | Port (Render's `PORT` is used when set)      |
| `EGS_PRODUCTION`    | unset         | `1` enables production mode                  |
| `EGS_ADMIN_EMAIL`   | `admin@egs.edu.eg` | Admin email created on first seed       |
| `EGS_ADMIN_PASSWORD`| unset         | Admin password created on first seed         |
| `EGS_SECURE_COOKIES`| `1` in prod   | Mark session cookies `Secure` (HTTPS only)   |
| `EGS_DEBUG`         | unset         | Include error details in 500 replies         |
| `EGS_VERBOSE`       | unset         | Log every HTTP request                       |

Command-line flags:

```bat
python server.py --no-browser   REM do not open a browser tab
```

### Resetting the demo data

Stop the server, delete the `data` folder, then start again. A fresh database is
created and seeded automatically.

---

## Publish on the internet (Render)

The project ships with a `Dockerfile` and a `render.yaml` blueprint, so it can
run on [Render](https://render.com) without any server administration.

1. **Put the project on GitHub.** Create an empty repository, then upload the
   project folder with GitHub Desktop or the GitHub website. Do **not** upload
   the local `data/` folder — it is excluded by `.gitignore`.
2. In Render choose **New → Blueprint**, connect the repository and apply the
   blueprint. Render reads `render.yaml` and builds the `Dockerfile`.
3. When Render asks for `EGS_ADMIN_PASSWORD`, enter a strong password (12+
   characters). This becomes the admin password on the first launch.
4. Wait for the deploy to finish, then open the `https://…onrender.com` address
   shown by Render. Sign in with `admin@egs.edu.eg` and the password you chose.
5. Invite teachers, students and parents to register. New accounts stay
   **pending** until you approve them in *Admin → Approvals*.

### Important: free plan vs. real school data

Render's **free** plan uses an ephemeral disk. The site and link stay online,
but accounts, posts and homework **reset whenever the service restarts or you
deploy again**. Use it as a preview, not for real school records.

For real use, change `plan: free` to `plan: starter` in `render.yaml` and
uncomment the `disk:` block (1 GB is enough), then push the change. The monthly
cost is around **$7** and the data lives at `/app/data` permanently. The same
`onrender.com` link keeps working — no domain purchase is required.

The free instance also sleeps after about 15 minutes without visitors, so the
first visit afterwards can take up to a minute to wake up.

### Security checklist before going public

- Set a strong `EGS_ADMIN_PASSWORD`; never ship the demo passwords.
- Delete or rename any real student data before making the repository public.
- Keep the GitHub repository **private** if it contains school information.
- Back up the `data/school.db` file (paid plan) from time to time.
- After launch, change the admin email/password from *Profile & settings* if
  needed and remove accounts that should not exist.

---

## Notes for the school

- **Approving staff and families:** new sign-ups appear under *Admin → Approvals*.
  Nothing is visible to a pending account until it is approved.
- **Parent ↔ student links:** create them in *Admin → People → Link parent*. Linked
  parents immediately see their child's classes, homework, stars and teachers.
- **Changing the logo:** *Admin → Settings → School logo*. Pick a PNG/JPEG/SVG up to
  1.5 MB; it is stored in the database and applied everywhere instantly. A PNG with a
  transparent background works best on the white and blue surfaces.
- **Backups:** the entire platform state lives in `data/school.db`. Copy that file
  while the server is stopped to back everything up.
- **Deployment:** the included server is intended for the school network or a small
  server. Put it behind a reverse proxy with HTTPS if it will be reachable from the
  internet.

---

© Egyptian German School · المدرسة المصرية الألمانية — built for the school community.
