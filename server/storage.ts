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
    if (!db) return undefined;
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    if (!db) return undefined;
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(user: InsertUser | FullInsertUser): Promise<User> {
    if (!db) throw new Error("Database not connected");
    const [newUser] = await db.insert(users).values(user as any).returning();
    return newUser;
  }

  async updateUserPlan(userId: number, plan: string, status: string): Promise<User> {
    if (!db) throw new Error("Database not connected");
    const [updated] = await db.update(users)
      .set({ plan, subscriptionStatus: status })
      .where(eq(users.id, userId))
      .returning();
    return updated;
  }

  async getUserByVerificationToken(token: string): Promise<User | undefined> {
    if (!db) return undefined;
    const [user] = await db.select().from(users).where(eq(users.emailVerificationToken, token));
    return user;
  }

  async getUserByPasswordResetToken(token: string): Promise<User | undefined> {
    if (!db) return undefined;
    const [user] = await db.select().from(users).where(eq(users.passwordResetToken, token));
    return user;
  }

  async setEmailVerificationToken(userId: number, token: string, expires: Date): Promise<void> {
    if (!db) return;
    await db.update(users)
      .set({ emailVerificationToken: token, emailVerificationExpires: expires })
      .where(eq(users.id, userId));
  }

  async verifyUserEmail(userId: number): Promise<void> {
    if (!db) return;
    await db.update(users)
      .set({ emailVerified: true, emailVerificationToken: null, emailVerificationExpires: null })
      .where(eq(users.id, userId));
  }

  async setPasswordResetToken(userId: number, token: string, expires: Date): Promise<void> {
    if (!db) return;
    await db.update(users)
      .set({ passwordResetToken: token, passwordResetExpires: expires })
      .where(eq(users.id, userId));
  }

  async updateUserPassword(userId: number, password: string): Promise<void> {
    if (!db) return;
    await db.update(users)
      .set({ password })
      .where(eq(users.id, userId));
  }

  async clearPasswordResetToken(userId: number): Promise<void> {
    if (!db) return;
    await db.update(users)
      .set({ passwordResetToken: null, passwordResetExpires: null })
      .where(eq(users.id, userId));
  }

  // Device Management
  async getActiveDevices(userId: number): Promise<string[]> {
    if (!db) return [];
    const devices = await db.select().from(activeDevices).where(eq(activeDevices.userId, userId));
    return devices.map(d => d.deviceId);
  }

  async registerDevice(userId: number, deviceId: string): Promise<void> {
    if (!db) return;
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
    if (!db) return [];
    return await db.select().from(technicalKnowledge).orderBy(desc(technicalKnowledge.createdAt));
  }

  async createKnowledge(item: InsertTechnicalKnowledge): Promise<TechnicalKnowledge> {
    if (!db) throw new Error("Database not connected");
    const [newItem] = await db.insert(technicalKnowledge).values(item).returning();
    return newItem;
  }

  async updateKnowledge(id: number, item: Partial<InsertTechnicalKnowledge>): Promise<TechnicalKnowledge> {
    if (!db) throw new Error("Database not connected");
    const [updated] = await db.update(technicalKnowledge)
      .set(item)
      .where(eq(technicalKnowledge.id, id))
      .returning();
    return updated;
  }

  async deleteKnowledge(id: number): Promise<void> {
    if (!db) return;
    await db.delete(technicalKnowledge).where(eq(technicalKnowledge.id, id));
  }

  async searchKnowledge(query: string): Promise<TechnicalKnowledge[]> {
    if (!db) return [];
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
    if (!db) throw new Error("Database not connected");
    const [session] = await db.insert(chatSessions).values({ userId, title }).returning();
    return session;
  }

  async getChatSessions(userId: number): Promise<ChatSession[]> {
    if (!db) return [];
    return await db.select().from(chatSessions)
      .where(eq(chatSessions.userId, userId))
      .orderBy(desc(chatSessions.createdAt));
  }

  async getChatSession(id: number): Promise<ChatSession | undefined> {
    if (!db) return undefined;
    const [session] = await db.select().from(chatSessions).where(eq(chatSessions.id, id));
    return session;
  }

  async getChatSessionForUser(sessionId: number, userId: number): Promise<ChatSession | undefined> {
    if (!db) return undefined;
    const [session] = await db.select().from(chatSessions)
      .where(and(eq(chatSessions.id, sessionId), eq(chatSessions.userId, userId)));
    return session;
  }

  async addMessage(message: InsertMessage): Promise<Message> {
    if (!db) throw new Error("Database not connected");
    const [msg] = await db.insert(messages).values(message).returning();
    return msg;
  }

  async getMessages(sessionId: number): Promise<Message[]> {
    if (!db) return [];
    return await db.select().from(messages)
      .where(eq(messages.sessionId, sessionId))
      .orderBy(messages.createdAt);
  }

  async getMessageCount(userId: number, since: Date): Promise<number> {
    if (!db) return 0;
    const userSessions = await this.getChatSessions(userId);
    const sessionIds = userSessions.map(s => s.id);
    
    if (sessionIds.length === 0) return 0;

    let count = 0;
    for (const sid of sessionIds) {
      const msgs = await db.select().from(messages).where(
        and(
          eq(messages.sessionId, sid),
          eq(messages.role, 'user')
        )
      );
      count += msgs.filter(m => m.createdAt && m.createdAt > since).length;
    }
    return count;
  }

  // Admin
  async getAllUsers(): Promise<User[]> {
    if (!db) return [];
    return await db.select().from(users).orderBy(desc(users.createdAt));
  }

  // PDF Documents
  async getPdfDocuments(): Promise<PdfDocument[]> {
    if (!db) return [];
    return await db.select().from(pdfDocuments).orderBy(desc(pdfDocuments.createdAt));
  }

  async getPdfDocument(id: number): Promise<PdfDocument | undefined> {
    if (!db) return undefined;
    const [doc] = await db.select().from(pdfDocuments).where(eq(pdfDocuments.id, id));
    return doc;
  }

  async createPdfDocument(doc: { fileName: string; originalName: string; filePath: string; textContent?: string; fileSize?: number; uploadedBy: number }): Promise<PdfDocument> {
    if (!db) throw new Error("Database not connected");
    const [newDoc] = await db.insert(pdfDocuments).values(doc).returning();
    return newDoc;
  }

  async deletePdfDocument(id: number): Promise<void> {
    if (!db) return;
    await db.delete(pdfDocuments).where(eq(pdfDocuments.id, id));
  }

  async updatePdfTextContent(id: number, textContent: string): Promise<void> {
    if (!db) return;
    await db.update(pdfDocuments)
      .set({ textContent })
      .where(eq(pdfDocuments.id, id));
  }

  async searchPdfContent(query: string): Promise<PdfDocument[]> {
    if (!db) return [];
    const stopWords = new Set(['de', 'da', 'do', 'das', 'dos', 'em', 'no', 'na', 'nos', 'nas', 'um', 'uma', 'uns', 'umas', 'o', 'a', 'os', 'as', 'e', 'ou', 'que', 'qual', 'quais', 'como', 'para', 'por', 'com', 'sem', 'quando', 'onde', 'porque', 'se', 'mas', 'mais', 'menos', 'muito', 'pouco', 'todo', 'toda', 'todos', 'todas', 'este', 'esta', 'estes', 'estas', 'esse', 'essa', 'esses', 'essas', 'aquele', 'aquela', 'aqueles', 'aquelas', 'isso', 'isto', 'ser', 'estar', 'ter', 'haver', 'fazer', 'poder', 'dever', 'querer', 'saber', 'ver', 'dar', 'ir', 'vir', 'sobre', 'ele', 'ela', 'eles', 'elas', 'meu', 'minha', 'seu', 'sua', 'nosso']);
    const words = query.toLowerCase().split(/\s+/).filter(w => w.length >= 2 && !stopWords.has(w));
    if (words.length === 0) return await db.select().from(pdfDocuments).limit(5);
    const orConditions = words.map(word => sql`LOWER(${pdfDocuments.textContent}) LIKE ${'%' + word + '%'}`);
    const results = await db.select().from(pdfDocuments).where(sql`(${sql.join(orConditions, sql` OR `)})`).limit(10);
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
    if (!db) return [];
    return await db.select().from(suggestions).orderBy(desc(suggestions.createdAt));
  }

  async createSuggestion(suggestion: InsertSuggestion): Promise<Suggestion> {
    if (!db) throw new Error("Database not connected");
    const [newSuggestion] = await db.insert(suggestions).values(suggestion).returning();
    return newSuggestion;
  }

  async updateSuggestionStatus(id: number, status: string): Promise<Suggestion> {
    if (!db) throw new Error("Database not connected");
    const [updated] = await db.update(suggestions).set({ status }).where(eq(suggestions.id, id)).returning();
    return updated;
  }
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private technicalKnowledge: Map<number, TechnicalKnowledge>;
  private chatSessions: Map<number, ChatSession>;
  private messages: Map<number, Message>;
  private activeDevices: Map<number, { id: number; userId: number; deviceId: string; lastActive: Date }>;
  private pdfDocuments: Map<number, PdfDocument>;
  private suggestions: Map<number, Suggestion>;
  private currentId: { [key: string]: number };

  constructor() {
    this.users = new Map();
    this.technicalKnowledge = new Map();
    this.chatSessions = new Map();
    this.messages = new Map();
    this.activeDevices = new Map();
    this.pdfDocuments = new Map();
    this.suggestions = new Map();
    this.currentId = {
      users: 1,
      knowledge: 1,
      sessions: 1,
      messages: 1,
      devices: 1,
      pdfs: 1,
      suggestions: 1
    };
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(u => u.email === email);
  }

  async createUser(user: InsertUser | FullInsertUser): Promise<User> {
    const id = this.currentId.users++;
    const newUser: User = { 
      ...user, 
      id, 
      role: (user as any).role || 'user',
      plan: (user as any).plan || 'free',
      subscriptionStatus: (user as any).subscriptionStatus || 'active',
      emailVerified: (user as any).emailVerified || false,
      emailVerificationToken: (user as any).emailVerificationToken || null,
      emailVerificationExpires: (user as any).emailVerificationExpires || null,
      passwordResetToken: (user as any).passwordResetToken || null,
      passwordResetExpires: (user as any).passwordResetExpires || null,
      createdAt: new Date() 
    } as User;
    this.users.set(id, newUser);
    return newUser;
  }

  async updateUserPlan(userId: number, plan: string, status: string): Promise<User> {
    const user = this.users.get(userId);
    if (!user) throw new Error("User not found");
    const updated = { ...user, plan, subscriptionStatus: status };
    this.users.set(userId, updated);
    return updated;
  }

  async getUserByVerificationToken(token: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(u => u.emailVerificationToken === token);
  }

  async getUserByPasswordResetToken(token: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(u => u.passwordResetToken === token);
  }

  async setEmailVerificationToken(userId: number, token: string, expires: Date): Promise<void> {
    const user = this.users.get(userId);
    if (user) this.users.set(userId, { ...user, emailVerificationToken: token, emailVerificationExpires: expires });
  }

  async verifyUserEmail(userId: number): Promise<void> {
    const user = this.users.get(userId);
    if (user) this.users.set(userId, { ...user, emailVerified: true, emailVerificationToken: null, emailVerificationExpires: null });
  }

  async setPasswordResetToken(userId: number, token: string, expires: Date): Promise<void> {
    const user = this.users.get(userId);
    if (user) this.users.set(userId, { ...user, passwordResetToken: token, passwordResetExpires: expires });
  }

  async updateUserPassword(userId: number, password: string): Promise<void> {
    const user = this.users.get(userId);
    if (user) this.users.set(userId, { ...user, password });
  }

  async clearPasswordResetToken(userId: number): Promise<void> {
    const user = this.users.get(userId);
    if (user) this.users.set(userId, { ...user, passwordResetToken: null, passwordResetExpires: null });
  }

  async getActiveDevices(userId: number): Promise<string[]> {
    return Array.from(this.activeDevices.values())
      .filter(d => d.userId === userId)
      .map(d => d.deviceId);
  }

  async registerDevice(userId: number, deviceId: string): Promise<void> {
    const existing = Array.from(this.activeDevices.values()).find(d => d.userId === userId && d.deviceId === deviceId);
    if (existing) {
      existing.lastActive = new Date();
    } else {
      const id = this.currentId.devices++;
      this.activeDevices.set(id, { id, userId, deviceId, lastActive: new Date() });
    }
  }

  async getKnowledgeBase(): Promise<TechnicalKnowledge[]> {
    return Array.from(this.technicalKnowledge.values()).sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async createKnowledge(item: InsertTechnicalKnowledge): Promise<TechnicalKnowledge> {
    const id = this.currentId.knowledge++;
    const newItem: TechnicalKnowledge = { ...item, id, createdAt: new Date() };
    this.technicalKnowledge.set(id, newItem);
    return newItem;
  }

  async updateKnowledge(id: number, item: Partial<InsertTechnicalKnowledge>): Promise<TechnicalKnowledge> {
    const existing = this.technicalKnowledge.get(id);
    if (!existing) throw new Error("Knowledge item not found");
    const updated = { ...existing, ...item };
    this.technicalKnowledge.set(id, updated);
    return updated;
  }

  async deleteKnowledge(id: number): Promise<void> {
    this.technicalKnowledge.delete(id);
  }

  async searchKnowledge(query: string): Promise<TechnicalKnowledge[]> {
    const lowerQuery = query.toLowerCase();
    return Array.from(this.technicalKnowledge.values()).filter(k => 
      k.problem.toLowerCase().includes(lowerQuery) || 
      k.brand.toLowerCase().includes(lowerQuery) ||
      k.model.toLowerCase().includes(lowerQuery) ||
      (k.keywords && k.keywords.toLowerCase().includes(lowerQuery))
    );
  }

  async createChatSession(userId: number, title: string = "Nova Conversa"): Promise<ChatSession> {
    const id = this.currentId.sessions++;
    const session: ChatSession = { id, userId, title, createdAt: new Date() };
    this.chatSessions.set(id, session);
    return session;
  }

  async getChatSessions(userId: number): Promise<ChatSession[]> {
    return Array.from(this.chatSessions.values())
      .filter(s => s.userId === userId)
      .sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async getChatSession(id: number): Promise<ChatSession | undefined> {
    return this.chatSessions.get(id);
  }

  async getChatSessionForUser(sessionId: number, userId: number): Promise<ChatSession | undefined> {
    const session = this.chatSessions.get(sessionId);
    return session?.userId === userId ? session : undefined;
  }

  async addMessage(message: InsertMessage): Promise<Message> {
    const id = this.currentId.messages++;
    const msg: Message = { ...message, id, createdAt: new Date() };
    this.messages.set(id, msg);
    return msg;
  }

  async getMessages(sessionId: number): Promise<Message[]> {
    return Array.from(this.messages.values())
      .filter(m => m.sessionId === sessionId)
      .sort((a, b) => (a.createdAt?.getTime() || 0) - (b.createdAt?.getTime() || 0));
  }

  async getMessageCount(userId: number, since: Date): Promise<number> {
    const userSessions = await this.getChatSessions(userId);
    const sessionIds = new Set(userSessions.map(s => s.id));
    return Array.from(this.messages.values()).filter(m => 
      sessionIds.has(m.sessionId) && m.role === 'user' && m.createdAt && m.createdAt > since
    ).length;
  }

  async getAllUsers(): Promise<User[]> {
    return Array.from(this.users.values()).sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async getPdfDocuments(): Promise<PdfDocument[]> {
    return Array.from(this.pdfDocuments.values()).sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async getPdfDocument(id: number): Promise<PdfDocument | undefined> {
    return this.pdfDocuments.get(id);
  }

  async createPdfDocument(doc: { fileName: string; originalName: string; filePath: string; textContent?: string; fileSize?: number; uploadedBy: number }): Promise<PdfDocument> {
    const id = this.currentId.pdfs++;
    const newDoc: PdfDocument = { ...doc, id, textContent: doc.textContent || null, fileSize: doc.fileSize || null, createdAt: new Date() };
    this.pdfDocuments.set(id, newDoc);
    return newDoc;
  }

  async updatePdfTextContent(id: number, textContent: string): Promise<void> {
    const doc = this.pdfDocuments.get(id);
    if (doc) this.pdfDocuments.set(id, { ...doc, textContent });
  }

  async deletePdfDocument(id: number): Promise<void> {
    this.pdfDocuments.delete(id);
  }

  async searchPdfContent(query: string): Promise<PdfDocument[]> {
    const words = query.toLowerCase().split(/\s+/).filter(w => w.length >= 2);
    if (words.length === 0) return Array.from(this.pdfDocuments.values()).slice(0, 5);
    
    return Array.from(this.pdfDocuments.values())
      .filter(doc => words.some(word => (doc.textContent || '').toLowerCase().includes(word)))
      .sort((a, b) => {
        const scoreA = words.filter(w => (a.textContent || '').toLowerCase().includes(w)).length;
        const scoreB = words.filter(w => (b.textContent || '').toLowerCase().includes(w)).length;
        return scoreB - scoreA;
      });
  }

  async getSuggestions(): Promise<Suggestion[]> {
    return Array.from(this.suggestions.values()).sort((a, b) => (b.createdAt?.getTime() || 0) - (a.createdAt?.getTime() || 0));
  }

  async createSuggestion(suggestion: InsertSuggestion): Promise<Suggestion> {
    const id = this.currentId.suggestions++;
    const newSuggestion: Suggestion = { ...suggestion, id, status: 'pending', createdAt: new Date() };
    this.suggestions.set(id, newSuggestion);
    return newSuggestion;
  }

  async updateSuggestionStatus(id: number, status: string): Promise<Suggestion> {
    const suggestion = this.suggestions.get(id);
    if (!suggestion) throw new Error("Suggestion not found");
    const updated = { ...suggestion, status };
    this.suggestions.set(id, updated);
    return updated;
  }
}

export const storage = process.env.DATABASE_URL ? new DatabaseStorage() : new MemStorage();
