import { Router, type IRouter } from "express";
import crypto from "crypto";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";
import { RegisterBody, LoginBody } from "@workspace/api-zod";
import { logger } from "../lib/logger";

const router: IRouter = Router();

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password + "nexuslearn_salt").digest("hex");
}

function generateToken(userId: number): string {
  return Buffer.from(`${userId}:${Date.now()}:nexuslearn_secret`).toString("base64");
}

function parseToken(token: string): number | null {
  try {
    const decoded = Buffer.from(token, "base64").toString("utf-8");
    const parts = decoded.split(":");
    if (parts.length < 3) return null;
    const id = parseInt(parts[0], 10);
    return isNaN(id) ? null : id;
  } catch {
    return null;
  }
}

function formatUserResponse(user: typeof usersTable.$inferSelect) {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    weeklyTopic: user.weeklyTopic,
    totalXp: user.totalXp,
    level: user.level,
    streak: user.streak,
    createdAt: user.createdAt.toISOString(),
  };
}

export async function getUserFromRequest(req: { headers: Record<string, string | string[] | undefined> }): Promise<typeof usersTable.$inferSelect | null> {
  const auth = req.headers["authorization"];
  if (!auth || typeof auth !== "string") return null;
  const token = auth.replace("Bearer ", "");
  const userId = parseToken(token);
  if (!userId) return null;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  return user ?? null;
}

router.post("/auth/register", async (req, res): Promise<void> => {
  const parsed = RegisterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { username, email, password, weeklyTopic } = parsed.data;
  const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, email));
  if (existing) {
    res.status(409).json({ error: "Email already in use" });
    return;
  }

  const passwordHash = hashPassword(password);
  const [user] = await db.insert(usersTable).values({
    username, email, passwordHash, weeklyTopic, totalXp: 0, level: 1, streak: 0,
  }).returning();

  const token = generateToken(user.id);
  logger.info({ userId: user.id }, "User registered");
  res.status(201).json({ user: formatUserResponse(user), token });
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { email, password } = parsed.data;
  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email));

  if (!user || user.passwordHash !== hashPassword(password)) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  await db.update(usersTable).set({ lastActiveAt: new Date() }).where(eq(usersTable.id, user.id));
  const token = generateToken(user.id);
  logger.info({ userId: user.id }, "User logged in");
  res.json({ user: formatUserResponse(user), token });
});

// Google sign-in via access token — server verifies with Google's userinfo endpoint
router.post("/auth/google-userinfo", async (req, res): Promise<void> => {
  const { accessToken } = req.body as { accessToken?: string };

  if (!accessToken) {
    res.status(400).json({ error: "Access token is required" });
    return;
  }

  let googleUser: { email: string; name: string; sub: string } | null = null;

  try {
    const response = await fetch(`https://www.googleapis.com/oauth2/v3/userinfo`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!response.ok) {
      res.status(401).json({ error: "Invalid Google access token" });
      return;
    }

    const data = await response.json() as { email: string; name: string; sub: string };
    googleUser = data;
  } catch (err) {
    logger.error({ err }, "Google userinfo request failed");
    res.status(401).json({ error: "Could not verify Google identity" });
    return;
  }

  if (!googleUser?.email) {
    res.status(400).json({ error: "Google account has no email" });
    return;
  }

  const { email, name, sub } = googleUser;

  // Find existing user
  const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, email));
  if (existing) {
    await db.update(usersTable).set({ lastActiveAt: new Date() }).where(eq(usersTable.id, existing.id));
    const token = generateToken(existing.id);
    logger.info({ userId: existing.id }, "Google sign-in: existing user");
    res.json({ user: formatUserResponse(existing), token, isNewUser: false, weeklyTopic: existing.weeklyTopic });
    return;
  }

  // Create new user
  const rawUsername = (name ?? email.split("@")[0]).replace(/\s+/g, "").slice(0, 24) || "Learner";
  const username = rawUsername || "Learner";
  const passwordHash = `google:${sub ?? crypto.randomUUID()}`;

  const [newUser] = await db.insert(usersTable).values({
    username, email, passwordHash, weeklyTopic: "", totalXp: 0, level: 1, streak: 0,
  }).returning();

  const token = generateToken(newUser.id);
  logger.info({ userId: newUser.id }, "Google sign-in: new user created");
  res.status(201).json({ user: formatUserResponse(newUser), token, isNewUser: true, weeklyTopic: "" });
});

router.post("/auth/logout", async (_req, res): Promise<void> => {
  res.json({ message: "Logged out successfully" });
});

router.get("/auth/me", async (req, res): Promise<void> => {
  const user = await getUserFromRequest(req as Parameters<typeof getUserFromRequest>[0]);
  if (!user) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  res.json(formatUserResponse(user));
});

export default router;
