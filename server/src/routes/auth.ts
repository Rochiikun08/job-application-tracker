import bcrypt from "bcrypt";
import { Router } from "express";
import { pool } from "../db.js";
import { isUniqueViolation } from "../dbErrors.js";
import { validateRegistration } from "../authValidation.js";

export const authRouter = Router();

// How much work each hash takes. Higher is slower for attackers, and for you.
const BCRYPT_COST = 12;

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
