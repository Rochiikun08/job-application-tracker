import bcrypt from "bcrypt";
import { Router, type Request } from "express";
import { pool } from "../db.js";
import { isUniqueViolation } from "../dbErrors.js";
import { validateLogin, validateRegistration } from "../authValidation.js";
import { SESSION_COOKIE_NAME, sessionCookieOptions } from "../session.js";

export const authRouter = Router();

// How much work each hash takes. Higher is slower for attackers, and for you.
const BCRYPT_COST = 12;

// A real hash of a throwaway password. When a login uses an email that doesn't
// exist, we still compare against this, so the request takes as long as a real
// one and the response time doesn't reveal which emails have accounts.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", BCRYPT_COST);

// express-session uses callbacks. These wrap them so we can use await.
function regenerateSession(req: Request): Promise<void> {
  return new Promise((resolve, reject) =>
    req.session.regenerate((err) => (err ? reject(err) : resolve())),
  );
}
function saveSession(req: Request): Promise<void> {
  return new Promise((resolve, reject) =>
    req.session.save((err) => (err ? reject(err) : resolve())),
  );
}

// POST /auth/register   body: { "email": "...", "password": "..." }
authRouter.post("/register", async (req, res) => {
  const result = validateRegistration(req.body);
  if (!result.ok) {
    res.status(400).json({ message: "Validation failed", errors: result.errors });
    return;
  }
  const { email, password } = result.value;

  // Only the hash is ever stored. The password itself is never saved or logged.
  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);

  try {
    const inserted = await pool.query<{ id: number; email: string }>(
      `INSERT INTO users (email, password_hash)
       VALUES ($1, $2)
       RETURNING id, email`,
      [email, passwordHash],
    );
    const user = inserted.rows[0];
    if (!user) throw new Error("Insert returned no row");

    // Send back only id and email, never the hash
    res.status(201).json({ id: user.id, email: user.email });
  } catch (err) {
    if (isUniqueViolation(err)) {
      res.status(409).json({ message: "An account with this email already exists" });
      return;
    }
    throw err;
  }
});

// POST /auth/login   body: { "email": "...", "password": "..." }
authRouter.post("/login", async (req, res) => {
  const result = validateLogin(req.body);
  if (!result.ok) {
    res.status(400).json({ message: "Validation failed", errors: result.errors });
    return;
  }
  const { email, password } = result.value;

  const found = await pool.query<{ id: number; email: string; password_hash: string }>(
    "SELECT id, email, password_hash FROM users WHERE email = $1",
    [email],
  );
  const user = found.rows[0];

  // Always run one comparison, whether or not the email exists
  const passwordOk = await bcrypt.compare(password, user ? user.password_hash : DUMMY_HASH);

  if (!user || !passwordOk) {
    // The same message for "no such email" and "wrong password"
    res.status(401).json({ message: "Invalid email or password" });
    return;
  }

  // Start a brand-new session id at login, so an id an attacker planted
  // before login is useless afterwards ("session fixation")
  await regenerateSession(req);
  req.session.userId = user.id;
  await saveSession(req);

  res.json({ id: user.id, email: user.email });
});

// GET /auth/me   returns who is logged in, or 401
authRouter.get("/me", async (req, res) => {
  const userId = req.session.userId;
  if (userId === undefined) {
    res.status(401).json({ message: "Not logged in" });
    return;
  }

  const found = await pool.query<{ id: number; email: string }>(
    "SELECT id, email FROM users WHERE id = $1",
    [userId],
  );
  const user = found.rows[0];
  if (!user) {
    // The account was deleted after this session was created
    res.status(401).json({ message: "Not logged in" });
    return;
  }
  res.json({ id: user.id, email: user.email });
});

// POST /auth/logout   ends the session. Safe to call when already logged out.
authRouter.post("/logout", (req, res, next) => {
  // Deleting the session row is what really logs the user out
  req.session.destroy((err) => {
    if (err) {
      next(err);
      return;
    }
    // Also tell the browser to forget the cookie
    res.clearCookie(SESSION_COOKIE_NAME, sessionCookieOptions);
    res.status(204).end();
  });
});
