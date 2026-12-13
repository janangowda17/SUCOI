import bcrypt from "bcryptjs";
import cors from "cors";
import crypto from "crypto";
import dotenv from "dotenv";
import express from "express";
import type { NextFunction, Request, Response } from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import jwt from "jsonwebtoken";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { askSucoi } from "./server/gemini.ts";
import { createStore } from "./server/store.ts";
import type { MoodValue, SucoiStore } from "./server/store.ts";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === "production";

// Ephemeral in-memory fallback when JWT_SECRET is not set in preview.
const JWT_SECRET =
  process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 32
    ? process.env.JWT_SECRET
    : crypto.randomBytes(48).toString("hex");

export const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export const SECURITY_QUESTIONS = [
  "What is your mother's maiden name?",
  "What was the name of your first pet?",
  "What city were you born in?",
  "What is your favorite food?",
  "What was your childhood nickname?",
] as const;

const MOOD_VALUES: readonly MoodValue[] = ["calm", "grateful", "okay", "heavy", "anxious"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;
const MAX_PASSWORD = 72;
const MAX_ATTEMPTS = 5;
const LOCK_MS = 15 * 60 * 1000;

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */
const clean = (v: unknown, max = 200): string =>
  typeof v === "string" ? v.trim().slice(0, max) : "";
const normEmail = (v: unknown): string => clean(v, 254).toLowerCase();
const normAnswer = (v: unknown): string => clean(v, 100).toLowerCase();
const isHash = (s: unknown): boolean => typeof s === "string" && /^\$2[aby]\$/.test(s);

const sha = (s: string): Buffer => crypto.createHash("sha256").update(String(s)).digest();
const safeEqual = (a: string, b: string): boolean => crypto.timingSafeEqual(sha(a), sha(b));

async function checkSecret(plain: string, stored: string): Promise<boolean> {
  if (isHash(stored)) return bcrypt.compare(plain, stored);
  return typeof stored === "string" && safeEqual(plain, stored);
}

const DUMMY_HASH = bcrypt.hashSync("dummy-password-for-timing", 10);
const burnTime = (): Promise<boolean> => bcrypt.compare("x", DUMMY_HASH);

function decoyQuestion(email: string): string {
  const h = crypto.createHmac("sha256", JWT_SECRET).update(email).digest();
  return SECURITY_QUESTIONS[h[0] % SECURITY_QUESTIONS.length];
}

interface TokenPayload {
  sub: string;
  email: string;
  v: number;
}

interface AuthedRequest extends Request {
  user?: { id: string; email: string; name: string };
}

function signToken(user: { id: string; email: string; tokenVersion: number }): string {
  return jwt.sign({ sub: user.id, email: user.email, v: user.tokenVersion || 0 }, JWT_SECRET, {
    algorithm: "HS256",
    expiresIn: "7d",
  });
}

function parseGoal(
  raw: unknown
): { day: string; id: number; text: string; done: boolean } | null {
  let parsed: Record<string, unknown> | null = null;
  if (typeof raw === "string") {
    try {
      const val = JSON.parse(raw);
      if (val && typeof val === "object") parsed = val as Record<string, unknown>;
    } catch {
      return null;
    }
  } else if (raw && typeof raw === "object") {
    parsed = raw as Record<string, unknown>;
  }
  if (!parsed) return null;
  const day = parsed.day;
  const task = parsed.task as Record<string, unknown> | undefined;
  if (typeof day !== "string" || !(DAYS as readonly string[]).includes(day) || !task) {
    return null;
  }
  if (typeof task.id !== "number" || !Number.isSafeInteger(task.id)) return null;
  const text = clean(task.text, 200);
  if (!text) return null;
  return { day, id: task.id, text, done: task.done === true };
}

function buildApiRouter(store: SucoiStore): express.Router {
  const router = express.Router();

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    validate: { forwardedHeader: false },
    message: { error: "Too many attempts. Please wait a few minutes and try again." },
  });

  const chatLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 20,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    keyGenerator: (req) => (req as AuthedRequest).user?.email || "anonymous",
    validate: { keyGeneratorIpFallback: false, forwardedHeader: false },
    message: {
      reply: "You're sending messages quickly. Let's take a slow breath and try again in a minute.",
    },
  });

  async function requireAuth(
    req: AuthedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const header = req.headers.authorization || "";
      const token = header.startsWith("Bearer ") ? header.slice(7) : null;
      if (!token) {
        res.status(401).json({ error: "Please sign in." });
        return;
      }
      const payload = jwt.verify(token, JWT_SECRET, {
        algorithms: ["HS256"],
      }) as TokenPayload;
      const user = await store.findUserById(payload.sub);
      if (!user || (user.tokenVersion || 0) !== payload.v) {
        res.status(401).json({ error: "Session expired. Please sign in again." });
        return;
      }
      req.user = { id: user.id, email: user.email, name: user.name };
      next();
    } catch {
      res.status(401).json({ error: "Session expired. Please sign in again." });
    }
  }

  /* ---- Health ---- */
  router.get("/health", (_req, res) => {
    res.json({ ok: true, storage: store.mode });
  });

  /* ---- Auth ---- */
  router.post("/signup", authLimiter, async (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const name = clean(body.name, 60);
      const email = normEmail(body.email);
      const password = typeof body.password === "string" ? body.password : "";
      const securityQuestion = clean(body.securityQuestion, 120);
      const securityAnswer = normAnswer(body.securityAnswer);

      if (!name || !email || !securityAnswer) {
        res.status(400).json({ error: "Please fill in all fields." });
        return;
      }
      if (!EMAIL_RE.test(email)) {
        res.status(400).json({ error: "Please enter a valid email address." });
        return;
      }
      if (password.length < MIN_PASSWORD || password.length > MAX_PASSWORD) {
        res.status(400).json({
          error: `Password must be ${MIN_PASSWORD}-${MAX_PASSWORD} characters long.`,
        });
        return;
      }
      if (!(SECURITY_QUESTIONS as readonly string[]).includes(securityQuestion)) {
        res.status(400).json({ error: "Please choose a security question." });
        return;
      }
      if (securityAnswer.length < 2) {
        res.status(400).json({ error: "Security answer is too short." });
        return;
      }

      if (await store.userExists(email)) {
        res.status(409).json({ error: "An account with this email already exists." });
        return;
      }

      const user = await store.createUser({
        name,
        email,
        password: await bcrypt.hash(password, 12),
        securityQuestion,
        securityAnswer: await bcrypt.hash(securityAnswer, 12),
      });

      res.json({
        success: true,
        token: signToken(user),
        user: { name: user.name, email: user.email },
      });
    } catch (err) {
      const code = (err as { code?: number })?.code;
      if (code === 11000) {
        res.status(409).json({ error: "An account with this email already exists." });
        return;
      }
      console.error("Signup error:", err instanceof Error ? err.message : "unknown");
      res.status(500).json({ error: "Could not create your account right now." });
    }
  });

  router.post("/signin", authLimiter, async (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const email = normEmail(body.email);
      const password = typeof body.password === "string" ? body.password.slice(0, 200) : "";
      const invalid = () => res.status(401).json({ error: "Invalid email or password." });

      if (!email || !password) {
        invalid();
        return;
      }

      const user = await store.findUserByEmail(email);
      if (!user) {
        await burnTime();
        invalid();
        return;
      }

      if (user.lockUntil && user.lockUntil > new Date()) {
        res.status(429).json({
          error: "Too many failed attempts. Please try again in a few minutes.",
        });
        return;
      }

      if (!(await checkSecret(password, user.password))) {
        const nextFailed = (user.failedLogins || 0) + 1;
        if (nextFailed >= MAX_ATTEMPTS) {
          await store.updateUser(user.id, {
            failedLogins: 0,
            lockUntil: new Date(Date.now() + LOCK_MS),
          });
        } else {
          await store.updateUser(user.id, { failedLogins: nextFailed });
        }
        invalid();
        return;
      }

      const patch: Partial<{
        failedLogins: number;
        lockUntil: Date | undefined;
        password: string;
      }> = {
        failedLogins: 0,
        lockUntil: undefined,
      };
      if (!isHash(user.password)) {
        patch.password = await bcrypt.hash(password, 12);
      }
      await store.updateUser(user.id, patch);

      res.json({
        success: true,
        token: signToken(user),
        user: { name: user.name, email: user.email },
      });
    } catch (err) {
      console.error("Signin error:", err instanceof Error ? err.message : "unknown");
      res.status(500).json({ error: "Could not sign in right now." });
    }
  });

  router.get("/me", requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: { name: req.user!.name, email: req.user!.email } });
  });

  router.post("/verify-security", authLimiter, async (req, res) => {
    try {
      const email = normEmail((req.body as Record<string, unknown> | undefined)?.email);
      if (!email) {
        res.status(400).json({ error: "Please enter your email address." });
        return;
      }

      const user = await store.findUserByEmail(email);
      const question =
        user && (SECURITY_QUESTIONS as readonly string[]).includes(user.securityQuestion)
          ? user.securityQuestion
          : decoyQuestion(email);

      res.json({ success: true, securityQuestion: question });
    } catch (err) {
      console.error("Verify security error:", err instanceof Error ? err.message : "unknown");
      res.status(500).json({ error: "Failed to verify security question." });
    }
  });

  router.post("/reset-password", authLimiter, async (req, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const email = normEmail(body.email);
      const answer = normAnswer(body.securityAnswer);
      const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
      const fail = () =>
        res.status(401).json({ error: "Incorrect email or security answer." });

      if (!email || !answer) {
        fail();
        return;
      }
      if (newPassword.length < MIN_PASSWORD || newPassword.length > MAX_PASSWORD) {
        res.status(400).json({
          error: `Password must be ${MIN_PASSWORD}-${MAX_PASSWORD} characters long.`,
        });
        return;
      }

      const user = await store.findUserByEmail(email);
      if (!user) {
        await burnTime();
        fail();
        return;
      }

      if (user.resetLockUntil && user.resetLockUntil > new Date()) {
        res.status(429).json({
          error: "Too many failed attempts. Please try again in a few minutes.",
        });
        return;
      }

      if (!(await checkSecret(answer, user.securityAnswer))) {
        const nextFailed = (user.failedResets || 0) + 1;
        if (nextFailed >= MAX_ATTEMPTS) {
          await store.updateUser(user.id, {
            failedResets: 0,
            resetLockUntil: new Date(Date.now() + LOCK_MS),
          });
        } else {
          await store.updateUser(user.id, { failedResets: nextFailed });
        }
        fail();
        return;
      }

      await store.updateUser(user.id, {
        password: await bcrypt.hash(newPassword, 12),
        securityAnswer: isHash(user.securityAnswer)
          ? user.securityAnswer
          : await bcrypt.hash(answer, 12),
        tokenVersion: (user.tokenVersion || 0) + 1,
        failedResets: 0,
        resetLockUntil: undefined,
        failedLogins: 0,
        lockUntil: undefined,
      });

      res.json({ success: true, message: "Password updated. Please sign in with your new password." });
    } catch (err) {
      console.error("Reset password error:", err instanceof Error ? err.message : "unknown");
      res.status(500).json({ error: "Failed to reset password." });
    }
  });

  /* ---- Chat ---- */
  router.post("/chat", requireAuth, chatLimiter, async (req: AuthedRequest, res) => {
    const message = clean((req.body as Record<string, unknown> | undefined)?.message, 2000);
    if (!message) {
      res.status(400).json({ error: "Please type a message first." });
      return;
    }

    const username = req.user!.email;
    try {
      const recent = await store.recentChats(username, 8);
      const { reply, isCrisis } = await askSucoi(recent, message);
      const saved = await store.createChat({ username, userMessage: message, botReply: reply });
      res.json({
        _id: saved.id,
        userMessage: saved.userMessage,
        botReply: saved.botReply,
        reply: saved.botReply,
        isCrisis,
        createdAt: saved.createdAt,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "unknown error";
      console.error("Chat error:", msg);
      res.status(502).json({
        error: "Sucoi couldn't reach the companion service right now. Please try again in a moment.",
      });
    }
  });

  router.get("/get-chats", requireAuth, async (req: AuthedRequest, res) => {
    try {
      const chats = await store.listChats(req.user!.email);
      res.json(
        chats.map((c) => ({
          _id: c.id,
          userMessage: c.userMessage,
          botReply: c.botReply,
          createdAt: c.createdAt,
        }))
      );
    } catch (err) {
      console.error("Get chats error:", err instanceof Error ? err.message : "unknown");
      res.status(500).json({ error: "Failed to load conversation history." });
    }
  });

  router.post("/delete-chat", requireAuth, async (req: AuthedRequest, res) => {
    try {
      const chatId = clean((req.body as Record<string, unknown> | undefined)?.chatId, 64);
      if (!chatId) {
        res.status(400).json({ error: "Invalid chat id." });
        return;
      }
      const deleted = await store.deleteChat(req.user!.email, chatId);
      if (deleted) res.json({ success: true });
      else res.status(404).json({ error: "Chat entry not found." });
    } catch (err) {
      console.error("Delete chat error:", err instanceof Error ? err.message : "unknown");
      res.status(500).json({ error: "Failed to delete chat entry." });
    }
  });

  /* ---- Weekly Goals ---- */
  router.post("/add-goal", requireAuth, async (req: AuthedRequest, res) => {
    try {
      const g = parseGoal((req.body as Record<string, unknown> | undefined)?.goal);
      if (!g) {
        res.status(400).json({ error: "Invalid goal format." });
        return;
      }
      await store.upsertGoal({
        username: req.user!.email,
        day: g.day,
        taskId: g.id,
        taskText: g.text,
        taskDone: g.done,
      });
      res.json({ success: true, message: "Goal saved." });
    } catch (err) {
      console.error("Add goal error:", err instanceof Error ? err.message : "unknown");
      res.status(500).json({ error: "Failed to save goal." });
    }
  });

  router.get("/get-goals", requireAuth, async (req: AuthedRequest, res) => {
    try {
      const goals = await store.listGoals(req.user!.email);
      res.json(
        goals.map((g) => ({
          _id: g.id,
          goal: JSON.stringify({
            day: g.day,
            task: { id: g.taskId, text: g.taskText, done: g.taskDone },
          }),
        }))
      );
    } catch (err) {
      console.error("Get goals error:", err instanceof Error ? err.message : "unknown");
      res.status(500).json({ error: "Failed to load goals." });
    }
  });

  router.post("/update-goal", requireAuth, async (req: AuthedRequest, res) => {
    try {
      const g = parseGoal((req.body as Record<string, unknown> | undefined)?.goal);
      if (!g) {
        res.status(400).json({ error: "Invalid goal format." });
        return;
      }
      const updated = await store.updateGoal({
        username: req.user!.email,
        day: g.day,
        taskId: g.id,
        taskText: g.text,
        taskDone: g.done,
      });
      if (updated) res.json({ success: true });
      else res.status(404).json({ error: "Goal not found." });
    } catch (err) {
      console.error("Update goal error:", err instanceof Error ? err.message : "unknown");
      res.status(500).json({ error: "Failed to update goal." });
    }
  });

  router.post("/delete-goal", requireAuth, async (req: AuthedRequest, res) => {
    try {
      const taskId = (req.body as Record<string, unknown> | undefined)?.taskId;
      if (typeof taskId !== "number" || !Number.isSafeInteger(taskId)) {
        res.status(400).json({ error: "Invalid task id." });
        return;
      }
      const deleted = await store.deleteGoal(req.user!.email, taskId);
      if (deleted) res.json({ success: true });
      else res.status(404).json({ error: "Goal not found." });
    } catch (err) {
      console.error("Delete goal error:", err instanceof Error ? err.message : "unknown");
      res.status(500).json({ error: "Failed to delete goal." });
    }
  });

  /* ---- Mood Journal ---- */
  router.get("/moods", requireAuth, async (req: AuthedRequest, res) => {
    try {
      const moods = await store.listMoods(req.user!.email);
      res.json(moods);
    } catch (err) {
      console.error("Get moods error:", err instanceof Error ? err.message : "unknown");
      res.status(500).json({ error: "Failed to load mood entries." });
    }
  });

  router.post("/moods", requireAuth, async (req: AuthedRequest, res) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const mood = body.mood as MoodValue;
      const note = clean(body.note, 500);
      if (!MOOD_VALUES.includes(mood)) {
        res.status(400).json({ error: "Please select a valid mood." });
        return;
      }
      const saved = await store.createMood({ username: req.user!.email, mood, note });
      res.json(saved);
    } catch (err) {
      console.error("Create mood error:", err instanceof Error ? err.message : "unknown");
      res.status(500).json({ error: "Failed to save mood entry." });
    }
  });

  router.delete("/moods/:id", requireAuth, async (req: AuthedRequest, res) => {
    try {
      const moodId = clean(req.params.id, 64);
      if (!moodId) {
        res.status(400).json({ error: "Invalid mood entry id." });
        return;
      }
      const deleted = await store.deleteMood(req.user!.email, moodId);
      if (deleted) res.json({ success: true });
      else res.status(404).json({ error: "Mood entry not found." });
    } catch (err) {
      console.error("Delete mood error:", err instanceof Error ? err.message : "unknown");
      res.status(500).json({ error: "Failed to delete mood entry." });
    }
  });

  return router;
}

