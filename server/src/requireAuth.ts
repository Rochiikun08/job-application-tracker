import type { NextFunction, Request, Response } from "express";

// Put this in front of any route that needs a logged-in user.
// No session means the request stops here with 401.
export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (req.session.userId === undefined) {
    res.status(401).json({ message: "Not logged in" });
    return;
  }
  next();
}

// The id of the logged-in user. Only call this inside routes that sit behind
// requireAuth, so the session is guaranteed to have one.
export function userIdOf(req: Request): number {
  const id = req.session.userId;
  if (id === undefined) {
    throw new Error("userIdOf was called on a route that isn't behind requireAuth");
  }
  return id;
}
