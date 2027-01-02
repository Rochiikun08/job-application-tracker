# Job Application Tracker

A full-stack web app for tracking job applications, interview stages and
follow-ups.

**Status:** 🚧 Phase 1 is complete: the API and the client (list, detail,
create, edit, delete) are done. Authentication (register, login, sessions) is built on the server. The client login screens are next.

![Applications list](docs/screenshots/applications-list.png)

## Why I'm building this

Applying for internships means juggling dozens of applications across
different sites. This tracker keeps everything in one place.

## Features

Working now:
- Create, edit and delete applications
- Status pipeline with a history of every status change
- Filter the list by status (the filter is kept in the URL)
- Validation in the browser and on the server, with errors shown per field
- Success messages, page titles and an unsaved-changes warning

Planned:
- Search and a dashboard
- Interviews and follow-up reminders
- User accounts

## Tech stack

React + TypeScript (Vite) · Node.js + Express 5 + TypeScript · PostgreSQL

## Getting started

### Prerequisites

- Node.js v26.13.1 and npm (check with `node -v`)
- PostgreSQL, with the `psql` command available

### 1. Clone and install

```bash
git clone https://github.com/Rochiikun08/job-application-tracker
cd job-application-tracker
cd server && npm install && cd ..
cd client && npm install && cd ..
```

### 2. Create the database

Replace `your_user` and `job_tracker` with your own PostgreSQL user and the
database name you want. You'll be asked for the password each time.

```bash
psql -U your_user -h localhost -c "CREATE DATABASE job_tracker;"
psql -U your_user -h localhost -d job_tracker -f server/db/schema.sql
psql -U your_user -h localhost -d job_tracker -f server/db/seed.sql
```

The seed file adds a sample user and a few sample applications. Sample login (local development only): dev@example.com / devpassword123.

### 3. Configure and start the API

```bash
cd server
cp .env.example .env
```

Open `server/.env` and fill in your database connection details (see the
comments in `.env.example`). Set `CLIENT_ORIGIN` to `http://localhost:5173`.
Never commit `.env`. 
Also set SESSION_SECRET to a long random value, for example the output of openssl rand -hex 32. The server won't start without it.

```bash
npm run dev
```

The API runs at http://localhost:3000.

### 4. Configure and start the client

In a second terminal:

```bash
cd client
cp .env.example .env     # VITE_API_URL should be http://localhost:3000
npm run dev
```

Open http://localhost:5173. You should see the sample applications.

## Client

### Screenshots

![Application detail](docs/screenshots/application-detail.png)
![Validation errors](docs/screenshots/new-application-errors.png)
![Edit form](docs/screenshots/edit-application.png)
![Delete dialog](docs/screenshots/delete-dialog.png)

### Known limitations

- The client has no login screens yet, so it can't load data until they're added. The API already requires login.
- The unsaved-changes warning covers closing or reloading the tab, not
  navigating between pages inside the app

## API

Base URL: `http://localhost:3000`. Full details are in [docs/API.md](docs/API.md).

| Action | Method | Path | Success |
|---|---|---|---|
| List (optional `?status=`) | GET | `/applications` | 200 |
| Get one | GET | `/applications/:id` | 200 |
| Create | POST | `/applications` | 201 |
| Update | PATCH | `/applications/:id` | 200 |
| Delete | DELETE | `/applications/:id` | 204 |
| History | GET | `/applications/:id/history` | 200 |
| Register | POST | `/auth/register` | 201 |
| Log in | POST | `/auth/login` | 200 |
| Who am I | GET | `/auth/me` | 200 |
| Log out | POST | `/auth/logout` | 204 |

All `/applications` endpoints require a logged-in user; without one they return `401`.

Every application keeps a **status history**. The server records an entry when
an application is created and whenever its status changes. The change and its
history entry are saved in one database transaction, so they can't get out of
sync. Text fields have length limits, `jobUrl` must be an `http` or `https`
URL, and request bodies over 50 KB are rejected with `413`. See
[docs/API.md](docs/API.md) for the details.

Example:

```bash
curl -X POST http://localhost:3000/applications \
  -H "Content-Type: application/json" \
  -d '{"company": "Canva", "role": "Frontend Intern", "status": "applied"}'
```

A Postman collection is in [docs/postman/](docs/postman/). Import it and select
an environment with `baseUrl` set to `http://localhost:3000`.

Errors are always JSON: `400` invalid input, `404` not found, `409` duplicate
company and role, `413` body too large, `500` unexpected error.

## Project structure

```
client/   React + TypeScript app (pages, form logic, API helpers)
server/   Express API (routes, validation, database access)
  db/     schema.sql and seed.sql
docs/     Scope, API reference, ER diagram, screenshots, Postman collection
```

## Database design

![ER diagram](docs/er-diagram.png)

Key decisions:
- Current status is stored on `applications` and every change is logged in `status_history`
- Status values are limited to a fixed set using CHECK constraints
- Deleting an application cascades to its history and interviews
- Each user can't have two applications for the same company and role

## Design decisions

- **Parameterized SQL everywhere.** Values are never joined into query text, which prevents SQL injection.
- **Transactions for status changes.** An update and its history row succeed or fail together.
- **Validation in two places.** The browser gives fast feedback, and the server is the final authority. Server field errors are shown next to the right input.
- **Safe links.** The client only renders job posting links that start with `http` or `https`, even though the API already rejects anything else.
- **Filter in the URL.** The status filter survives a refresh and can be bookmarked.

## Roadmap

- [x] Week 1: Project scope and repository setup
- [x] Weeks 2–5: Database design, Express API and CRUD endpoints
- [x] Weeks 6–8: React frontend (list, detail, create, edit, delete)
- [ ] Weeks 9–12: Authentication, tests and deployment

## Documentation

See [docs/SCOPE.md](docs/SCOPE.md) for the original scope.
