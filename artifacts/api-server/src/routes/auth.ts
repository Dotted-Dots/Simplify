import { Router, type IRouter } from "express";
import crypto from "crypto";
import { promises as dns } from "dns";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, usersTable } from "@workspace/db";
import { LoginBody } from "@workspace/api-zod";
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

function ageToYearGroup(age: number | null | undefined): string {
  if (!age || age < 13) return "year10";
  if (age <= 14) return "year10";
  if (age === 15) return "year10";
  if (age === 16) return "year11";
  if (age >= 17) return "year12";
  return "year10";
}

async function isEmailDomainValid(email: string): Promise<{ valid: boolean; reason?: string }> {
  const parts = email.split("@");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return { valid: false, reason: "Invalid email format" };
  const domain = parts[1].toLowerCase().trim();
  if (domain.length < 3 || !domain.includes(".")) return { valid: false, reason: "Invalid email domain" };

  try {
    const mx = await dns.resolveMx(domain).catch(() => [] as Awaited<ReturnType<typeof dns.resolveMx>>);
    if (mx && mx.length > 0) return { valid: true };
    const a = await dns.resolve(domain).catch(() => [] as string[]);
    if (a && a.length > 0) return { valid: true };
    return { valid: false, reason: "That email domain doesn't seem to exist." };
  } catch {
    return { valid: false, reason: "Could not verify the email domain." };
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
    age: user.age,
    yearGroup: user.yearGroup,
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

const ExtendedRegisterBody = z.object({
  username: z.string().min(1).max(40),
  email: z.string().email(),
  password: z.string().min(6),
  weeklyTopic: z.string(),
  age: z.number().int().min(10).max(25).optional(),
});

router.post("/auth/register", async (req, res): Promise<void> => {
  const parsed = ExtendedRegisterBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { username, email, password, weeklyTopic, age } = parsed.data;

  // Validate that the email domain actually exists (DNS check)
  const dnsCheck = await isEmailDomainValid(email);
  if (!dnsCheck.valid) {
    res.status(400).json({ error: dnsCheck.reason ?? "Invalid email domain." });
    return;
  }

  const [existing] = await db.select().from(usersTable).where(eq(usersTable.email, email));
  if (existing) {
    res.status(409).json({ error: "Email already in use" });
    return;
  }

  const yearGroup = ageToYearGroup(age);
  const passwordHash = hashPassword(password);
  const [user] = await db.insert(usersTable).values({
    username, email, passwordHash, weeklyTopic,
    age: age ?? null, yearGroup,
    totalXp: 0, level: 1, streak: 0,
  }).returning();

  const token = generateToken(user.id);
  logger.info({ userId: user.id, yearGroup }, "User registered");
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

// Forgot password — placeholder for when email service is connected.
// Currently returns a friendly message; logs the request for an admin to handle.
router.post("/auth/forgot-password", async (req, res): Promise<void> => {
  const { email } = req.body as { email?: string };
  if (!email || typeof email !== "string") {
    res.status(400).json({ error: "Email is required" });
    return;
  }

  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email));
  if (user) {
    logger.info({ userId: user.id, email }, "Password reset requested (no email service configured)");
  }
  // Always return success to prevent email enumeration
  res.json({
    message: "If that email is on file, a reset link has been sent. (Email service is not yet connected — contact support meanwhile.)",
  });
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
