import { db } from "./db";
import {
  users, technicalKnowledge, chatSessions, messages, activeDevices,
  type User, type InsertUser, type TechnicalKnowledge, type InsertTechnicalKnowledge,
  type ChatSession, type Message, type InsertMessage
} from "@shared/schema";
import { eq, and, desc, count } from "drizzle-orm";

export interface IStorage {
  // User & Auth
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserPlan(userId: number, plan: string, status: string): Promise<User>;
  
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
  addMessage(message: InsertMessage): Promise<Message>;
  getMessages(sessionId: number): Promise<Message[]>;
  getMessageCount(userId: number, since: Date): Promise<number>;
  
  // Admin
  getAllUsers(): Promise<User[]>;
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

  async createUser(user: InsertUser): Promise<User> {
    const [newUser] = await db.insert(users).values(user).returning();
    return newUser;
  }

  async updateUserPlan(userId: number, plan: string, status: string): Promise<User> {
    const [updated] = await db.update(users)
      .set({ plan, subscriptionStatus: status })
      .where(eq(users.id, userId))
      .returning();
    return updated;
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
}

export const storage = new DatabaseStorage();
