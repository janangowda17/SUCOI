import crypto from "crypto";
import mongoose from "mongoose";

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  password: string;
  securityQuestion: string;
  securityAnswer: string;
  tokenVersion: number;
  failedLogins: number;
  lockUntil?: Date;
  failedResets: number;
  resetLockUntil?: Date;
  createdAt: Date;
}

export interface GoalRecord {
  id: string;
  username: string;
  day: string;
  taskId: number;
  taskText: string;
  taskDone: boolean;
  createdAt: Date;
}

export interface ChatRecord {
  id: string;
  username: string;
  userMessage: string;
  botReply: string;
  createdAt: Date;
}

export type MoodValue = "calm" | "grateful" | "okay" | "heavy" | "anxious";

export interface MoodRecord {
  id: string;
  username: string;
  mood: MoodValue;
  note: string;
  createdAt: Date;
}

export interface SucoiStore {
  readonly mode: "mongodb" | "memory";
  findUserByEmail(email: string): Promise<UserRecord | null>;
  findUserById(id: string): Promise<UserRecord | null>;
  userExists(email: string): Promise<boolean>;
  createUser(input: {
    name: string;
    email: string;
    password: string;
    securityQuestion: string;
    securityAnswer: string;
  }): Promise<UserRecord>;
  updateUser(id: string, patch: Partial<Omit<UserRecord, "id" | "email">>): Promise<void>;

  listChats(username: string): Promise<ChatRecord[]>;
  recentChats(username: string, limit: number): Promise<ChatRecord[]>;
  createChat(input: { username: string; userMessage: string; botReply: string }): Promise<ChatRecord>;
  deleteChat(username: string, chatId: string): Promise<boolean>;

  listGoals(username: string): Promise<GoalRecord[]>;
  upsertGoal(input: {
    username: string;
    day: string;
    taskId: number;
    taskText: string;
    taskDone: boolean;
  }): Promise<GoalRecord>;
  updateGoal(input: {
    username: string;
    day: string;
    taskId: number;
    taskText: string;
    taskDone: boolean;
  }): Promise<boolean>;
  deleteGoal(username: string, taskId: number): Promise<boolean>;

  listMoods(username: string): Promise<MoodRecord[]>;
  createMood(input: { username: string; mood: MoodValue; note: string }): Promise<MoodRecord>;
  deleteMood(username: string, moodId: string): Promise<boolean>;
}

/* ------------------------------------------------------------------ */
/* MongoDB implementation                                              */
/* ------------------------------------------------------------------ */
const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,
  securityQuestion: String,
  securityAnswer: String,
  tokenVersion: { type: Number, default: 0 },
  failedLogins: { type: Number, default: 0 },
  lockUntil: Date,
  failedResets: { type: Number, default: 0 },
  resetLockUntil: Date,
  createdAt: { type: Date, default: Date.now },
});

const goalSchema = new mongoose.Schema({
  username: String,
  day: String,
  taskId: Number,
  taskText: String,
  taskDone: Boolean,
  createdAt: { type: Date, default: Date.now },
});
goalSchema.index({ username: 1, taskId: 1 }, { unique: true });

const chatSchema = new mongoose.Schema({
  username: String,
  userMessage: String,
  botReply: String,
  createdAt: { type: Date, default: Date.now },
});
chatSchema.index({ username: 1, createdAt: 1 });

const moodSchema = new mongoose.Schema({
  username: String,
  mood: String,
  note: String,
  createdAt: { type: Date, default: Date.now },
});
moodSchema.index({ username: 1, createdAt: -1 });

const UserModel = mongoose.models.User || mongoose.model("User", userSchema);
const GoalModel = mongoose.models.Goal || mongoose.model("Goal", goalSchema);
const ChatModel = mongoose.models.Chat || mongoose.model("Chat", chatSchema);
const MoodModel = mongoose.models.Mood || mongoose.model("Mood", moodSchema);