async function startServer(): Promise<void> {
  const app = express();

  // Trust one reverse-proxy hop by default (e.g. Cloud Run) so rate limiting resolves client IPs accurately.
  app.set("trust proxy", Number(process.env.TRUST_PROXY) || 1);

  // Keep security headers while allowing iframe embedding in preview environments.
  app.use(helmet({ contentSecurityPolicy: false, frameguard: false }));

  const allowedOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(",").map((s) => s.trim())
    : [];
  const DEV_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin) return cb(null, true);
        if (allowedOrigins.includes(origin) || (!isProd && DEV_ORIGIN.test(origin))) {
          return cb(null, true);
        }
        return cb(null, false);
      },
    })
  );

  app.use(express.json({ limit: "20kb" }));

  const store = await createStore();
  const apiRouter = buildApiRouter(store);

  app.use("/api", apiRouter);
  app.get("/health", (_req, res) => res.json({ ok: true, storage: store.mode }));

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir, { dotfiles: "ignore" }));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.use((err: { type?: string; message?: string }, _req: Request, res: Response, _next: NextFunction) => {
    if (err?.type === "entity.parse.failed") {
      res.status(400).json({ error: "Invalid JSON payload." });
      return;
    }
    if (err?.type === "entity.too.large") {
      res.status(413).json({ error: "Request body is too large." });
      return;
    }
    console.error("Unhandled server error:", err?.message || "unknown");
    res.status(500).json({ error: "Something went wrong on the server." });
  });

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Sucoi running on http://localhost:${PORT} (${store.mode} store)`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start Sucoi server:", err);
  process.exit(1);
});
