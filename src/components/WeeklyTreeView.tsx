import React, { useMemo, useState } from "react";
import { Check, Plus, Trash2 } from "lucide-react";
import { DAYS } from "../types";
import type { DayOfWeek, WeeklyGoal } from "../types";
import { GrowingTree } from "./GrowingTree";

interface WeeklyTreeViewProps {
  goals: WeeklyGoal[];
  loading: boolean;
  error: string | null;
  onAddGoal: (day: DayOfWeek, text: string) => Promise<void>;
  onToggleGoal: (goal: WeeklyGoal) => Promise<void>;
  onDeleteGoal: (taskId: number) => Promise<void>;
}

const SHORT_DAY: Record<DayOfWeek, string> = {
  Monday: "Mon",
  Tuesday: "Tue",
  Wednesday: "Wed",
  Thursday: "Thu",
  Friday: "Fri",
  Saturday: "Sat",
  Sunday: "Sun",
};

const SUGGESTED_HABITS: Array<{ day: DayOfWeek; text: string }> = [
  { day: "Monday", text: "Take a 15-minute screen-free walk outside" },
  { day: "Wednesday", text: "Drink water before morning coffee or tea" },
  { day: "Friday", text: "Write down three quiet moments from this week" },
];

function getTodayDayName(): DayOfWeek {
  const idx = new Date().getDay(); // 0 = Sun, 1 = Mon ...
  return idx === 0 ? "Sunday" : DAYS[idx - 1];
}

