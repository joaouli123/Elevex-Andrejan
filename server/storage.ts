import { db } from "./db";
import {
  users, technicalKnowledge, chatSessions, messages, activeDevices, pdfDocuments, suggestions,
  type User, type InsertUser, type FullInsertUser, type TechnicalKnowledge, type InsertTechnicalKnowledge,
  type ChatSession, type Message, type InsertMessage, type PdfDocument, type Suggestion, type InsertSuggestion
} from "@shared/schema";
import { eq, and, desc, count, or, ilike, sql } from "drizzle-orm";

export interface IStorage {
  // User & Auth
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByVerificationToken(token: string): Promise<User | undefined>;
  getUserByPasswordResetToken(token: string): Promise<User | undefined>;
  createUser(user: InsertUser | FullInsertUser): Promise<User>;
  updateUserPlan(userId: number, plan: string, status: string): Promise<User>;
  setEmailVerificationToken(userId: number, token: string, expires: Date): Promise<void>;
  verifyUserEmail(userId: number): Promise<void>;
  setPasswordResetToken(userId: number, token: string, expires: Date): Promise<void>;
  updateUserPassword(userId: number, password: string): Promise<void>;
  clearPasswordResetToken(userId: number): Promise<void>;
  
  // Device Management
  getActiveDevices(userId: number): Promise<string[]>;
  registerDevice(userId: number, deviceId: string): Promise<void>;
  
  // Knowledge Base
  getKnowledgeBase(): Promise<TechnicalKnowledge[]>;
  createKnowledge(item: InsertTechnicalKnowledge): Promise<TechnicalKnowledge>;
  updateKnowledge(id: number, item: Partial<InsertTechnicalKnowledge>): Promise<TechnicalKnowledge>;
  deleteKnowledge(id: number): Promise<void>;
  searchKnowledge(query: string): Promise<TechnicalKnowledge[]>;

  // Chat
  createChatSession(userId: number, title?: string): Promise<ChatSession>;
  getChatSessions(userId: number): Promise<ChatSession[]>;
  getChatSession(id: number): Promise<ChatSession | undefined>;
  getChatSessionForUser(sessionId: number, userId: number): Promise<ChatSession | undefined>;
  addMessage(message: InsertMessage): Promise<Message>;
  getMessages(sessionId: number): Promise<Message[]>;
  getMessageCount(userId: number, since: Date): Promise<number>;
  
  // Admin
  getAllUsers(): Promise<User[]>;
  
  // PDF Documents
  getPdfDocuments(): Promise<PdfDocument[]>;
  getPdfDocument(id: number): Promise<PdfDocument | undefined>;
  createPdfDocument(doc: { fileName: string; originalName: string; filePath: string; textContent?: string; fileSize?: number; uploadedBy: number }): Promise<PdfDocument>;
  updatePdfTextContent(id: number, textContent: string): Promise<void>;
  deletePdfDocument(id: number): Promise<void>;
  searchPdfContent(query: string): Promise<PdfDocument[]>;
  
  // Suggestions
  getSuggestions(): Promise<Suggestion[]>;
  createSuggestion(suggestion: InsertSuggestion): Promise<Suggestion>;
  updateSuggestionStatus(id: number, status: string): Promise<Suggestion>;
}

export class DatabaseStorage implements IStorage {
  // User & Auth
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(user: InsertUser | FullInsertUser): Promise<User> {
    const [newUser] = await db.insert(users).values(user as any).returning();
    return newUser;
  }

  async updateUserPlan(userId: number, plan: string, status: string): Promise<User> {
    const [updated] = await db.update(users)
      .set({ plan, subscriptionStatus: status })
      .where(eq(users.id, userId))
      .returning();
    return updated;
  }

