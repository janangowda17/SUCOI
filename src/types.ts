export const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export type DayOfWeek = (typeof DAYS)[number];

export const SECURITY_QUESTIONS = [
  "What is your mother's maiden name?",
  "What was the name of your first pet?",
  "What city were you born in?",
  "What is your favorite food?",
  "What was your childhood nickname?",
] as const;

export type MoodValue = "calm" | "grateful" | "okay" | "heavy" | "anxious";

export interface MoodOption {
  value: MoodValue;
  label: string;
  score: number;
  summary: string;
  accentText: string;
  accentBg: string;
  accentBorder: string;
}

export const MOOD_OPTIONS: readonly MoodOption[] = [
  {
    value: "grateful",
    label: "Grateful",
    score: 5,
    summary: "Warm, grounded, appreciative",
    accentText: "text-[#2D5A43]",
    accentBg: "bg-[#EBF2EE]",
    accentBorder: "border-[#2D5A43]/30",
  },
  {
    value: "calm",
    label: "Calm",
    score: 4,
    summary: "Steady, rested, at ease",
    accentText: "text-[#27606B]",
    accentBg: "bg-[#EAF3F5]",
    accentBorder: "border-[#27606B]/30",
  },
  {
    value: "okay",
    label: "Okay",
    score: 3,
    summary: "Neutral, getting through the day",
    accentText: "text-[#5C5346]",
    accentBg: "bg-[#F3F0EA]",
    accentBorder: "border-[#5C5346]/30",
  },
  {
    value: "anxious",
    label: "Anxious",
    score: 2,
    summary: "Restless, tense, racing thoughts",
    accentText: "text-[#9A5B13]",
    accentBg: "bg-[#FBF3E6]",
    accentBorder: "border-[#9A5B13]/30",
  },
  {
    value: "heavy",
    label: "Heavy",
    score: 1,
    summary: "Low energy, sad, or weighed down",
    accentText: "text-[#8A3B48]",
    accentBg: "bg-[#F9ECEF]",
    accentBorder: "border-[#8A3B48]/30",
  },
] as const;

export interface UserProfile {
  name: string;
  email: string;
}

export interface ChatTurn {
  _id: string;
  userMessage: string;
  botReply: string;
  createdAt: string;
  isCrisis?: boolean;
}

export interface WeeklyGoal {
  day: DayOfWeek;
  id: number;
  text: string;
  done: boolean;
}

export interface MoodEntry {
  id: string;
  mood: MoodValue;
  note: string;
  createdAt: string;
}

export type ActiveTab = "companion" | "tree" | "mood" | "support";
