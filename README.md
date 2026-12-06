# Job Application Tracker

A full-stack web app for tracking job applications, interview stages and
follow-ups.

**Status:** 🚧 In development (Week 5 complete: status history, transactions and input validation)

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

## Running locally

1. Create the database and run `server/db/schema.sql`
2. Optional sample data: run `server/db/seed.sql`
3. `cd server && cp .env.example .env`, then set your database password
4. `npm install`
5. `npm run dev`
6. Visit http://localhost:3000/health/db

## Roadmap
- [x] Week 1: Project scope and repository setup
- [ ] Weeks 2–5: Database design, Express API and CRUD endpoints
- [ ] Weeks 6–8: React frontend
- [ ] Weeks 9–12: Authentication, tests and deployment

## Database design

![ER diagram](docs/er-diagram.png)

Key decisions:
- Current status is stored on `applications` and every change is logged in `status_history`
- Status values are limited to a fixed set using CHECK constraints
- Deleting an application cascades to its history and interviews
- Each user can't have two applications for the same company and role