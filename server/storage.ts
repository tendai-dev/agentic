import { 
  users, 
  externalCredentials,
  bookingRequests,
  chatMessages,
  type User, 
  type InsertUser,
  type ExternalCredentials,
  type InsertExternalCredentials,
  type BookingRequest,
  type InsertBookingRequest,
  type ChatMessage,
  type InsertChatMessage
} from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // External Credentials
  getExternalCredentials(userId: string): Promise<ExternalCredentials[]>;
  getExternalCredentialsByUsername(username: string): Promise<ExternalCredentials | undefined>;
  createExternalCredentials(credentials: InsertExternalCredentials): Promise<ExternalCredentials>;
  updateExternalCredentials(id: string, credentials: Partial<InsertExternalCredentials>): Promise<ExternalCredentials>;

  // Booking Requests
  getBookingRequests(userId: string): Promise<BookingRequest[]>;
  createBookingRequest(request: InsertBookingRequest): Promise<BookingRequest>;
  updateBookingRequest(id: string, request: Partial<InsertBookingRequest>): Promise<BookingRequest>;
  deleteBookingRequest(id: string): Promise<void>;

  // Chat Messages
  getChatMessages(userId: string): Promise<ChatMessage[]>;
  createChatMessage(message: InsertChatMessage): Promise<ChatMessage>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async getExternalCredentials(userId: string): Promise<ExternalCredentials[]> {
    return await db.select().from(externalCredentials).where(eq(externalCredentials.userId, userId));
  }

  async createExternalCredentials(credentials: InsertExternalCredentials): Promise<ExternalCredentials> {
    const [credential] = await db
      .insert(externalCredentials)
      .values(credentials)
      .returning();
    return credential;
  }

  async getExternalCredentialsByUsername(username: string): Promise<ExternalCredentials | undefined> {
    const [credential] = await db.select().from(externalCredentials).where(eq(externalCredentials.username, username));
    return credential || undefined;
  }

  async updateExternalCredentials(id: string, credentials: Partial<InsertExternalCredentials>): Promise<ExternalCredentials> {
    const [credential] = await db
      .update(externalCredentials)
      .set(credentials)
      .where(eq(externalCredentials.id, id))
      .returning();
    return credential;
  }

  async getBookingRequests(userId: string): Promise<BookingRequest[]> {
    return await db
      .select()
      .from(bookingRequests)
      .where(eq(bookingRequests.userId, userId))
      .orderBy(desc(bookingRequests.createdAt));
  }

  async createBookingRequest(request: InsertBookingRequest): Promise<BookingRequest> {
    const [bookingRequest] = await db
      .insert(bookingRequests)
      .values(request)
      .returning();
    return bookingRequest;
  }

  async updateBookingRequest(id: string, request: Partial<InsertBookingRequest>): Promise<BookingRequest> {
    const [bookingRequest] = await db
      .update(bookingRequests)
      .set(request)
      .where(eq(bookingRequests.id, id))
      .returning();
    return bookingRequest;
  }

  async deleteBookingRequest(id: string): Promise<void> {
    await db.delete(bookingRequests).where(eq(bookingRequests.id, id));
  }

  async getChatMessages(userId: string): Promise<ChatMessage[]> {
    return await db
      .select()
      .from(chatMessages)
      .where(eq(chatMessages.userId, userId))
      .orderBy(desc(chatMessages.createdAt));
  }

  async createChatMessage(message: InsertChatMessage): Promise<ChatMessage> {
    const [chatMessage] = await db
      .insert(chatMessages)
      .values(message)
      .returning();
    return chatMessage;
  }
}

export const storage = new DatabaseStorage();
