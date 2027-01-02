import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { pool } from "./db.js";

// What we remember about a logged-in browser. It is stored on the server,
// in the "session" table. The browser only holds a random session id.
declare module "express-session" {
  interface SessionData {
    userId: number;
  }
}

const secret = process.env.SESSION_SECRET;
if (!secret || secret.length < 32) {
  throw new Error(
    "SESSION_SECRET is missing or too short. Set it in server/.env (see .env.example).",
  );
}

const PgStore = connectPgSimple(session);

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export const SESSION_COOKIE_NAME = "sid";

// Exported so logout can clear the cookie with exactly the same settings
export const sessionCookieOptions = {
  httpOnly: true, // JavaScript on the page can't read the cookie
  sameSite: "lax", // not sent with requests that start on other sites
  secure: process.env.NODE_ENV === "production", // HTTPS only in production
} as const;

export const sessionMiddleware = session({
  // Where session data lives: the "session" table in PostgreSQL
  store: new PgStore({ pool, tableName: "session" }),
  // Used to sign the cookie, so a forged session id is rejected
  secret,
  name: SESSION_COOKIE_NAME,
  // Don't rewrite unchanged sessions, and don't create one until someone logs in
  resave: false,
  saveUninitialized: false,
  cookie: { ...sessionCookieOptions, maxAge: SEVEN_DAYS_MS },
});
