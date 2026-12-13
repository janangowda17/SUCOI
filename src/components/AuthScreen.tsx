import React, { useState } from "react";
import { ArrowRight, Eye, EyeOff, KeyRound, Leaf, ShieldCheck } from "lucide-react";
import { ApiError, resetPassword, signIn, signUp, verifySecurityQuestion } from "../api";
import { SECURITY_QUESTIONS } from "../types";
import type { UserProfile } from "../types";

interface AuthScreenProps {
  onAuthenticated: (token: string, user: UserProfile) => void;
}

type AuthMode = "signin" | "signup" | "reset";

export const AuthScreen: React.FC<AuthScreenProps> = ({ onAuthenticated }) => {
  const [mode, setMode] = useState<AuthMode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [securityQuestion, setSecurityQuestion] = useState<string>(SECURITY_QUESTIONS[0]);
  const [securityAnswer, setSecurityAnswer] = useState("");

  // Reset password 2-step state
  const [resetQuestion, setResetQuestion] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError(null);
    setNotice(null);
    setResetQuestion(null);
    setSecurityAnswer("");
    setNewPassword("");
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const res = await signIn({ email, password });
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not sign in right now.");
    } finally {
      setBusy(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const res = await signUp({
        name,
        email,
        password,
        securityQuestion,
        securityAnswer,
      });
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create account.");
    } finally {
      setBusy(false);
    }
  };

  const handleFetchQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const res = await verifySecurityQuestion(email);
      setResetQuestion(res.securityQuestion);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not look up security question.");
    } finally {
      setBusy(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const res = await resetPassword({ email, securityAnswer, newPassword });
      setMode("signin");
      setPassword("");
      setResetQuestion(null);
      setSecurityAnswer("");
      setNewPassword("");
      setNotice(res.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not reset password.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#1F2933]">
      <div className="mx-auto grid min-h-screen max-w-[1440px] grid-cols-1 items-stretch lg:grid-cols-12">
        {/* Left Editorial Botanical Panel */}
        <section className="relative flex flex-col justify-between overflow-hidden bg-[#23382D] p-8 text-[#F7F7F5] sm:p-12 lg:col-span-6 lg:p-16">
          {!imgFailed ? (
            <img
              src="/src/assets/images/sucoi_sanctuary_botanical_1797164653055.jpg"
              alt="Sunlit green sapling in a stoneware pot beside a quiet window"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="absolute inset-0 h-full w-full object-cover object-center opacity-55"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#23382D] via-[#2D4D3C] to-[#1A2A22]" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#16241D]/90 via-[#1B2F25]/55 to-[#1B2F25]/45" />

          <div className="relative z-10 flex items-center gap-2.5">
            <Leaf className="h-5 w-5 text-[#B7D6C4]" aria-hidden="true" />
            <span className="font-display text-2xl font-medium tracking-tight text-white">
              Sucoi
            </span>
          </div>

          <div className="relative z-10 my-12 max-w-lg lg:my-0">
            <h1 className="font-display text-4xl font-normal leading-[1.15] tracking-tight text-white [text-wrap:balance] sm:text-5xl">
              A quiet space to reflect, notice your mood, and grow each week.
            </h1>
            <p className="mt-5 text-base leading-relaxed text-stone-200/95">
              Talk openly with a calm AI companion, check in with how you feel today, and watch your
              weekly tree flourish one small habit at a time.
            </p>

            <div className="mt-8 grid grid-cols-3 gap-6 border-t border-white/15 pt-6 text-sm text-stone-200">
              <div>
                <p className="font-medium text-white">Empathetic chat</p>
                <p className="mt-1 text-xs leading-relaxed text-stone-300">
                  Private conversations with context across recent turns.
                </p>
              </div>
              <div>
                <p className="font-medium text-white">Weekly tree</p>
                <p className="mt-1 text-xs leading-relaxed text-stone-300">
                  Six growth stages tied directly to your Mon–Sun goals.
                </p>
              </div>
              <div>
                <p className="font-medium text-white">Mood rhythm</p>
                <p className="mt-1 text-xs leading-relaxed text-stone-300">
                  Gentle daily check-ins and personal reflections.
                </p>
              </div>
            </div>
          </div>

          <div className="relative z-10 border-t border-white/15 pt-5 text-xs leading-relaxed text-stone-300">
            Sucoi is an AI wellness companion, not a doctor or therapist. Need immediate support in
            India? Call Tele-MANAS at <span className="font-mono text-white">14416</span> or
            emergency services at <span className="font-mono text-white">112</span>.
          </div>
        </section>

        {/* Right Authentication Form Panel */}
        <section className="flex flex-col justify-center bg-[#F7F7F5] px-6 py-12 sm:px-12 lg:col-span-6 lg:px-20">
          <div className="mx-auto w-full max-w-md">
            {/* Mode Switcher */}
            <div className="mb-8 flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-100/80 p-1">
              <button
                type="button"
                onClick={() => switchMode("signin")}
                className={`flex-1 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2D5A43] ${
                  mode === "signin"
                    ? "bg-white text-[#1F2933] shadow-xs"
                    : "text-stone-600 hover:text-[#1F2933]"
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => switchMode("signup")}
                className={`flex-1 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2D5A43] ${
                  mode === "signup"
                    ? "bg-white text-[#1F2933] shadow-xs"
                    : "text-stone-600 hover:text-[#1F2933]"
                }`}
              >
                Create account
              </button>
              <button
                type="button"
                onClick={() => switchMode("reset")}
                className={`flex-1 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2D5A43] ${
                  mode === "reset"
                    ? "bg-white text-[#1F2933] shadow-xs"
                    : "text-stone-600 hover:text-[#1F2933]"
                }`}
              >
                Reset
              </button>
            </div>

            <div className="rounded-xl border border-stone-200/90 bg-white p-7 sm:p-8">
              <h2 className="font-display text-2xl font-medium tracking-tight text-[#1F2933]">
                {mode === "signin" && "Welcome back"}
                {mode === "signup" && "Begin your sanctuary"}
                {mode === "reset" && "Recover your password"}
              </h2>
              <p className="mt-1.5 text-sm text-stone-600">
                {mode === "signin" && "Sign in to continue your conversations, moods, and goals."}
                {mode === "signup" &&
                  "Create a private account protected by a password and recovery question."}
                {mode === "reset" &&
                  "Answer your security question to set a new password and sign out older sessions."}
              </p>

              {error && (
                <div
                  role="alert"
                  className="mt-5 rounded-lg border border-[#C65D6D]/30 bg-[#FBF2F3] px-4 py-3 text-sm text-[#842A39]"
                >
                  {error}
                </div>
              )}

              {notice && (
                <div
                  role="status"
                  className="mt-5 rounded-lg border border-[#2D5A43]/30 bg-[#EEF5F0] px-4 py-3 text-sm text-[#224734]"
                >
                  {notice}
                </div>
              )}

              {mode === "signin" && (
                <form onSubmit={handleSignIn} className="mt-6 space-y-4">
                  <div>
                    <label htmlFor="signin-email" className="block text-sm font-medium text-stone-700">
                      Email address
                    </label>
                    <input
                      id="signin-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="mt-1.5 w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-[#1F2933] placeholder:text-stone-400 focus:border-[#2D5A43] focus:outline-none focus:ring-2 focus:ring-[#2D5A43]/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="signin-password"
                      className="block text-sm font-medium text-stone-700"
                    >
                      Password
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        id="signin-password"
                        type={showPassword ? "text" : "password"}
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="At least 8 characters"
                        className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 pr-11 text-sm text-[#1F2933] placeholder:text-stone-400 focus:border-[#2D5A43] focus:outline-none focus:ring-2 focus:ring-[#2D5A43]/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-stone-500 hover:text-stone-800"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2D5A43] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#234735] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2D5A43]"
                  >
                    <span>{busy ? "Signing in..." : "Sign in"}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              )}

              {mode === "signup" && (
                <form onSubmit={handleSignUp} className="mt-6 space-y-4">
                  <div>
                    <label htmlFor="signup-name" className="block text-sm font-medium text-stone-700">
                      Your name
                    </label>
                    <input
                      id="signup-name"
                      type="text"
                      required
                      maxLength={60}
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="How should Sucoi greet you?"
                      className="mt-1.5 w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-[#1F2933] placeholder:text-stone-400 focus:border-[#2D5A43] focus:outline-none focus:ring-2 focus:ring-[#2D5A43]/20"
                    />
                  </div>

                  <div>
                    <label htmlFor="signup-email" className="block text-sm font-medium text-stone-700">
                      Email address
                    </label>
                    <input
                      id="signup-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="mt-1.5 w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-[#1F2933] placeholder:text-stone-400 focus:border-[#2D5A43] focus:outline-none focus:ring-2 focus:ring-[#2D5A43]/20"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="signup-password"
                      className="block text-sm font-medium text-stone-700"
                    >
                      Password (8–72 characters)
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        id="signup-password"
                        type={showPassword ? "text" : "password"}
                        required
                        minLength={8}
                        maxLength={72}
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Create a strong password"
                        className="w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 pr-11 text-sm text-[#1F2933] placeholder:text-stone-400 focus:border-[#2D5A43] focus:outline-none focus:ring-2 focus:ring-[#2D5A43]/20"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-2 text-stone-500 hover:text-stone-800"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="signup-sq" className="block text-sm font-medium text-stone-700">
                      Security question
                    </label>
                    <select
                      id="signup-sq"
                      value={securityQuestion}
                      onChange={(e) => setSecurityQuestion(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-[#1F2933] focus:border-[#2D5A43] focus:outline-none focus:ring-2 focus:ring-[#2D5A43]/20"
                    >
                      {SECURITY_QUESTIONS.map((q) => (
                        <option key={q} value={q}>
                          {q}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="signup-sa"
                      className="block text-sm font-medium text-stone-700"
                    >
                      Security answer
                    </label>
                    <input
                      id="signup-sa"
                      type="text"
                      required
                      minLength={2}
                      maxLength={100}
                      value={securityAnswer}
                      onChange={(e) => setSecurityAnswer(e.target.value)}
                      placeholder="Used only if you reset your password"
                      className="mt-1.5 w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-[#1F2933] placeholder:text-stone-400 focus:border-[#2D5A43] focus:outline-none focus:ring-2 focus:ring-[#2D5A43]/20"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2D5A43] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#234735] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2D5A43]"
                  >
                    <span>{busy ? "Creating account..." : "Create account"}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              )}

              {mode === "reset" && !resetQuestion && (
                <form onSubmit={handleFetchQuestion} className="mt-6 space-y-4">
                  <div>
                    <label htmlFor="reset-email" className="block text-sm font-medium text-stone-700">
                      Account email address
                    </label>
                    <input
                      id="reset-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="mt-1.5 w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-[#1F2933] placeholder:text-stone-400 focus:border-[#2D5A43] focus:outline-none focus:ring-2 focus:ring-[#2D5A43]/20"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2D5A43] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#234735] disabled:opacity-60"
                  >
                    <KeyRound className="h-4 w-4" />
                    <span>{busy ? "Checking..." : "Continue to security question"}</span>
                  </button>
                </form>
              )}

              {mode === "reset" && resetQuestion && (
                <form onSubmit={handleResetPassword} className="mt-6 space-y-4">
                  <div className="rounded-lg border border-stone-200 bg-stone-50 p-3.5">
                    <p className="text-xs font-medium text-stone-500">Security question</p>
                    <p className="mt-1 text-sm font-medium text-[#1F2933]">{resetQuestion}</p>
                  </div>

                  <div>
                    <label htmlFor="reset-answer" className="block text-sm font-medium text-stone-700">
                      Your answer
                    </label>
                    <input
                      id="reset-answer"
                      type="text"
                      required
                      value={securityAnswer}
                      onChange={(e) => setSecurityAnswer(e.target.value)}
                      placeholder="Enter your saved answer"
                      className="mt-1.5 w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-[#1F2933] placeholder:text-stone-400 focus:border-[#2D5A43] focus:outline-none focus:ring-2 focus:ring-[#2D5A43]/20"
                    />
                  </div>

                  <div>
                    <label htmlFor="reset-new-pw" className="block text-sm font-medium text-stone-700">
                      New password (8–72 characters)
                    </label>
                    <input
                      id="reset-new-pw"
                      type="password"
                      required
                      minLength={8}
                      maxLength={72}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Choose a new password"
                      className="mt-1.5 w-full rounded-lg border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-[#1F2933] placeholder:text-stone-400 focus:border-[#2D5A43] focus:outline-none focus:ring-2 focus:ring-[#2D5A43]/20"
                    />
                  </div>

                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setResetQuestion(null)}
                      className="rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-stone-700 hover:bg-stone-50"
                    >
                      Back
                    </button>
                    <button
                      type="submit"
                      disabled={busy}
                      className="flex-1 rounded-lg bg-[#2D5A43] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#234735] disabled:opacity-60"
                    >
                      {busy ? "Updating..." : "Update password"}
                    </button>
                  </div>
                </form>
              )}
            </div>

            <div className="mt-6 flex items-center gap-2 text-xs text-stone-500">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#2D5A43]" aria-hidden="true" />
              <span>Passwords and recovery answers are hashed with bcrypt and kept private.</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
