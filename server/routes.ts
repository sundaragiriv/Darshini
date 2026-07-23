import type { Express } from "express";
import { createServer, type Server } from "node:http";
import { z } from "zod";
import { storage } from "./storage";

const credentialsSchema = z.object({
  username: z.string().min(3).max(50).trim(),
  password: z.string().min(8).max(128),
});

function toPublicUser(user: { id: string; username: string }) {
  return {
    id: user.id,
    username: user.username,
  };
}

export async function registerRoutes(app: Express): Promise<Server> {
  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "telugu-dharsini-api" });
  });

  app.post("/api/auth/register", async (req, res) => {
    const parsed = credentialsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: "Invalid request payload",
        issues: parsed.error.issues.map((issue) => issue.message),
      });
    }

    const { username, password } = parsed.data;
    const existing = await storage.getUserByUsername(username);
    if (existing) {
      return res.status(409).json({ message: "Username already exists" });
    }

    const created = await storage.createUser({ username, password });
    return res.status(201).json({ user: toPublicUser(created) });
  });

  app.post("/api/auth/login", async (req, res) => {
    const parsed = credentialsSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        message: "Invalid request payload",
        issues: parsed.error.issues.map((issue) => issue.message),
      });
    }

    const { username, password } = parsed.data;
    const user = await storage.verifyUserCredentials(username, password);
    if (!user) {
      return res.status(401).json({ message: "Invalid username or password" });
    }

    return res.status(200).json({ user: toPublicUser(user) });
  });

  const httpServer = createServer(app);

  return httpServer;
}
