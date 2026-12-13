import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  HeartHandshake,
  Leaf,
  LogOut,
  Menu,
  MessageCircleHeart,
  NotebookPen,
  Trees,
  X,
} from "lucide-react";
import {
  addGoal,
  ApiError,
  createMoodEntry,
  deleteChatTurn,
  deleteGoal,
  deleteMoodEntry,
  fetchChats,
  fetchGoals,
  fetchMoods,
  sendChatMessage,
  updateGoal,
} from "./api";
import { AuthScreen } from "./components/AuthScreen";
import { CompanionView } from "./components/CompanionView";
import { MoodJournalView } from "./components/MoodJournalView";
import { SupportView } from "./components/SupportView";
import { WeeklyTreeView } from "./components/WeeklyTreeView";
import type {
  ActiveTab,
  ChatTurn,
  DayOfWeek,
  MoodEntry,
  MoodValue,
  UserProfile,
  WeeklyGoal,
} from "./types";

const NAV_ITEMS: Array<{
  id: ActiveTab;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: "companion", label: "Companion", icon: MessageCircleHeart },
  { id: "tree", label: "Weekly Tree", icon: Trees },
  { id: "mood", label: "Mood Journal", icon: NotebookPen },
  { id: "support", label: "Support & Safety", icon: HeartHandshake },
];

const TAB_TITLES: Record<ActiveTab, string> = {
  companion: "Companion Chat",
  tree: "Weekly Tree",
  mood: "Mood Journal",
  support: "Support & Safety",
};

