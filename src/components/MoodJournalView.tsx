import React, { useMemo, useState } from "react";
import { CloudRain, Compass, HeartHandshake, Search, Sun, Trash2, Wind } from "lucide-react";
import { MOOD_OPTIONS } from "../types";
import type { MoodEntry, MoodValue } from "../types";

interface MoodJournalViewProps {
  moods: MoodEntry[];
  loading: boolean;
  error: string | null;
  onAddMood: (mood: MoodValue, note: string) => Promise<void>;
  onDeleteMood: (id: string) => Promise<void>;
}

const MOOD_ICONS: Record<MoodValue, React.FC<{ className?: string }>> = {
  grateful: Sun,
  calm: Wind,
  okay: Compass,
  anxious: HeartHandshake,
  heavy: CloudRain,
};

function getMoodOption(value: MoodValue) {
  return MOOD_OPTIONS.find((m) => m.value === value) ?? MOOD_OPTIONS[2];
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export const MoodJournalView: React.FC<MoodJournalViewProps> = ({
  moods,
  loading,
  error,
  onAddMood,
  onDeleteMood,
}) => {
  const [selectedMood, setSelectedMood] = useState<MoodValue>("calm");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [filterMood, setFilterMood] = useState<MoodValue | "all">("all");

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await onAddMood(selectedMood, note.trim());
      setNote("");
    } finally {
      setSaving(false);
    }
  };

  const chartEntries = useMemo(() => moods.slice(0, 14).reverse(), [moods]);

  const filteredMoods = useMemo(() => {
    const q = search.trim().toLowerCase();
    return moods.filter((entry) => {
      if (filterMood !== "all" && entry.mood !== filterMood) return false;
      if (!q) return true;
      return (
        entry.note.toLowerCase().includes(q) ||
        getMoodOption(entry.mood).label.toLowerCase().includes(q)
      );
    });
  }, [moods, search, filterMood]);

  // Compute polyline coordinates for SVG mood rhythm chart
  const chartPoints = useMemo(() => {
    if (chartEntries.length === 0) return [];
    const width = 520;
    const height = 160;
    const padX = 24;
    const padY = 18;
    const step =
      chartEntries.length > 1 ? (width - padX * 2) / (chartEntries.length - 1) : 0;

    return chartEntries.map((entry, idx) => {
      const opt = getMoodOption(entry.mood);
      const x = chartEntries.length === 1 ? width / 2 : padX + idx * step;
      const y = height - padY - ((opt.score - 1) / 4) * (height - padY * 2);
      return { x, y, entry, opt };
    });
  }, [chartEntries]);

  return (
    <div className="space-y-6">
      {/* Check-in composer */}
      <section className="rounded-xl border border-stone-200/90 bg-white p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-stone-500">Daily Check-in</p>
            <h2 className="mt-1 font-display text-2xl font-medium tracking-tight text-[#1F2933]">
              How are you feeling right now?
            </h2>
          </div>
          <p className="text-xs text-stone-500">
            Select the state that sits closest, plus an optional reflection.
          </p>
        </div>

        <form onSubmit={handleSave} className="mt-5 space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            {MOOD_OPTIONS.map((opt) => {
              const Icon = MOOD_ICONS[opt.value];
              const active = selectedMood === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setSelectedMood(opt.value)}
                  aria-pressed={active}
                  className={`flex flex-col items-start rounded-lg border p-3.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2D5A43] ${
                    active
                      ? `${opt.accentBg} ${opt.accentBorder} ${opt.accentText}`
                      : "border-stone-200 bg-[#FAF9F6] text-stone-700 hover:border-stone-300 hover:bg-white"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  <span className="mt-2.5 text-sm font-semibold">{opt.label}</span>
                  <span className="mt-0.5 text-xs leading-snug opacity-80">{opt.summary}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <label htmlFor="mood-note" className="sr-only">
              Optional reflection note
            </label>
            <input
              id="mood-note"
              type="text"
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional note: what shaped your energy today?"
              className="flex-1 rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-[#1F2933] placeholder:text-stone-400 focus:border-[#2D5A43] focus:outline-none focus:ring-2 focus:ring-[#2D5A43]/20"
            />
            <button
              type="submit"
              disabled={saving}
              className="shrink-0 whitespace-nowrap rounded-lg bg-[#2D5A43] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#234735] disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save check-in"}
            </button>
          </div>
        </form>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-[#C65D6D]/30 bg-[#FBF2F3] px-4 py-2.5 text-sm text-[#842A39]"
          >
            {error}
          </div>
        )}
      </section>

      {/* Bottom 2-column rhythm + entries */}
      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        {/* Mood Rhythm Chart */}
        <section className="flex flex-col justify-between rounded-xl border border-stone-200/90 bg-white p-6 lg:col-span-5">
          <div>
            <p className="text-xs font-medium text-stone-500">Emotional Rhythm</p>
            <h3 className="mt-1 font-display text-xl font-medium text-[#1F2933]">
              Recent Check-ins
            </h3>
            <p className="mt-1 text-xs text-stone-500">
              Showing up to your last 14 entries from Heavy to Grateful.
            </p>
          </div>

          <div className="my-6">
            {chartPoints.length === 0 ? (
              <div className="flex h-44 items-center justify-center rounded-lg border border-dashed border-stone-200 bg-[#FAF9F6] px-6 text-center text-sm text-stone-500">
                Save your first mood check-in above to begin plotting your emotional rhythm.
              </div>
            ) : (
              <div className="rounded-lg border border-stone-200/70 bg-[#FAF9F6] p-4">
                <svg
                  viewBox="0 0 520 180"
                  className="h-44 w-full"
                  role="img"
                  aria-label="Line chart of recent mood check-ins"
                >
                  {[5, 4, 3, 2, 1].map((level) => {
                    const y = 160 - 18 - ((level - 1) / 4) * (160 - 36);
                    return (
                      <line
                        key={level}
                        x1="20"
                        y1={y}
                        x2="500"
                        y2={y}
                        stroke="#E5E4DF"
                        strokeDasharray="3 4"
                      />
                    );
                  })}

                  {chartPoints.length > 1 && (
                    <polyline
                      fill="none"
                      stroke="#2D5A43"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      points={chartPoints.map((p) => `${p.x},${p.y}`).join(" ")}
                    />
                  )}

                  {chartPoints.map((p) => (
                    <g key={p.entry.id}>
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r="5.5"
                        fill="#FFFFFF"
                        stroke="#2D5A43"
                        strokeWidth="2.5"
                      />
                      <title>{`${p.opt.label} (${formatDate(p.entry.createdAt)})`}</title>
                    </g>
                  ))}
                </svg>

                <div className="mt-2 flex items-center justify-between text-[11px] text-stone-500">
                  <span>Heavy</span>
                  <span>Okay</span>
                  <span>Grateful</span>
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 divide-x divide-stone-200 border-t border-stone-200 pt-4">
            <div className="pr-4">
              <p className="text-xs text-stone-500">Total check-ins</p>
              <p className="mt-0.5 font-mono text-lg font-medium tabular-nums text-[#1F2933]">
                {moods.length}
              </p>
            </div>
            <div className="pl-4">
              <p className="text-xs text-stone-500">Latest mood</p>
              <p className="mt-0.5 text-sm font-medium text-[#1F2933]">
                {moods[0] ? getMoodOption(moods[0].mood).label : "None yet"}
              </p>
            </div>
          </div>
        </section>

        {/* Journal Log */}
        <section className="flex flex-col rounded-xl border border-stone-200/90 bg-white p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-stone-500">History</p>
              <h3 className="mt-1 font-display text-xl font-medium text-[#1F2933]">
                Reflection Log
              </h3>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search notes..."
                  aria-label="Search mood notes"
                  className="w-40 rounded-lg border border-stone-200 bg-[#FAF9F6] py-1.5 pl-8 pr-3 text-xs text-[#1F2933] placeholder:text-stone-400 focus:border-[#2D5A43] focus:bg-white focus:outline-none"
                />
              </div>

              <select
                value={filterMood}
                onChange={(e) => setFilterMood(e.target.value as MoodValue | "all")}
                aria-label="Filter by mood"
                className="rounded-lg border border-stone-200 bg-[#FAF9F6] px-2.5 py-1.5 text-xs text-[#1F2933] focus:border-[#2D5A43] focus:bg-white focus:outline-none"
              >
                <option value="all">All moods</option>
                {MOOD_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-5 flex-1 divide-y divide-stone-200/80 border-t border-stone-200/80">
            {loading ? (
              <div className="space-y-3 py-6">
                <div className="h-14 animate-pulse rounded-md bg-stone-100" />
                <div className="h-14 animate-pulse rounded-md bg-stone-100" />
              </div>
            ) : filteredMoods.length === 0 ? (
              <div className="py-10 text-sm text-stone-500">
                {moods.length === 0
                  ? "Your reflections will appear here once you log your first check-in."
                  : "No entries match your current filter."}
              </div>
            ) : (
              filteredMoods.map((entry) => {
                const opt = getMoodOption(entry.mood);
                return (
                  <div
                    key={entry.id}
                    className="flex items-start justify-between gap-4 py-3.5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className={`font-semibold ${opt.accentText}`}>{opt.label}</span>
                        <span aria-hidden="true" className="text-stone-300">
                          ·
                        </span>
                        <time className="font-mono tabular-nums text-stone-500">
                          {formatDate(entry.createdAt)}
                        </time>
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-[#1F2933]">
                        {entry.note || "Checked in without an additional note."}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void onDeleteMood(entry.id)}
                      aria-label="Delete mood entry"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-stone-400 transition-colors hover:bg-stone-100 hover:text-[#842A39]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
