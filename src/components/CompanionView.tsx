import React, { useEffect, useRef, useState } from "react";
import { ArrowUp, PhoneCall, Trash2 } from "lucide-react";
import type { ChatTurn } from "../types";

interface CompanionViewProps {
  userName: string;
  chats: ChatTurn[];
  loading: boolean;
  sending: boolean;
  error: string | null;
  onSend: (message: string) => Promise<void>;
  onDelete: (chatId: string) => Promise<void>;
  onOpenSupport: () => void;
}

const STARTER_PROMPTS = [
  "I feel a little overwhelmed today and need a calm place to talk.",
  "Help me unwind after a long day and find one small next step.",
  "I want to reflect on something small that went well today.",
];

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export const CompanionView: React.FC<CompanionViewProps> = ({
  userName,
  chats,
  loading,
  sending,
  error,
  onSend,
  onDelete,
  onOpenSupport,
}) => {
  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chats.length, sending]);

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || sending) return;
    setDraft("");
    await onSend(trimmed);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSubmit();
    }
  };

  return (
    <div className="flex h-[calc(100vh-8.5rem)] min-h-[540px] flex-col rounded-xl border border-stone-200/90 bg-white">
      {/* Conversation Scroll Area */}
      <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-10">
        {loading ? (
          <div className="mx-auto max-w-3xl space-y-6 py-8">
            <div className="h-16 w-2/3 animate-pulse rounded-lg bg-stone-100" />
            <div className="ml-auto h-12 w-1/2 animate-pulse rounded-lg bg-stone-100" />
            <div className="h-20 w-3/4 animate-pulse rounded-lg bg-stone-100" />
          </div>
        ) : chats.length === 0 ? (
          <div className="mx-auto flex h-full max-w-2xl flex-col justify-center py-10">
            <p className="text-xs font-medium text-stone-500">Companion Sanctuary</p>
            <h2 className="mt-2 font-display text-3xl font-normal tracking-tight text-[#1F2933] [text-wrap:balance]">
              Hello {userName.split(" ")[0]}. What is on your mind today?
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-stone-600">
              Take your time. Share a thought, vent about a heavy afternoon, or talk through what
              you need right now. Sucoi responds in whatever language feels most natural to you.
            </p>

            <div className="mt-8 space-y-2.5">
              <p className="text-xs font-medium text-stone-500">Gentle ways to begin</p>
              <div className="grid grid-cols-1 gap-2.5">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void onSend(prompt)}
                    disabled={sending}
                    className="rounded-lg border border-stone-200 bg-[#FAF9F6] px-4 py-3 text-left text-sm text-[#1F2933] transition-colors hover:border-[#2D5A43]/40 hover:bg-[#F2F6F3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2D5A43]"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-3xl space-y-7">
            {chats.map((turn) => {
              const showHelplineBar =
                turn.isCrisis ||
                turn.botReply.includes("14416") ||
                turn.botReply.includes("1800-599-0019");

              return (
                <article key={turn._id} className="group space-y-4">
                  {/* User message */}
                  <div className="flex justify-end">
                    <div className="max-w-[82%] rounded-2xl rounded-br-sm bg-[#2D5A43] px-4 py-3 text-sm leading-relaxed text-white">
                      <p className="whitespace-pre-wrap">{turn.userMessage}</p>
                    </div>
                  </div>

                  {/* Sucoi reply */}
                  <div className="flex flex-col items-start">
                    <div className="flex w-full items-center justify-between gap-4 pb-1.5">
                      <div className="flex items-center gap-2 text-xs text-stone-500">
                        <span className="font-medium text-[#2D5A43]">Sucoi</span>
                        {turn.createdAt && (
                          <>
                            <span aria-hidden="true">·</span>
                            <time className="font-mono tabular-nums">
                              {formatTime(turn.createdAt)}
                            </time>
                          </>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => void onDelete(turn._id)}
                        aria-label="Remove this conversation turn"
                        className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs text-stone-400 opacity-0 transition-opacity hover:bg-stone-100 hover:text-stone-700 focus-visible:opacity-100 group-hover:opacity-100"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>

                    <div className="max-w-[88%] rounded-2xl rounded-tl-sm border border-stone-200/80 bg-[#FAF9F6] px-4 py-3.5 text-sm leading-relaxed text-[#1F2933]">
                      <p className="whitespace-pre-wrap">{turn.botReply}</p>

                      {showHelplineBar && (
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 pt-3">
                          <span className="text-xs font-medium text-[#842A39]">
                            Free 24x7 support in India: Tele-MANAS 14416 · Emergency 112
                          </span>
                          <button
                            type="button"
                            onClick={onOpenSupport}
                            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-[#842A39]/30 bg-white px-3 py-1.5 text-xs font-medium text-[#842A39] hover:bg-[#FBF2F3]"
                          >
                            <PhoneCall className="h-3.5 w-3.5" />
                            <span>View all helplines</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}

            {sending && (
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-[#2D5A43]">Sucoi</p>
                <div className="inline-block rounded-2xl rounded-tl-sm border border-stone-200/80 bg-[#FAF9F6] px-4 py-3 text-sm text-stone-500">
                  Listening and gathering a thoughtful reply...
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>
        )}
      </div>

      {/* Error banner */}
      {error && (
        <div
          role="alert"
          className="mx-6 mb-3 rounded-lg border border-[#C65D6D]/30 bg-[#FBF2F3] px-4 py-2.5 text-sm text-[#842A39] sm:mx-10"
        >
          {error}
        </div>
      )}

      {/* Composer Footer */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-stone-200/80 bg-[#FAF9F6]/60 px-6 py-4 sm:px-10"
      >
        <div className="mx-auto max-w-3xl">
          <div className="flex items-end gap-3 rounded-xl border border-stone-300 bg-white p-2 focus-within:border-[#2D5A43] focus-within:ring-2 focus-within:ring-[#2D5A43]/15">
            <label htmlFor="chat-composer" className="sr-only">
              Message Sucoi
            </label>
            <textarea
              id="chat-composer"
              rows={2}
              maxLength={2000}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Write whatever you're carrying right now... (Enter to send)"
              className="max-h-36 flex-1 resize-none bg-transparent px-2.5 py-1.5 text-sm leading-relaxed text-[#1F2933] placeholder:text-stone-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!draft.trim() || sending}
              aria-label="Send message"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#2D5A43] text-white transition-colors hover:bg-[#234735] disabled:bg-stone-200 disabled:text-stone-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2D5A43]"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
            <span>Sucoi is an AI companion, not a substitute for professional care.</span>
            <button
              type="button"
              onClick={onOpenSupport}
              className="whitespace-nowrap font-medium text-[#2D5A43] underline-offset-4 hover:underline"
            >
              24x7 Helplines &amp; Grounding
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
