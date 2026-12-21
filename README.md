# GridWatch GH: Community Power Outage Log & Backup Planner

CS3139 Web Technologies, End of First Semester Examination 2026/2027, Question 1.

## Project Overview

GridWatch GH helps communities in Ghana deal with unplanned power outages ("dumsor"), voltage fluctuations and high backup-power costs. Residents post live power status reports for their neighbourhood, confirm each other's reports so the information is more reliable, read safety and energy-saving guides, and plan their work and study around electricity patterns. Administrators moderate reports, publish official advisories and see platform metrics.

The project is split into two repositories:

| Part | Repository | Tech |
|---|---|---|
| Frontend | https://github.com/ronnyy-kd/gridwatch-frontend | HTML, CSS, JavaScript |
| Backend | https://github.com/ronnyy-kd/gridwatch-backend | Node.js, Express, PostgreSQL |

The database is a PostgreSQL instance hosted on Neon.

## Deployment Links

| Part | Host | Link |
|---|---|---|
| Frontend | GitHub Pages | https://ronnyy-kd.github.io/gridwatch-frontend/ |
| Frontend | Render | https://gridwatch-frontend-9p5k.onrender.com |
| Backend API | Render | https://gridwatch-backend-uld7.onrender.com |

Note: the backend runs on Render's free plan and goes to sleep when idle. The first request after a quiet period can take up to about a minute while it wakes up.

## Login Details

| Role | Email | Password |
|---|---|---|
| Regular user | testuser@example.com | password123 |
| Admin | admin@gridwatch.com | admin123 |

Anyone can also create their own account on the sign-up page.

## Feature Checklist

### 1. Accounts & Location Profiles (15 marks)
- ✅ User registration
- ✅ User login (JWT, passwords hashed with bcrypt)
- ✅ Set city, suburb/neighbourhood (e.g. East Legon, Madina, Kumasi)
- ✅ Set preferred backup setup (inverter, solar, power bank, generator, none)
- ✅ Edit profile details (name, location, backup setup, password)

### 2. Outage & Power Status Feed (15 marks)
- ✅ Post live power status reports
- ✅ Area / neighbourhood
- ✅ Status: Power On, Outage, Low Voltage
- ✅ Estimated duration and notes
- ✅ Timestamp
- ✅ Search and filter by area, status, recency and keyword

### 3. Community Advisories, Tips & Verification (15 marks)
- ✅ Confirm / upvote reports (one confirmation per user, not on your own report)
- ✅ Safety & Energy-Saving Tips section with topic filter and search
- ✅ Bookmark helpful guides and view saved guides
- ✅ Summary of recent reports for a chosen area (last 24 hours)

### 4. Admin Moderation & Insights (15 marks)
- ✅ Admin actions restricted to the admin role (server-side checks)
- ✅ Verify or remove false/spam outage reports
- ✅ Publish and edit official safety advisories (also delete)
- ✅ Manage safety and energy-saving guides
- ✅ Platform metrics: total reports, active outage areas, registered users

## Installation Instructions (run locally)

Requirements: Node.js 18+ and a PostgreSQL database (local, or a free hosted one such as Neon).

### Backend

```bash
git clone https://github.com/ronnyy-kd/gridwatch-backend.git
cd gridwatch-backend
npm install
cp .env.example .env      # on Windows PowerShell: copy .env.example .env
```

Edit `.env`:

```
PORT=5000
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DBNAME
JWT_SECRET=a-long-random-secret
FRONTEND_ORIGIN=*
DB_SSL=true        # true for hosted databases such as Neon, false for local PostgreSQL
```

Create the tables, tips and demo accounts, then start the server:

```bash
npm run init-db
npm start
```

The API runs at http://localhost:5000 (check http://localhost:5000/api/tips).

### Frontend

```bash
git clone https://github.com/ronnyy-kd/gridwatch-frontend.git
cd gridwatch-frontend
```

Open `js/config.js` and set the API address:

```js
window.GW_API_BASE = 'http://localhost:5000/api';
```

Then open `index.html` in a browser (or serve the folder with any static server).

## API Overview

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET/PUT /api/auth/me` |
| Reports | `GET /api/reports` (filters: area, status, recency, q), `POST /api/reports`, `POST /api/reports/:id/confirm`, `GET /api/reports/summary?area=` |
| Tips | `GET /api/tips`, `GET /api/tips/categories`, `POST /api/tips/:id/bookmark` |
| Advisories | `GET /api/advisories` |
| Admin (admin role only) | `GET /api/admin/metrics`, `PATCH /api/admin/reports/:id/verify`, `DELETE /api/admin/reports/:id`, advisories and tips create/edit/delete |

## AI Accountability & Attribution Log

| AI tool | Used for | What I modified or verified myself |
|---|---|---|
| Claude (Anthropic) | Generated the first version of the Express API, the PostgreSQL schema and seed data (tips, demo accounts), and the frontend pages (HTML, CSS and JavaScript) | I ran the backend and frontend on my own computer, registered and logged in as a normal user and as the admin, posted reports, confirmed reports, saved tips, and used the admin page. I also checked the data in my Neon database and the live deployed site. |
| Claude (Anthropic) | Step-by-step help with setup, deployment and fixing errors | I created my own Neon database, GitHub repositories and Render service, entered my own environment variables, and pushed and deployed the code myself. |

### Personal reflection

When I first ran the backend, the page `/api/tips` showed "Could not load tips" and the terminal gave an `ENOTFOUND` error for a host called "base". Claude helped me understand that this meant my `DATABASE_URL` in the `.env` file was not a real connection string, because I had not pasted the Neon string correctly. I fixed it by pasting the full Neon connection string into `.env`, saving the file, and restarting the server, and the tips then loaded from the database.
