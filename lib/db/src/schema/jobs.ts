import { pgTable, text, serial, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { companiesTable } from "./companies";

export const jobsTable = pgTable("jobs", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  companyId: integer("company_id").references(() => companiesTable.id),
  companyName: text("company_name").notNull(),
  companyLogo: text("company_logo"),
  description: text("description").notNull().default(""),
  summary: text("summary"),
  salaryMin: integer("salary_min"),
  salaryMax: integer("salary_max"),
  currency: text("currency").notNull().default("INR"),
  experience: text("experience"),
  skills: text("skills").array().notNull().default([]),
  location: text("location").notNull(),
  remote: boolean("remote").notNull().default(false),
  employmentType: text("employment_type").notNull().default("fulltime"),
  category: text("category").notNull().default("general"),
  source: text("source").notNull(),
  sourceUrl: text("source_url").notNull().unique(),
  postedDate: timestamp("posted_date", { withTimezone: true }).notNull().defaultNow(),
  expiryDate: timestamp("expiry_date", { withTimezone: true }),
  featured: boolean("featured").notNull().default(false),
  aiInsights: text("ai_insights"),
  // AI match scoring
  matchScore: integer("match_score"),
  matchReasons: text("match_reasons").array().notNull().default([]),
  missingSkills: text("missing_skills").array().notNull().default([]),
  // Import filtering
  isFiltered: boolean("is_filtered").notNull().default(false),
  isExpired: boolean("is_expired").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertJobSchema = createInsertSchema(jobsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertJob = z.infer<typeof insertJobSchema>;
export type Job = typeof jobsTable.$inferSelect;