  async getUserByVerificationToken(token: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.emailVerificationToken, token));
    return user;
  }

  async getUserByPasswordResetToken(token: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.passwordResetToken, token));
    return user;
  }

  async setEmailVerificationToken(userId: number, token: string, expires: Date): Promise<void> {
    await db.update(users)
      .set({ emailVerificationToken: token, emailVerificationExpires: expires })
      .where(eq(users.id, userId));
  }

  async verifyUserEmail(userId: number): Promise<void> {
    await db.update(users)
      .set({ emailVerified: true, emailVerificationToken: null, emailVerificationExpires: null })
      .where(eq(users.id, userId));
  }

  async setPasswordResetToken(userId: number, token: string, expires: Date): Promise<void> {
    await db.update(users)
      .set({ passwordResetToken: token, passwordResetExpires: expires })
      .where(eq(users.id, userId));
  }

  async updateUserPassword(userId: number, password: string): Promise<void> {
    await db.update(users)
      .set({ password })
      .where(eq(users.id, userId));
  }

  async clearPasswordResetToken(userId: number): Promise<void> {
    await db.update(users)
      .set({ passwordResetToken: null, passwordResetExpires: null })
      .where(eq(users.id, userId));
  }

  // Device Management
  async getActiveDevices(userId: number): Promise<string[]> {
    const devices = await db.select().from(activeDevices).where(eq(activeDevices.userId, userId));
    return devices.map(d => d.deviceId);
  }

  async registerDevice(userId: number, deviceId: string): Promise<void> {
    // Check if device already exists for user
    const [existing] = await db.select()
      .from(activeDevices)
      .where(and(eq(activeDevices.userId, userId), eq(activeDevices.deviceId, deviceId)));
    
    if (existing) {
      await db.update(activeDevices)
        .set({ lastActive: new Date() })
        .where(eq(activeDevices.id, existing.id));
    } else {
      await db.insert(activeDevices).values({ userId, deviceId });
    }
  }

  // Knowledge Base
  async getKnowledgeBase(): Promise<TechnicalKnowledge[]> {
    return await db.select().from(technicalKnowledge).orderBy(desc(technicalKnowledge.createdAt));
  }

  async createKnowledge(item: InsertTechnicalKnowledge): Promise<TechnicalKnowledge> {
    const [newItem] = await db.insert(technicalKnowledge).values(item).returning();
    return newItem;
  }

  async updateKnowledge(id: number, item: Partial<InsertTechnicalKnowledge>): Promise<TechnicalKnowledge> {
    const [updated] = await db.update(technicalKnowledge)
      .set(item)
      .where(eq(technicalKnowledge.id, id))
      .returning();
    return updated;
  }

  async deleteKnowledge(id: number): Promise<void> {
    await db.delete(technicalKnowledge).where(eq(technicalKnowledge.id, id));
  }

  async searchKnowledge(query: string): Promise<TechnicalKnowledge[]> {
    // Basic implementation - in production use Full Text Search or Vectors
    // This is a simple filtered search
    const lowerQuery = query.toLowerCase();
    const all = await this.getKnowledgeBase();
    return all.filter(k => 
      k.problem.toLowerCase().includes(lowerQuery) || 
      k.brand.toLowerCase().includes(lowerQuery) ||
      k.model.toLowerCase().includes(lowerQuery) ||
      (k.keywords && k.keywords.toLowerCase().includes(lowerQuery))
    );
  }

  // Chat
  async createChatSession(userId: number, title: string = "Nova Conversa"): Promise<ChatSession> {
    const [session] = await db.insert(chatSessions).values({ userId, title }).returning();
    return session;
  }

  async getChatSessions(userId: number): Promise<ChatSession[]> {
    return await db.select().from(chatSessions)
      .where(eq(chatSessions.userId, userId))
      .orderBy(desc(chatSessions.createdAt));
  }

  async getChatSession(id: number): Promise<ChatSession | undefined> {
    const [session] = await db.select().from(chatSessions).where(eq(chatSessions.id, id));
    return session;
  }

  async getChatSessionForUser(sessionId: number, userId: number): Promise<ChatSession | undefined> {
    const [session] = await db.select().from(chatSessions)
      .where(and(eq(chatSessions.id, sessionId), eq(chatSessions.userId, userId)));
    return session;
  }

  async addMessage(message: InsertMessage): Promise<Message> {
    const [msg] = await db.insert(messages).values(message).returning();
    return msg;
  }

  async getMessages(sessionId: number): Promise<Message[]> {
    return await db.select().from(messages)
      .where(eq(messages.sessionId, sessionId))
      .orderBy(messages.createdAt);
  }

  async getMessageCount(userId: number, since: Date): Promise<number> {
    // Join messages -> chatSessions -> users
    // Count messages from user role in the time period
    // Ideally this query should be optimized
    // For now, let's just count user messages in sessions belonging to the user
    const userSessions = await this.getChatSessions(userId);
    const sessionIds = userSessions.map(s => s.id);
    
    if (sessionIds.length === 0) return 0;

    // Use a raw count or simplified logic
    let count = 0;
    for (const sid of sessionIds) {
      const msgs = await db.select().from(messages).where(
        and(
          eq(messages.sessionId, sid),
          eq(messages.role, 'user')
          // Add date filter if needed, though Drizzle query builder is better for this
        )
      );
      // Client-side date filter for now to avoid complex SQL in this snippet
      count += msgs.filter(m => m.createdAt && m.createdAt > since).length;
    }
    return count;
  }

  // Admin
  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.createdAt));
  }

  // PDF Documents
  async getPdfDocuments(): Promise<PdfDocument[]> {
    return await db.select().from(pdfDocuments).orderBy(desc(pdfDocuments.createdAt));
  }

  async getPdfDocument(id: number): Promise<PdfDocument | undefined> {
    const [doc] = await db.select().from(pdfDocuments).where(eq(pdfDocuments.id, id));
    return doc;
  }

  async createPdfDocument(doc: { fileName: string; originalName: string; filePath: string; textContent?: string; fileSize?: number; uploadedBy: number }): Promise<PdfDocument> {
    const [newDoc] = await db.insert(pdfDocuments).values(doc).returning();
    return newDoc;
  }

  async deletePdfDocument(id: number): Promise<void> {
    await db.delete(pdfDocuments).where(eq(pdfDocuments.id, id));
  }

  async updatePdfTextContent(id: number, textContent: string): Promise<void> {
    await db.update(pdfDocuments)
      .set({ textContent })
      .where(eq(pdfDocuments.id, id));
  }

  async searchPdfContent(query: string): Promise<PdfDocument[]> {
    // Portuguese stop words to filter out
    const stopWords = new Set([
      'de', 'da', 'do', 'das', 'dos', 'em', 'no', 'na', 'nos', 'nas', 
      'um', 'uma', 'uns', 'umas', 'o', 'a', 'os', 'as', 'e', 'ou', 
      'que', 'qual', 'quais', 'como', 'para', 'por', 'com', 'sem',
      'quando', 'onde', 'porque', 'se', 'mas', 'mais', 'menos',
      'muito', 'pouco', 'todo', 'toda', 'todos', 'todas', 'este',
      'esta', 'estes', 'estas', 'esse', 'essa', 'esses', 'essas',
      'aquele', 'aquela', 'aqueles', 'aquelas', 'isso', 'isto',
      'ser', 'estar', 'ter', 'haver', 'fazer', 'poder', 'dever',
      'querer', 'saber', 'ver', 'dar', 'ir', 'vir', 'sobre', 'ele',
      'ela', 'eles', 'elas', 'meu', 'minha', 'seu', 'sua', 'nosso'
    ]);
    
    // Filter meaningful words (length >= 2 and not stop words)
    const words = query.toLowerCase()
      .split(/\s+/)
      .filter(w => w.length >= 2 && !stopWords.has(w));
    
    if (words.length === 0) {
      // If all words were filtered, return all PDFs for context
      return await db.select().from(pdfDocuments).limit(5);
    }
    
    // Build OR conditions for all words
    const orConditions = words.map(word => 
      sql`LOWER(${pdfDocuments.textContent}) LIKE ${'%' + word + '%'}`
    );
    
    // Combine with OR logic - match any word
    const results = await db.select().from(pdfDocuments)
      .where(sql`(${sql.join(orConditions, sql` OR `)})`)
      .limit(10);
    
    // Sort by relevance (count how many words match each document)
    const scoredResults = results.map(doc => {
      const content = (doc.textContent || '').toLowerCase();
      const matchCount = words.filter(w => content.includes(w)).length;
      return { doc, score: matchCount };
    });
    
    scoredResults.sort((a, b) => b.score - a.score);
    return scoredResults.map(r => r.doc);
  }

  // Suggestions
  async getSuggestions(): Promise<Suggestion[]> {
    return await db.select().from(suggestions).orderBy(desc(suggestions.createdAt));
  }

  async createSuggestion(suggestion: InsertSuggestion): Promise<Suggestion> {
    const [newSuggestion] = await db.insert(suggestions).values(suggestion).returning();
    return newSuggestion;
  }

  async updateSuggestionStatus(id: number, status: string): Promise<Suggestion> {
    const [updated] = await db.update(suggestions)
      .set({ status })
      .where(eq(suggestions.id, id))
      .returning();
    return updated;
  }
}

export const storage = new DatabaseStorage();
