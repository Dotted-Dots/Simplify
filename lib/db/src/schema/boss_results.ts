import { pgTable, serial, integer, real, timestamp, text } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const bossResultsTable = pgTable("boss_results", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  username: text("username").notNull(),
  score: integer("score").notNull(),
  totalQuestions: integer("total_questions").notNull(),
  percentage: real("percentage").notNull(),
  timeMs: integer("time_ms").notNull(),
  xpEarned: integer("xp_earned").notNull().default(0),
  completedAt: timestamp("completed_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertBossResultSchema = createInsertSchema(bossResultsTable).omit({ id: true, completedAt: true });
export type InsertBossResult = z.infer<typeof insertBossResultSchema>;
export type BossResult = typeof bossResultsTable.$inferSelect;
