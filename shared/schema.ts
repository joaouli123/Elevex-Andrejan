import { pgTable, text, serial, integer, boolean, timestamp, jsonb } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === TABLE DEFINITIONS ===

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  fullName: text("full_name").notNull(),
  phone: text("phone").notNull(),
  role: text("role").default("user").notNull(), // 'user' | 'admin'
  plan: text("plan").default("free").notNull(), // 'free' | 'starter' | 'pro' | 'enterprise'
  subscriptionStatus: text("subscription_status").default("active"),
  emailVerified: boolean("email_verified").default(false),
  emailVerificationToken: text("email_verification_token"),
  emailVerificationExpires: timestamp("email_verification_expires"),
  passwordResetToken: text("password_reset_token"),
  passwordResetExpires: timestamp("password_reset_expires"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const activeDevices = pgTable("active_devices", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  deviceId: text("device_id").notNull(), // Unique identifier for the device/session
  lastActive: timestamp("last_active").defaultNow(),
});

export const technicalKnowledge = pgTable("technical_knowledge", {
  id: serial("id").primaryKey(),
  category: text("category").notNull(), // e.g., 'Hydraulic', 'Traction'
  brand: text("brand").notNull(),
  model: text("model").notNull(),
  problem: text("problem").notNull(),
  solution: text("solution").notNull(),
  keywords: text("keywords"), // For simple search
  createdAt: timestamp("created_at").defaultNow(),
});

export const chatSessions = pgTable("chat_sessions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  title: text("title"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const pdfDocuments = pgTable("pdf_documents", {
  id: serial("id").primaryKey(),
  fileName: text("file_name").notNull(),
  originalName: text("original_name").notNull(),
  filePath: text("file_path").notNull(),
  textContent: text("text_content"), // Extracted text from PDF
  fileSize: integer("file_size"),
  uploadedBy: integer("uploaded_by").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const suggestions = pgTable("suggestions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  status: text("status").default("pending").notNull(), // 'pending' | 'read' | 'replied'
  createdAt: timestamp("created_at").defaultNow(),
});

export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").notNull(),
  role: text("role").notNull(), // 'user' | 'assistant'
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// === RELATIONS ===

export const usersRelations = relations(users, ({ many }) => ({
  devices: many(activeDevices),
  sessions: many(chatSessions),
}));

export const activeDevicesRelations = relations(activeDevices, ({ one }) => ({
  user: one(users, {
    fields: [activeDevices.userId],
    references: [users.id],
  }),
}));

export const chatSessionsRelations = relations(chatSessions, ({ one, many }) => ({
  user: one(users, {
    fields: [chatSessions.userId],
    references: [users.id],
  }),
  messages: many(messages),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  session: one(chatSessions, {
    fields: [messages.sessionId],
    references: [chatSessions.id],
  }),
}));

// === BASE SCHEMAS ===

export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true, role: true, plan: true, subscriptionStatus: true });
export const fullInsertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertTechnicalKnowledgeSchema = createInsertSchema(technicalKnowledge).omit({ id: true, createdAt: true });
export const insertMessageSchema = createInsertSchema(messages).omit({ id: true, createdAt: true });

// === EXPLICIT API CONTRACT TYPES ===

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type FullInsertUser = z.infer<typeof fullInsertUserSchema>;
export type TechnicalKnowledge = typeof technicalKnowledge.$inferSelect;
export type InsertTechnicalKnowledge = z.infer<typeof insertTechnicalKnowledgeSchema>;
export type ChatSession = typeof chatSessions.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type PdfDocument = typeof pdfDocuments.$inferSelect;
export type Suggestion = typeof suggestions.$inferSelect;

export const insertSuggestionSchema = createInsertSchema(suggestions).omit({ id: true, createdAt: true, status: true });
export type InsertSuggestion = z.infer<typeof insertSuggestionSchema>;

// Request types
export type LoginRequest = {
  email: string;
  password: string;
  deviceId: string;
};

export type RegisterRequest = InsertUser & {
  deviceId: string;
  coupon?: string;
};

export type CreateKnowledgeRequest = InsertTechnicalKnowledge;
export type UpdateKnowledgeRequest = Partial<InsertTechnicalKnowledge>;

export type ChatRequest = {
  message: string;
  sessionId?: number;
  deviceId: string;
};

// Response types
export type AuthResponse = {
  user: User;
  token?: string; // If using JWT, though session cookies are also fine
};

export type ChatResponse = {
  message: Message;
  sessionId: number;
};