export default function App() {
  // Auth token stays strictly in React memory (never persisted in localStorage).
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>("companion");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [chats, setChats] = useState<ChatTurn[]>([]);
  const [goals, setGoals] = useState<WeeklyGoal[]>([]);
  const [moods, setMoods] = useState<MoodEntry[]>([]);

  const [loadingData, setLoadingData] = useState(false);
  const [sendingChat, setSendingChat] = useState(false);

  const [chatError, setChatError] = useState<string | null>(null);
  const [goalError, setGoalError] = useState<string | null>(null);
  const [moodError, setMoodError] = useState<string | null>(null);

  const handleSignOut = useCallback(() => {
    setToken(null);
    setUser(null);
    setChats([]);
    setGoals([]);
    setMoods([]);
    setChatError(null);
    setGoalError(null);
    setMoodError(null);
    setActiveTab("companion");
  }, []);

  const handleAuthError = useCallback(
    (err: unknown): string => {
      if (err instanceof ApiError && err.status === 401) {
        handleSignOut();
        return "Your session expired. Please sign in again.";
      }
      return err instanceof Error ? err.message : "Something went wrong. Please try again.";
    },
    [handleSignOut]
  );

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    setLoadingData(true);

    Promise.all([fetchChats(token), fetchGoals(token), fetchMoods(token)])
      .then(([loadedChats, loadedGoals, loadedMoods]) => {
        if (cancelled) return;
        setChats(loadedChats);
        setGoals(loadedGoals);
        setMoods(loadedMoods);
      })
      .catch((err) => {
        if (cancelled) return;
        setChatError(handleAuthError(err));
      })
      .finally(() => {
        if (!cancelled) setLoadingData(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token, handleAuthError]);

  const handleAuthenticated = (nextToken: string, nextUser: UserProfile) => {
    setToken(nextToken);
    setUser(nextUser);
    setActiveTab("companion");
  };

  /* ---- Chat handlers ---- */
  const handleSendChat = async (message: string) => {
    if (!token) return;
    setChatError(null);
    setSendingChat(true);
    try {
      const turn = await sendChatMessage(token, message);
      setChats((prev) => [...prev, turn]);
    } catch (err) {
      setChatError(handleAuthError(err));
    } finally {
      setSendingChat(false);
    }
  };

  const handleDeleteChat = async (chatId: string) => {
    if (!token) return;
    setChatError(null);
    const snapshot = chats;
    setChats((prev) => prev.filter((c) => c._id !== chatId));
    try {
      await deleteChatTurn(token, chatId);
    } catch (err) {
      setChats(snapshot);
      setChatError(handleAuthError(err));
    }
  };

  /* ---- Weekly Goal handlers ---- */
  const handleAddGoal = async (day: DayOfWeek, text: string) => {
    if (!token) return;
    setGoalError(null);
    const nextGoal: WeeklyGoal = {
      day,
      id: Date.now() + Math.floor(Math.random() * 1000),
      text,
      done: false,
    };
    setGoals((prev) => [...prev, nextGoal]);
    try {
      await addGoal(token, nextGoal);
    } catch (err) {
      setGoals((prev) => prev.filter((g) => g.id !== nextGoal.id));
      setGoalError(handleAuthError(err));
    }
  };

  const handleToggleGoal = async (goal: WeeklyGoal) => {
    if (!token) return;
    setGoalError(null);
    const updated: WeeklyGoal = { ...goal, done: !goal.done };
    setGoals((prev) => prev.map((g) => (g.id === goal.id ? updated : g)));
    try {
      await updateGoal(token, updated);
    } catch (err) {
      setGoals((prev) => prev.map((g) => (g.id === goal.id ? goal : g)));
      setGoalError(handleAuthError(err));
    }
  };

  const handleDeleteGoal = async (taskId: number) => {
    if (!token) return;
    setGoalError(null);
    const snapshot = goals;
    setGoals((prev) => prev.filter((g) => g.id !== taskId));
    try {
      await deleteGoal(token, taskId);
    } catch (err) {
      setGoals(snapshot);
      setGoalError(handleAuthError(err));
    }
  };

  /* ---- Mood Journal handlers ---- */
  const handleAddMood = async (mood: MoodValue, note: string) => {
    if (!token) return;
    setMoodError(null);
    try {
      const saved = await createMoodEntry(token, { mood, note });
      setMoods((prev) => [saved, ...prev]);
    } catch (err) {
      setMoodError(handleAuthError(err));
    }
  };

  const handleDeleteMood = async (id: string) => {
    if (!token) return;
    setMoodError(null);
    const snapshot = moods;
    setMoods((prev) => prev.filter((m) => m.id !== id));
    try {
      await deleteMoodEntry(token, id);
    } catch (err) {
      setMoods(snapshot);
      setMoodError(handleAuthError(err));
    }
  };

  const treeProgress = useMemo(() => {
    if (goals.length === 0) return 0;
    return Math.round((goals.filter((g) => g.done).length / goals.length) * 100);
  }, [goals]);

  if (!token || !user) {
    return <AuthScreen onAuthenticated={handleAuthenticated} />;
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex items-center justify-between px-5 py-5">
          <div className="flex items-center gap-2.5">
            <Leaf className="h-5 w-5 text-[#2D5A43]" aria-hidden="true" />
            <span className="font-display text-xl font-medium tracking-tight text-[#1F2933]">
              Sucoi
            </span>
          </div>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation"
            className="rounded-md p-1.5 text-stone-500 hover:bg-stone-100 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav aria-label="Primary" className="mt-2 space-y-1 px-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileNavOpen(false);
                }}
                aria-current={active ? "page" : undefined}
                className={`flex w-full items-center gap-3 whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2D5A43] ${
                  active
                    ? "bg-[#EBF2EE] text-[#1D3E2E]"
                    : "text-stone-600 hover:bg-stone-100 hover:text-[#1F2933]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Quiet Weekly Summary */}
        <div className="mx-4 mt-8 border-t border-stone-200 pt-5">
          <p className="text-xs font-medium text-stone-500">This week</p>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-sm text-stone-700">Weekly tree</span>
            <span className="font-mono text-sm font-medium tabular-nums text-[#2D5A43]">
              {treeProgress}%
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-stone-200/80">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${treeProgress}%`,
                background: "linear-gradient(90deg, #56ab2f, #a8e063)",
              }}
            />
          </div>
        </div>
      </div>

      {/* Account Footer */}
      <div className="border-t border-stone-200 p-4">
        <p className="truncate text-sm font-medium text-[#1F2933]">{user.name}</p>
        <p className="truncate text-xs text-stone-500">{user.email}</p>
        <button
          type="button"
          onClick={handleSignOut}
          className="mt-3 inline-flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-700 transition-colors hover:bg-stone-50"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F7F7F5] text-[#1F2933]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-stone-200/90 bg-white lg:block">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-stone-900/35"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-72 max-w-[82vw] bg-white shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-8 border-b border-stone-200/90 bg-[#F7F7F5]/95 px-6 py-4 backdrop-blur-xs lg:px-10">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
              className="rounded-lg border border-stone-200 bg-white p-2 text-stone-700 hover:bg-stone-50 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-sm">
              <span className="hidden text-stone-400 sm:inline">Sucoi</span>
              <span className="hidden text-stone-300 sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-sans text-sm font-semibold text-[#1F2933]">
                {TAB_TITLES[activeTab]}
              </h1>
            </div>
          </div>

          <div className="shrink-0">
            {activeTab !== "mood" ? (
              <button
                type="button"
                onClick={() => setActiveTab("mood")}
                className="whitespace-nowrap rounded-lg bg-[#2D5A43] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#234735]"
              >
                Log mood
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveTab("companion")}
                className="whitespace-nowrap rounded-lg bg-[#2D5A43] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#234735]"
              >
                Talk to Sucoi
              </button>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1200px] flex-1 px-6 py-6 lg:px-10 lg:py-8">
          {activeTab === "companion" && (
            <CompanionView
              userName={user.name}
              chats={chats}
              loading={loadingData}
              sending={sendingChat}
              error={chatError}
              onSend={handleSendChat}
              onDelete={handleDeleteChat}
              onOpenSupport={() => setActiveTab("support")}
            />
          )}

          {activeTab === "tree" && (
            <WeeklyTreeView
              goals={goals}
              loading={loadingData}
              error={goalError}
              onAddGoal={handleAddGoal}
              onToggleGoal={handleToggleGoal}
              onDeleteGoal={handleDeleteGoal}
            />
          )}

          {activeTab === "mood" && (
            <MoodJournalView
              moods={moods}
              loading={loadingData}
              error={moodError}
              onAddMood={handleAddMood}
              onDeleteMood={handleDeleteMood}
            />
          )}

          {activeTab === "support" && <SupportView />}
        </main>
      </div>
    </div>
  );
}
