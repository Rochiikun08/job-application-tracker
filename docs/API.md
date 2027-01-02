# API Design: Job Application Tracker

Reference for the `applications` endpoints, built in Week 4, and the `auth` endpoints, built in Week 9. Status history and interviews came in Week 5.

## Conventions

- **Base URL (local):** `http://localhost:3000`
- **Format:** JSON requests and responses. Clients send `Content-Type: application/json`.
- **Naming:** URLs use plural nouns (`/applications`). The HTTP method says what to do.
- **JSON fields use `camelCase`**, while database columns use `snake_case`. The API layer maps between them.
- **Dates** are `YYYY-MM-DD` strings (`dateApplied`, `followUpOn`). **Timestamps** are ISO 8601 strings in UTC (`createdAt`, `updatedAt`).
- **Authentication:** every `/applications` endpoint needs a logged-in user. Log in with `POST /auth/login`; the server sends a session cookie (`sid`) that the client sends back on each request. Without a valid session these endpoints return `401` with `{ "message": "Not logged in" }`. Each user only ever sees their own applications, and applications belonging to other users are treated as if they don't exist (404).
- **Sample login (local development only):** the seed file creates `dev@example.com` with the password `devpassword123`.

## Allowed status values

`wishlist`, `applied`, `online_assessment`, `interview`, `offer`, `rejected`, `withdrawn`

## The application object

```json
{
  "id": 1,
  "company": "Atlassian",
  "role": "Software Engineer Intern",
  "status": "applied",
  "jobUrl": null,
  "location": null,
  "source": null,
  "dateApplied": "2026-11-10",
  "followUpOn": null,
  "notes": null,
  "createdAt": "2026-11-10T01:23:45.000Z",
  "updatedAt": "2026-11-10T01:23:45.000Z"
}
```

## Endpoints at a glance

| Action | Method | Path | Success status |
|---|---|---|---|
| List | GET | `/applications` | 200 |
| Get one | GET | `/applications/:id` | 200 |
| Create | POST | `/applications` | 201 |
| Update | PATCH | `/applications/:id` | 200 |
| Delete | DELETE | `/applications/:id` | 204 |
| History | GET | `/applications/:id/history` | 200 |
| Register | POST | `/auth/register` | 201 |
| Log in | POST | `/auth/login` | 200 |
| Who am I | GET | `/auth/me` | 200 |
| Log out | POST | `/auth/logout` | 204 |

---

## POST `/auth/register`

Creates an account. Login and sessions come next, so for now this only stores the new user.

**Body**

| Field | Required | Rules |
|---|---|---|
| `email` | yes | A valid-looking email address, at most 254 characters. It is trimmed and lower-cased, so `Me@Example.com` and `me@example.com` are the same account |
| `password` | yes | At least 8 characters and at most 72 bytes. It is not trimmed, and it can't contain a NUL character |

The 72-byte limit exists because bcrypt ignores everything after the first 72 bytes. Characters outside plain English text use more than one byte each, so the limit is in bytes.

**Example request**

```json
{ "email": "me@example.com", "password": "correct horse" }
```

**Success: 201** with only the new user's id and email:

```json
{ "id": 2, "email": "me@example.com" }
```

The password is stored only as a bcrypt hash (cost 12). The password and the hash are never returned and never logged.

**Errors**

| Status | When |
|---|---|
| 400 | `email` or `password` is missing, the wrong type, too short or too long, or the email isn't valid. The body is not a JSON object, or isn't valid JSON |
| 409 | An account with this email already exists |

---

## POST `/auth/login`

Logs a user in. On success the server starts a session and sends a cookie named `sid`. The browser sends that cookie back automatically on later requests, which is how the server knows who is calling.

**Body**

| Field | Required | Rules |
|---|---|---|
| `email` | yes | A string. It is trimmed and lower-cased before the lookup |
| `password` | yes | A non-empty string |

**Example request**

```json
{ "email": "me@example.com", "password": "correct horse" }
```

**Success: 200** with the user's id and email, plus a `Set-Cookie` header:

```json
{ "id": 2, "email": "me@example.com" }
```

The cookie is `HttpOnly` (scripts on the page can't read it), `SameSite=Lax` (other sites can't make the browser send it), and `Secure` (HTTPS only) in production. A session lasts 7 days. Each login starts a new session id.

