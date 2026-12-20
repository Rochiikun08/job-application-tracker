# Job Application Tracker

A full-stack web app for tracking job applications, interview stages and
follow-ups.

**Status:** 🚧 API and client (list, detail, create, edit, delete) are done. Authentication is next.

## Why I'm building this
Applying for internships means juggling dozens of applications across
different sites. This tracker keeps everything in one place.

## Planned features
- Create, edit and delete applications
- Status pipeline with history
- Search, filter and dashboard
- Interviews and follow-up reminders
- User accounts

## Tech stack
React + TypeScript · Node.js + Express · PostgreSQL

## Documentation
See [docs/SCOPE.md](docs/SCOPE.md)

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
company and role, `500` unexpected error.

## Client

React + TypeScript (Vite) single-page app.

### Run it
cd client
cp .env.example .env     # set VITE_API_URL to your API address
npm install
npm run dev

### Features
- List with status filter (kept in the URL)
- Detail page with status history
- Create and edit forms with browser and server validation
- Delete with a confirmation dialog
- Success messages, page titles, and an unsaved-changes warning

### Screenshots
![Applications list](docs/screenshots/applications-list.png)
![Application detail](docs/screenshots/application-detail.png)
![Validation errors](docs/screenshots/new-application-errors.png)
![Edit form](docs/screenshots/edit-application.png)
![Delete dialog](docs/screenshots/delete-dialog.png)

### Known limitations
- No login yet; a hardcoded dev user is used (authentication is planned)
- The unsaved-changes warning covers closing or reloading the tab, not in-app navigation

## Running locally

1. Create the database and run `server/db/schema.sql`, then optionally `server/db/seed.sql`
2. API: `cd server && cp .env.example .env`, set your database password, then `npm install` and `npm run dev` (http://localhost:3000)
3. Client: `cd client && cp .env.example .env`, then `npm install` and `npm run dev` (http://localhost:5173)

## Roadmap
- [x] Week 1: Project scope and repository setup
- [x] Weeks 2–5: Database design, Express API and CRUD endpoints
- [ ] Weeks 6–8: React frontend
- [ ] Weeks 9–12: Authentication, tests and deployment

## Database design

![ER diagram](docs/er-diagram.png)

Key decisions:
- Current status is stored on `applications` and every change is logged in `status_history`
- Status values are limited to a fixed set using CHECK constraints
- Deleting an application cascades to its history and interviews
- Each user can't have two applications for the same company and role