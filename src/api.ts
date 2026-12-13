import type { ChatTurn, DayOfWeek, MoodEntry, MoodValue, UserProfile, WeeklyGoal } from "./types";
import { DAYS } from "./types";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: {
    method?: string;
    token?: string | null;
    body?: unknown;
  } = {}
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (options.token) {
    headers["Authorization"] = `Bearer ${options.token}`;
  }

  const response = await fetch(path, {
    method: options.method ?? "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      (typeof data?.error === "string" && data.error) ||
      (typeof data?.reply === "string" && data.reply) ||
      "Something went wrong. Please try again.";
    throw new ApiError(message, response.status);
  }

  return data as T;
}

export async function signUp(payload: {
  name: string;
  email: string;
  password: string;
  securityQuestion: string;
  securityAnswer: string;
}): Promise<{ token: string; user: UserProfile }> {
  return request("/api/signup", { method: "POST", body: payload });
}

export async function signIn(payload: {
  email: string;
  password: string;
}): Promise<{ token: string; user: UserProfile }> {
  return request("/api/signin", { method: "POST", body: payload });
}

export async function verifySecurityQuestion(email: string): Promise<{ securityQuestion: string }> {
  return request("/api/verify-security", { method: "POST", body: { email } });
}

export async function resetPassword(payload: {
  email: string;
  securityAnswer: string;
  newPassword: string;
}): Promise<{ message: string }> {
  return request("/api/reset-password", { method: "POST", body: payload });
}

export async function fetchChats(token: string): Promise<ChatTurn[]> {
  return request("/api/get-chats", { token });
}

export async function sendChatMessage(
  token: string,
  message: string
): Promise<ChatTurn> {
  return request("/api/chat", { method: "POST", token, body: { message } });
}

export async function deleteChatTurn(token: string, chatId: string): Promise<void> {
  await request("/api/delete-chat", { method: "POST", token, body: { chatId } });
}

export async function fetchGoals(token: string): Promise<WeeklyGoal[]> {
  const rows = await request<Array<{ _id: string; goal: string }>>("/api/get-goals", { token });
  const goals: WeeklyGoal[] = [];
  for (const row of rows) {
    try {
      const parsed = JSON.parse(row.goal) as {
        day?: string;
        task?: { id?: number; text?: string; done?: boolean };
      };
      if (
        parsed.day &&
        (DAYS as readonly string[]).includes(parsed.day) &&
        parsed.task &&
        typeof parsed.task.id === "number" &&
        typeof parsed.task.text === "string"
      ) {
        goals.push({
          day: parsed.day as DayOfWeek,
          id: parsed.task.id,
          text: parsed.task.text,
          done: Boolean(parsed.task.done),
        });
      }
    } catch {
      // Skip malformed goal records safely.
    }
  }
  return goals;
}

export async function addGoal(token: string, goal: WeeklyGoal): Promise<void> {
  await request("/api/add-goal", {
    method: "POST",
    token,
    body: {
      goal: JSON.stringify({
        day: goal.day,
        task: { id: goal.id, text: goal.text, done: goal.done },
      }),
    },
  });
}

export async function updateGoal(token: string, goal: WeeklyGoal): Promise<void> {
  await request("/api/update-goal", {
    method: "POST",
    token,
    body: {
      goal: JSON.stringify({
        day: goal.day,
        task: { id: goal.id, text: goal.text, done: goal.done },
      }),
    },
  });
}

export async function deleteGoal(token: string, taskId: number): Promise<void> {
  await request("/api/delete-goal", { method: "POST", token, body: { taskId } });
}

export async function fetchMoods(token: string): Promise<MoodEntry[]> {
  return request("/api/moods", { token });
}

export async function createMoodEntry(
  token: string,
  payload: { mood: MoodValue; note: string }
): Promise<MoodEntry> {
  return request("/api/moods", { method: "POST", token, body: payload });
}

export async function deleteMoodEntry(token: string, moodId: string): Promise<void> {
  await request(`/api/moods/${encodeURIComponent(moodId)}`, { method: "DELETE", token });
}