**Errors**

| Status | When |
|---|---|
| 400 | `email` or `password` is missing or isn't a string, or the body isn't valid JSON |
| 401 | The email or the password is wrong. The message is always `Invalid email or password`, so it never reveals which one was wrong or whether an account exists |

---

## GET `/auth/me`

Returns the user who is logged in, according to the session cookie. Clients use it to check whether someone is logged in, for example when the page first loads.

**Success: 200**

```json
{ "id": 2, "email": "me@example.com" }
```

**Errors**

| Status | When |
|---|---|
| 401 | There is no session, it has expired, or the account no longer exists. The message is `Not logged in` |

---

## POST `/auth/logout`

Ends the session. The session is deleted on the server and the `sid` cookie is cleared in the browser, so the old cookie stops working at once. It is safe to call when nobody is logged in.

**Success: 204** with no body.

---

## GET `/applications`

Returns the current user's applications.

**Query parameters (optional)**

| Name | Meaning |
|---|---|
| `status` | Only return applications with this status, e.g. `?status=applied` |

**Success: 200** with a JSON array of application objects, newest first (`created_at` descending, then `id` descending). An empty list returns `[]`, not an error. Pagination is a later improvement.

**Errors**

| Status | When |
|---|---|
| 400 | `status` isn't one of the allowed values |

---

## GET `/applications/:id`

Returns one application.

**Success: 200** with the application object.

**Errors**

| Status | When |
|---|---|
| 400 | `:id` isn't a positive integer |
| 404 | No application with that id exists for the current user |

---

## POST `/applications`

Creates an application.

**Body**

| Field | Required | Rules |
|---|---|---|
| `company` | yes | Non-empty string after trimming, at most 200 characters |
| `role` | yes | Non-empty string after trimming, at most 200 characters |
| `status` | no | One of the allowed values. Defaults to `wishlist` |
| `jobUrl` | no | An `http` or `https` URL of at most 2000 characters, or `null` |
| `location` | no | String, or `null` |
| `source` | no | String, or `null` (e.g. SEEK, LinkedIn, referral) |
| `dateApplied` | no | `YYYY-MM-DD`, or `null` |
| `followUpOn` | no | `YYYY-MM-DD`, or `null` |
| `notes` | no | String, or `null` |

Fields the client shouldn't control (`id`, `userId`, `createdAt`, `updatedAt`) are ignored if sent.

**Example request**

```json
{ "company": "Canva", "role": "Frontend Intern", "status": "applied", "dateApplied": "2026-11-12" }
```

**Success: 201** with the created application object.
Creating an application also records its first status-history entry (`fromStatus: null`, `toStatus` equal to the new status). Both rows are saved in one database transaction, so either both exist or neither does.

**Errors**

| Status | When |
|---|---|
| 400 | `company` or `role` is missing or empty, `status` is invalid, a date is malformed, or the body isn't valid JSON |
| 409 | The user already has an application for the same company and role |

---

## PATCH `/applications/:id`

Updates only the fields that are sent. Anything omitted stays unchanged.

**Body:** any of `company`, `role`, `status`, `jobUrl`, `location`, `source`, `dateApplied`, `followUpOn`, `notes`, with the same rules as POST. Optional fields can be set to `null` to clear them. `company` and `role` can't be cleared. The `id`, `userId`, `createdAt` and `updatedAt` fields can't be changed.

**Example request**

```json
{ "status": "interview", "followUpOn": "2026-11-28" }
```

**Success: 200** with the full updated application object.

**Errors**

| Status | When |
|---|---|
| 400 | `:id` isn't a positive integer, the body is empty (no updatable fields), or a field fails validation |
| 404 | No application with that id exists for the current user |
| 409 | The change would duplicate another of the user's applications (same company and role) |

**Status history:** when `status` changes, an entry is added to the application's history (`fromStatus` is the old status, `toStatus` the new one). Updating other fields, or sending the same status again, adds nothing. The update and the history entry are saved in one database transaction, and the row is locked while it runs, so two simultaneous updates can't record the wrong `fromStatus`.

---

## DELETE `/applications/:id`

Deletes the application. Its status history and interviews are deleted with it (`ON DELETE CASCADE`).