function mapMongoUser(doc: Record<string, unknown>): UserRecord {
  return {
    id: String(doc._id),
    name: String(doc.name ?? ""),
    email: String(doc.email ?? ""),
    password: String(doc.password ?? ""),
    securityQuestion: String(doc.securityQuestion ?? ""),
    securityAnswer: String(doc.securityAnswer ?? ""),
    tokenVersion: Number(doc.tokenVersion ?? 0),
    failedLogins: Number(doc.failedLogins ?? 0),
    lockUntil: doc.lockUntil ? new Date(doc.lockUntil as string | Date) : undefined,
    failedResets: Number(doc.failedResets ?? 0),
    resetLockUntil: doc.resetLockUntil ? new Date(doc.resetLockUntil as string | Date) : undefined,
    createdAt: doc.createdAt ? new Date(doc.createdAt as string | Date) : new Date(),
  };
}

class MongoStore implements SucoiStore {
  readonly mode = "mongodb" as const;

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const doc = await UserModel.findOne({ email }).lean();
    return doc ? mapMongoUser(doc as unknown as Record<string, unknown>) : null;
  }

  async findUserById(id: string): Promise<UserRecord | null> {
    if (!mongoose.isValidObjectId(id)) return null;
    const doc = await UserModel.findById(id).lean();
    return doc ? mapMongoUser(doc as unknown as Record<string, unknown>) : null;
  }

  async userExists(email: string): Promise<boolean> {
    const found = await UserModel.exists({ email });
    return Boolean(found);
  }

  async createUser(input: {
    name: string;
    email: string;
    password: string;
    securityQuestion: string;
    securityAnswer: string;
  }): Promise<UserRecord> {
    const doc = await UserModel.create(input);
    return mapMongoUser(doc.toObject() as unknown as Record<string, unknown>);
  }

  async updateUser(id: string, patch: Partial<Omit<UserRecord, "id" | "email">>): Promise<void> {
    const set: Record<string, unknown> = {};
    const unset: Record<string, number> = {};
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined) {
        unset[k] = 1;
      } else {
        set[k] = v;
      }
    }
    const update: Record<string, unknown> = {};
    if (Object.keys(set).length) update.$set = set;
    if (Object.keys(unset).length) update.$unset = unset;
    if (Object.keys(update).length) {
      await UserModel.updateOne({ _id: id }, update);
    }
  }

  async listChats(username: string): Promise<ChatRecord[]> {
    const docs = await ChatModel.find({ username }).sort({ createdAt: 1 }).lean();
    return docs.map((d) => ({
      id: String(d._id),
      username: String(d.username ?? ""),
      userMessage: String(d.userMessage ?? ""),
      botReply: String(d.botReply ?? ""),
      createdAt: d.createdAt ? new Date(d.createdAt as Date) : new Date(),
    }));
  }

  async recentChats(username: string, limit: number): Promise<ChatRecord[]> {
    const docs = await ChatModel.find({ username }).sort({ createdAt: -1 }).limit(limit).lean();
    return docs.reverse().map((d) => ({
      id: String(d._id),
      username: String(d.username ?? ""),
      userMessage: String(d.userMessage ?? ""),
      botReply: String(d.botReply ?? ""),
      createdAt: d.createdAt ? new Date(d.createdAt as Date) : new Date(),
    }));
  }

  async createChat(input: {
    username: string;
    userMessage: string;
    botReply: string;
  }): Promise<ChatRecord> {
    const doc = await ChatModel.create(input);
    return {
      id: String(doc._id),
      username: String(doc.username ?? ""),
      userMessage: String(doc.userMessage ?? ""),
      botReply: String(doc.botReply ?? ""),
      createdAt: doc.createdAt ? new Date(doc.createdAt) : new Date(),
    };
  }

  async deleteChat(username: string, chatId: string): Promise<boolean> {
    if (!mongoose.isValidObjectId(chatId)) return false;
    const deleted = await ChatModel.findOneAndDelete({ _id: chatId, username });
    return Boolean(deleted);
  }

  async listGoals(username: string): Promise<GoalRecord[]> {
    const docs = await GoalModel.find({ username }).sort({ createdAt: 1 }).lean();
    return docs.map((d) => ({
      id: String(d._id),
      username: String(d.username ?? ""),
      day: String(d.day ?? "Monday"),
      taskId: Number(d.taskId ?? 0),
      taskText: String(d.taskText ?? ""),
      taskDone: Boolean(d.taskDone),
      createdAt: d.createdAt ? new Date(d.createdAt as Date) : new Date(),
    }));
  }

  async upsertGoal(input: {
    username: string;
    day: string;
    taskId: number;
    taskText: string;
    taskDone: boolean;
  }): Promise<GoalRecord> {
    const doc = await GoalModel.findOneAndUpdate(
      { username: input.username, taskId: input.taskId },
      input,
      { upsert: true, new: true }
    );
    return {
      id: String(doc._id),
      username: String(doc.username ?? ""),
      day: String(doc.day ?? "Monday"),
      taskId: Number(doc.taskId ?? 0),
      taskText: String(doc.taskText ?? ""),
      taskDone: Boolean(doc.taskDone),
      createdAt: doc.createdAt ? new Date(doc.createdAt) : new Date(),
    };
  }

  async updateGoal(input: {
    username: string;
    day: string;
    taskId: number;
    taskText: string;
    taskDone: boolean;
  }): Promise<boolean> {
    const updated = await GoalModel.findOneAndUpdate(
      { username: input.username, taskId: input.taskId },
      { day: input.day, taskText: input.taskText, taskDone: input.taskDone },
      { new: true }
    );
    return Boolean(updated);
  }

  async deleteGoal(username: string, taskId: number): Promise<boolean> {
    const deleted = await GoalModel.findOneAndDelete({ username, taskId });
    return Boolean(deleted);
  }

  async listMoods(username: string): Promise<MoodRecord[]> {
    const docs = await MoodModel.find({ username }).sort({ createdAt: -1 }).limit(60).lean();
    return docs.map((d) => ({
      id: String(d._id),
      username: String(d.username ?? ""),
      mood: (d.mood as MoodValue) ?? "okay",
      note: String(d.note ?? ""),
      createdAt: d.createdAt ? new Date(d.createdAt as Date) : new Date(),
    }));
  }

  async createMood(input: {
    username: string;
    mood: MoodValue;
    note: string;
  }): Promise<MoodRecord> {
    const doc = await MoodModel.create(input);
    return {
      id: String(doc._id),
      username: String(doc.username ?? ""),
      mood: (doc.mood as MoodValue) ?? "okay",
      note: String(doc.note ?? ""),
      createdAt: doc.createdAt ? new Date(doc.createdAt) : new Date(),
    };
  }

  async deleteMood(username: string, moodId: string): Promise<boolean> {
    if (!mongoose.isValidObjectId(moodId)) return false;
    const deleted = await MoodModel.findOneAndDelete({ _id: moodId, username });
    return Boolean(deleted);
  }
}

