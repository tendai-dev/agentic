import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, boolean, integer } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const externalCredentials = pgTable("external_credentials", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  platform: text("platform").notNull(), // e.g., "tennis_club_website"
  platformUrl: text("platform_url"),
  username: text("username").notNull(),
  encryptedPassword: text("encrypted_password").notNull(),
  isActive: boolean("is_active").default(false),
  lastTest: text("last_test"),
  capabilities: text("capabilities"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const bookingRequests = pgTable("booking_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  preferredDate: text("preferred_date").notNull(),
  preferredTime: text("preferred_time").notNull(),
  courtType: text("court_type").notNull(),
  backupTime: text("backup_time"),
  status: text("status").notNull().default("waiting"), // waiting, booked, failed, cancelled
  courtNumber: text("court_number"),
  bookedAt: timestamp("booked_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const chatMessages = pgTable("chat_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id).notNull(),
  message: text("message").notNull(),
  isUser: boolean("is_user").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  externalCredentials: many(externalCredentials),
  bookingRequests: many(bookingRequests),
  chatMessages: many(chatMessages),
}));

export const externalCredentialsRelations = relations(externalCredentials, ({ one }) => ({
  user: one(users, {
    fields: [externalCredentials.userId],
    references: [users.id],
  }),
}));

export const bookingRequestsRelations = relations(bookingRequests, ({ one }) => ({
  user: one(users, {
    fields: [bookingRequests.userId],
    references: [users.id],
  }),
}));

export const chatMessagesRelations = relations(chatMessages, ({ one }) => ({
  user: one(users, {
    fields: [chatMessages.userId],
    references: [users.id],
  }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertExternalCredentialsSchema = createInsertSchema(externalCredentials).omit({
  id: true,
  createdAt: true,
});

export const insertBookingRequestSchema = createInsertSchema(bookingRequests).omit({
  id: true,
  bookedAt: true,
  createdAt: true,
});

export const insertChatMessageSchema = createInsertSchema(chatMessages).omit({
  id: true,
  createdAt: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type ExternalCredentials = typeof externalCredentials.$inferSelect;
export type InsertExternalCredentials = z.infer<typeof insertExternalCredentialsSchema>;
export type BookingRequest = typeof bookingRequests.$inferSelect;
export type InsertBookingRequest = z.infer<typeof insertBookingRequestSchema>;
export type ChatMessage = typeof chatMessages.$inferSelect;
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