**Success: 204** with no body.

**Errors**

| Status | When |
|---|---|
| 400 | `:id` isn't a positive integer |
| 404 | No application with that id exists for the current user |

---

## GET `/applications/:id/history`

Returns the status changes of one application, newest first. History is written by the server only: when an application is created, and whenever its status changes. Clients can't create, edit or delete history entries.

**Success: 200** with an array of entries:

```json
[
  { "id": 7, "fromStatus": "applied", "toStatus": "interview",
    "changedAt": "2026-11-28T03:12:00.000Z", "note": null },
  { "id": 3, "fromStatus": null, "toStatus": "applied",
    "changedAt": "2026-11-10T01:23:45.000Z", "note": null }
]
```

The first entry of an application has `fromStatus: null`.

**Errors**

| Status | When |
|---|---|
| 400 | `:id` isn't a positive integer |
| 404 | No application with that id exists for the current user |

## Input limits

| Field | Maximum length |
|---|---|
| `company` | 200 characters |
| `role` | 200 characters |
| `location` | 200 characters |
| `source` | 100 characters |
| `notes` | 5000 characters |
| `jobUrl` | 2000 characters, and it must be an `http` or `https` URL |

Text values are trimmed first. Values containing a NUL character are rejected. A request body larger than 50 KB is rejected with `413`.

## Error response format

Every error returns JSON in this shape:

```json
{ "message": "Validation failed", "errors": [ { "field": "company", "message": "company is required" } ] }
```

`errors` is only present for validation problems (400). Other errors return just `message`. Unexpected failures return 500 with a generic message, and the real error is logged on the server, never sent to the client.

### Errors that apply to every endpoint

These are handled centrally, so they don't depend on the route.

| Status | Message | When |
|---|---|---|
| 400 | `Request body is not valid JSON` | The body can't be parsed as JSON (for example a missing quote or brace) |
| 401 | `Not logged in` | A request to any `/applications` endpoint has no valid session |
| 404 | `Route not found` | No endpoint matches the URL, for example `GET /nonsense` |
| 413 | `Request body is too large` | The request body is bigger than 50 KB |
| 500 | `Internal server error` | An unexpected failure, such as the database being down |

## Status codes used

| Code | Meaning here |
|---|---|
| 200 | OK, with a body |
| 201 | Created |
| 204 | Success, no body |
| 400 | The client sent something invalid |
| 401 | Not logged in, or the login details were wrong |
| 404 | The resource doesn't exist (or isn't yours), or no route matches |
| 409 | Conflict with an existing record |
| 413 | The request body is too large |
| 500 | Unexpected server error |

## Implementation notes

- **Always use query parameters** (`$1`, `$2`, ...) with `pool.query`. Never join user input into SQL strings.
- **Map columns to camelCase** in one helper (e.g. `date_applied` becomes `dateApplied`) so routes never repeat it.
- **Return dates as `YYYY-MM-DD` strings.** The `pg` driver converts `DATE` columns to JavaScript `Date` objects, which shifts the day in some time zones. This is fixed once in `db.ts` with a type parser, which also converts `BIGINT` ids to numbers.
- **Map database errors to HTTP errors:** PostgreSQL error code `23505` (unique violation) becomes 409, and `23514` (check violation) becomes 400.
- **Keep `app.use(express.json())` above the routes**, and the 404 and error handlers below them.
- **The temporary `/dev/applications` and `/dev/echo` routes have been removed.** The real endpoints replace them.
- **Writes that touch more than one table use `withTransaction`**, and every query inside it runs on the `client` it provides, never on `pool`.

## Build order and progress

- [x] GET `/applications`
- [x] GET `/applications/:id`
- [x] POST `/applications`
- [x] PATCH `/applications/:id`
- [x] DELETE `/applications/:id`
- [x] JSON 404 for unknown routes and a central error handler
- [x] POST `/auth/register`
- [x] POST `/auth/login` and GET `/auth/me`
- [x] POST `/auth/logout`
- [x] Protect `/applications` with `requireAuth` and use the logged-in user
- [ ] Login and register screens in the client (Week 9)

Each endpoint was built, tested for success and error cases in Postman (collection in `docs/postman/`), then merged through its own pull request.