/* ------------------------------------------------------------------ */
/* In-memory fallback (used when MONGO_URI is not configured)          */
/* ------------------------------------------------------------------ */
class MemoryStore implements SucoiStore {
  readonly mode = "memory" as const;
  private users = new Map<string, UserRecord>();
  private chats: ChatRecord[] = [];
  private goals: GoalRecord[] = [];
  private moods: MoodRecord[] = [];

  private newId(): string {
    return crypto.randomBytes(12).toString("hex");
  }

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    for (const u of this.users.values()) {
      if (u.email === email) return { ...u };
    }
    return null;
  }

  async findUserById(id: string): Promise<UserRecord | null> {
    const u = this.users.get(id);
    return u ? { ...u } : null;
  }

  async userExists(email: string): Promise<boolean> {
    return (await this.findUserByEmail(email)) !== null;
  }

  async createUser(input: {
    name: string;
    email: string;
    password: string;
    securityQuestion: string;
    securityAnswer: string;
  }): Promise<UserRecord> {
    const existing = await this.findUserByEmail(input.email);
    if (existing) {
      const err = new Error("Duplicate user") as Error & { code?: number };
      err.code = 11000;
      throw err;
    }
    const record: UserRecord = {
      id: this.newId(),
      name: input.name,
      email: input.email,
      password: input.password,
      securityQuestion: input.securityQuestion,
      securityAnswer: input.securityAnswer,
      tokenVersion: 0,
      failedLogins: 0,
      failedResets: 0,
      createdAt: new Date(),
    };
    this.users.set(record.id, record);
    return { ...record };
  }

  async updateUser(id: string, patch: Partial<Omit<UserRecord, "id" | "email">>): Promise<void> {
    const current = this.users.get(id);
    if (!current) return;
    this.users.set(id, { ...current, ...patch });
  }

  async listChats(username: string): Promise<ChatRecord[]> {
    return this.chats
      .filter((c) => c.username === username)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .map((c) => ({ ...c }));
  }

  async recentChats(username: string, limit: number): Promise<ChatRecord[]> {
    const all = await this.listChats(username);
    return all.slice(-limit);
  }

  async createChat(input: {
    username: string;
    userMessage: string;
    botReply: string;
  }): Promise<ChatRecord> {
    const record: ChatRecord = {
      id: this.newId(),
      username: input.username,
      userMessage: input.userMessage,
      botReply: input.botReply,
      createdAt: new Date(),
    };
    this.chats.push(record);
    return { ...record };
  }

  async deleteChat(username: string, chatId: string): Promise<boolean> {
    const idx = this.chats.findIndex((c) => c.id === chatId && c.username === username);
    if (idx === -1) return false;
    this.chats.splice(idx, 1);
    return true;
  }

  async listGoals(username: string): Promise<GoalRecord[]> {
    return this.goals
      .filter((g) => g.username === username)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
      .map((g) => ({ ...g }));
  }

  async upsertGoal(input: {
    username: string;
    day: string;
    taskId: number;
    taskText: string;
    taskDone: boolean;
  }): Promise<GoalRecord> {
    const existing = this.goals.find(
      (g) => g.username === input.username && g.taskId === input.taskId
    );
    if (existing) {
      existing.day = input.day;
      existing.taskText = input.taskText;
      existing.taskDone = input.taskDone;
      return { ...existing };
    }
    const record: GoalRecord = {
      id: this.newId(),
      username: input.username,
      day: input.day,
      taskId: input.taskId,
      taskText: input.taskText,
      taskDone: input.taskDone,
      createdAt: new Date(),
    };
    this.goals.push(record);
    return { ...record };
  }

  async updateGoal(input: {
    username: string;
    day: string;
    taskId: number;
    taskText: string;
    taskDone: boolean;
  }): Promise<boolean> {
    const existing = this.goals.find(
      (g) => g.username === input.username && g.taskId === input.taskId
    );
    if (!existing) return false;
    existing.day = input.day;
    existing.taskText = input.taskText;
    existing.taskDone = input.taskDone;
    return true;
  }

  async deleteGoal(username: string, taskId: number): Promise<boolean> {
    const idx = this.goals.findIndex((g) => g.username === username && g.taskId === taskId);
    if (idx === -1) return false;
    this.goals.splice(idx, 1);
    return true;
  }

  async listMoods(username: string): Promise<MoodRecord[]> {
    return this.moods
      .filter((m) => m.username === username)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 60)
      .map((m) => ({ ...m }));
  }

  async createMood(input: {
    username: string;
    mood: MoodValue;
    note: string;
  }): Promise<MoodRecord> {
    const record: MoodRecord = {
      id: this.newId(),
      username: input.username,
      mood: input.mood,
      note: input.note,
      createdAt: new Date(),
    };
    this.moods.push(record);
    return { ...record };
  }

  async deleteMood(username: string, moodId: string): Promise<boolean> {
    const idx = this.moods.findIndex((m) => m.id === moodId && m.username === username);
    if (idx === -1) return false;
    this.moods.splice(idx, 1);
    return true;
  }
}

export async function createStore(): Promise<SucoiStore> {
  const mongoUri = process.env.MONGO_URI?.trim();
  if (mongoUri) {
    try {
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 8000 });
      console.log("Connected to MongoDB");
      return new MongoStore();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "unknown error";
      console.warn(`MongoDB connection unavailable (${msg}); falling back to in-memory store.`);
    }
  } else {
    console.log("MONGO_URI not set; running Sucoi with in-memory store.");
  }
  return new MemoryStore();
}
