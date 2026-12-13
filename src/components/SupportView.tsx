import React, { useEffect, useState } from "react";
import { Pause, PhoneCall, Play, RotateCcw } from "lucide-react";

const PHASES = [
  { label: "Breathe in gently", seconds: 4, scale: 1.18 },
  { label: "Hold softly", seconds: 4, scale: 1.18 },
  { label: "Exhale slowly", seconds: 6, scale: 0.86 },
] as const;

const INDIA_HELPLINES = [
  {
    name: "Tele-MANAS (Government of India)",
    numbers: ["14416", "1800-891-4416"],
    availability: "Free · 24x7 · Multiple Indian languages",
    description:
      "Confidential mental health counselling and guidance staffed by trained counsellors across India.",
  },
  {
    name: "KIRAN Mental Health Helpline",
    numbers: ["1800-599-0019"],
    availability: "Free · 24x7 · 13 languages",
    description:
      "National helpline for anxiety, depression, distress, and immediate emotional support.",
  },
  {
    name: "National Emergency Response",
    numbers: ["112"],
    availability: "24x7 · Immediate danger",
    description:
      "If you or someone near you is in immediate physical danger, please call 112 or go to the nearest hospital.",
  },
];

export const SupportView: React.FC = () => {
  const [running, setRunning] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [remaining, setRemaining] = useState<number>(PHASES[0].seconds);
  const [cycles, setCycles] = useState(0);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev > 1) return prev - 1;
        const nextIdx = (phaseIdx + 1) % PHASES.length;
        setPhaseIdx(nextIdx);
        if (nextIdx === 0) {
          setCycles((c) => c + 1);
        }
        return PHASES[nextIdx].seconds;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, phaseIdx]);

  const handleReset = () => {
    setRunning(false);
    setPhaseIdx(0);
    setRemaining(PHASES[0].seconds);
    setCycles(0);
  };

  const currentPhase = PHASES[phaseIdx];

  return (
    <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
      {/* Grounding 4-4-6 Breathing Exercise */}
      <section className="flex flex-col justify-between rounded-xl border border-stone-200/90 bg-white p-6 lg:col-span-5">
        <div>
          <p className="text-xs font-medium text-stone-500">Immediate Grounding</p>
          <h2 className="mt-1 font-display text-2xl font-medium tracking-tight text-[#1F2933]">
            4-4-6 Calm Breathing
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-stone-600">
            A longer exhale signals your nervous system to settle. Follow the rhythm for three slow
            rounds.
          </p>
        </div>

        <div className="my-8 flex flex-col items-center justify-center py-6">
          <div className="relative flex h-44 w-44 items-center justify-center">
            <div
              className="absolute inset-0 rounded-full bg-[#2D5A43]/12 transition-transform duration-1000 ease-in-out"
              style={{
                transform: running ? `scale(${currentPhase.scale})` : "scale(0.95)",
              }}
            />
            <div
              className="relative flex h-32 w-32 flex-col items-center justify-center rounded-full border border-[#2D5A43]/25 bg-[#F4F8F5] text-center transition-transform duration-1000 ease-in-out"
              style={{
                transform: running ? `scale(${currentPhase.scale * 0.94})` : "scale(1)",
              }}
            >
              <span className="font-mono text-3xl font-medium tabular-nums text-[#2D5A43]">
                {remaining}s
              </span>
              <span className="mt-1 px-2 text-xs font-medium text-stone-600">
                {running ? currentPhase.label : "Ready"}
              </span>
            </div>
          </div>

          <p className="mt-6 text-xs text-stone-500">
            Completed rounds:{" "}
            <span className="font-mono tabular-nums text-[#1F2933]">{cycles}</span>
          </p>
        </div>

        <div className="flex items-center gap-3 border-t border-stone-200 pt-5">
          <button
            type="button"
            onClick={() => setRunning((v) => !v)}
            className="inline-flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#2D5A43] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#234735]"
          >
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            <span>{running ? "Pause" : "Start breathing"}</span>
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reset</span>
          </button>
        </div>
      </section>

      {/* 24x7 Helplines */}
      <section className="flex flex-col justify-between rounded-xl border border-stone-200/90 bg-white p-6 lg:col-span-7">
        <div>
          <p className="text-xs font-medium text-stone-500">Human Support in India</p>
          <h2 className="mt-1 font-display text-2xl font-medium tracking-tight text-[#1F2933]">
            24x7 Mental Health Helplines
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-stone-600">
            You do not have to carry heavy moments alone. If things feel overwhelming, speaking with
            a trained human counsellor or someone you trust can make an immediate difference.
          </p>

          <div className="mt-6 divide-y divide-stone-200/80 border-t border-stone-200/80">
            {INDIA_HELPLINES.map((line) => (
              <div key={line.name} className="py-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="max-w-lg">
                    <h3 className="text-base font-semibold text-[#1F2933]">{line.name}</h3>
                    <p className="mt-0.5 text-xs text-stone-500">{line.availability}</p>
                    <p className="mt-2 text-sm leading-relaxed text-stone-600">
                      {line.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {line.numbers.map((num) => (
                      <a
                        key={num}
                        href={`tel:${num.replace(/[^0-9+]/g, "")}`}
                        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#2D5A43]/30 bg-[#F2F6F3] px-3.5 py-2 font-mono text-sm font-medium tabular-nums text-[#2D5A43] transition-colors hover:bg-[#2D5A43] hover:text-white"
                      >
                        <PhoneCall className="h-3.5 w-3.5" />
                        <span>{num}</span>
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="mt-4 border-t border-stone-200 pt-4 text-xs leading-relaxed text-stone-500">
          Sucoi is an AI wellness companion and is not a substitute for medical diagnosis, therapy,
          or emergency care. Confirm regional helpline availability if calling from outside India.
        </p>
      </section>
    </div>
  );
};