export const WeeklyTreeView: React.FC<WeeklyTreeViewProps> = ({
  goals,
  loading,
  error,
  onAddGoal,
  onToggleGoal,
  onDeleteGoal,
}) => {
  const [selectedDay, setSelectedDay] = useState<DayOfWeek | "All">(getTodayDayName());
  const [newTaskDay, setNewTaskDay] = useState<DayOfWeek>(getTodayDayName());
  const [newTaskText, setNewTaskText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const completedCount = useMemo(() => goals.filter((g) => g.done).length, [goals]);
  const filteredGoals = useMemo(
    () => (selectedDay === "All" ? goals : goals.filter((g) => g.day === selectedDay)),
    [goals, selectedDay]
  );

  const countsByDay = useMemo(() => {
    const map = {} as Record<DayOfWeek, { total: number; done: number }>;
    for (const d of DAYS) map[d] = { total: 0, done: 0 };
    for (const g of goals) {
      map[g.day].total += 1;
      if (g.done) map[g.day].done += 1;
    }
    return map;
  }, [goals]);

  const handleSelectFilter = (filter: DayOfWeek | "All") => {
    setSelectedDay(filter);
    if (filter !== "All") {
      setNewTaskDay(filter);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskText.trim();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    try {
      await onAddGoal(newTaskDay, trimmed);
      setNewTaskText("");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
      {/* Left: Weekly Goal Planner */}
      <div className="flex flex-col rounded-xl border border-stone-200/90 bg-white p-6 lg:col-span-7">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-stone-500">Weekly Rhythm</p>
            <h2 className="mt-1 font-display text-2xl font-medium tracking-tight text-[#1F2933]">
              Gentle Goals
            </h2>
          </div>
          <p className="text-xs text-stone-500">
            <span className="font-mono tabular-nums text-[#1F2933]">{completedCount}</span> of{" "}
            <span className="font-mono tabular-nums text-[#1F2933]">{goals.length}</span> completed
          </p>
        </div>

        {/* Segmented Day Selector */}
        <div className="mt-5 flex flex-wrap items-center gap-1 rounded-lg border border-stone-200 bg-stone-100/80 p-1">
          <button
            type="button"
            onClick={() => handleSelectFilter("All")}
            className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
              selectedDay === "All"
                ? "bg-white text-[#1F2933] shadow-xs"
                : "text-stone-600 hover:text-[#1F2933]"
            }`}
          >
            All week
          </button>
          {DAYS.map((day) => {
            const stats = countsByDay[day];
            const active = selectedDay === day;
            return (
              <button
                key={day}
                type="button"
                onClick={() => handleSelectFilter(day)}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "bg-white text-[#1F2933] shadow-xs"
                    : "text-stone-600 hover:text-[#1F2933]"
                }`}
              >
                <span>{SHORT_DAY[day]}</span>
                {stats.total > 0 && (
                  <span className="font-mono text-[11px] tabular-nums text-stone-400">
                    {stats.done}/{stats.total}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Add Goal Form */}
        <form onSubmit={handleCreate} className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <label htmlFor="goal-day-select" className="sr-only">
            Day of week
          </label>
          <select
            id="goal-day-select"
            value={newTaskDay}
            onChange={(e) => setNewTaskDay(e.target.value as DayOfWeek)}
            className="rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm text-[#1F2933] focus:border-[#2D5A43] focus:outline-none focus:ring-2 focus:ring-[#2D5A43]/20 sm:w-36"
          >
            {DAYS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <label htmlFor="goal-text-input" className="sr-only">
            New weekly goal
          </label>
          <input
            id="goal-text-input"
            type="text"
            maxLength={200}
            value={newTaskText}
            onChange={(e) => setNewTaskText(e.target.value)}
            placeholder={`Add a manageable goal for ${newTaskDay}...`}
            className="flex-1 rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-[#1F2933] placeholder:text-stone-400 focus:border-[#2D5A43] focus:outline-none focus:ring-2 focus:ring-[#2D5A43]/20"
          />

          <button
            type="submit"
            disabled={!newTaskText.trim() || submitting}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-[#2D5A43] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#234735] disabled:bg-stone-200 disabled:text-stone-400"
          >
            <Plus className="h-4 w-4" />
            <span>Add goal</span>
          </button>
        </form>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-[#C65D6D]/30 bg-[#FBF2F3] px-4 py-2.5 text-sm text-[#842A39]"
          >
            {error}
          </div>
        )}

        {/* Goal List */}
        <div className="mt-6 flex-1 divide-y divide-stone-200/80 border-t border-stone-200/80">
          {loading ? (
            <div className="space-y-3 py-6">
              <div className="h-11 animate-pulse rounded-md bg-stone-100" />
              <div className="h-11 animate-pulse rounded-md bg-stone-100" />
              <div className="h-11 animate-pulse rounded-md bg-stone-100" />
            </div>
          ) : filteredGoals.length === 0 ? (
            <div className="py-10">
              <p className="text-sm font-medium text-[#1F2933]">
                {selectedDay === "All"
                  ? "No goals planted for this week yet."
                  : `No goals scheduled for ${selectedDay}.`}
              </p>
              <p className="mt-1 text-sm text-stone-500">
                Keep goals kind and realistic. Completing even one lights up your tree&apos;s leaves.
              </p>

              {goals.length === 0 && (
                <div className="mt-6 space-y-2">
                  <p className="text-xs font-medium text-stone-500">Quick starter habits</p>
                  {SUGGESTED_HABITS.map((item) => (
                    <button
                      key={item.text}
                      type="button"
                      onClick={() => void onAddGoal(item.day, item.text)}
                      className="flex w-full items-center justify-between gap-3 rounded-lg border border-stone-200 bg-[#FAF9F6] px-3.5 py-2.5 text-left text-sm text-[#1F2933] transition-colors hover:border-[#2D5A43]/40 hover:bg-[#F2F6F3]"
                    >
                      <span>{item.text}</span>
                      <span className="shrink-0 text-xs text-stone-500">{item.day}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            filteredGoals.map((goal) => (
              <div
                key={goal.id}
                className="group flex items-center justify-between gap-4 py-3.5 transition-colors"
              >
                <button
                  type="button"
                  onClick={() => void onToggleGoal(goal)}
                  aria-pressed={goal.done}
                  className="flex min-w-0 flex-1 items-start gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2D5A43]"
                >
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
                      goal.done
                        ? "border-[#2D5A43] bg-[#2D5A43] text-white"
                        : "border-stone-300 bg-white group-hover:border-[#2D5A43]"
                    }`}
                  >
                    {goal.done && <Check className="h-3.5 w-3.5" />}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`text-sm leading-snug ${
                        goal.done ? "text-stone-400 line-through" : "text-[#1F2933]"
                      }`}
                    >
                      {goal.text}
                    </p>
                    <p className="mt-0.5 text-xs text-stone-500">
                      {goal.day} · {goal.done ? "Completed" : "In progress"}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => void onDeleteGoal(goal.id)}
                  aria-label={`Delete goal ${goal.text}`}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-stone-400 transition-colors hover:bg-stone-100 hover:text-[#842A39]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Right: Original Tree Display Card */}
      <div className="lg:col-span-5">
        <GrowingTree completedCount={completedCount} totalCount={goals.length} />
      </div>
    </div>
  );
};
