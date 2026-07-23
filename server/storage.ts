import { type User, type InsertUser } from "@shared/schema";
import { compare, hash } from "bcryptjs";
import { randomUUID } from "crypto";

// modify the interface with any CRUD methods
// you might need

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  verifyUserCredentials(username: string, password: string): Promise<User | undefined>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private readonly passwordRounds = 12;

  constructor() {
    this.users = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const password = await hash(insertUser.password, this.passwordRounds);
    const user: User = { ...insertUser, password, id };
    this.users.set(id, user);
    return user;
  }

  async verifyUserCredentials(
    username: string,
    password: string,
  ): Promise<User | undefined> {
    const user = await this.getUserByUsername(username);
    if (!user) return undefined;

    const isValid = await compare(password, user.password);
    return isValid ? user : undefined;
  }
}

export const storage = new MemStorage();
