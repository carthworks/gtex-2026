"use client";

import { Eye, EyeOff, Globe, Lock, LogIn, ShieldCheck, User } from "lucide-react";
import { useState } from "react";

export interface StaticAccount {
  username: string;
  email: string;
  password: string;
  displayName: string;
}

/** Static credentials — edit these directly as needed */
export const STATIC_ACCOUNTS: StaticAccount[] = [
  {
    username: "admin",
    email: "",
    password: "globalconnect@2027",
    displayName: "GlobalConnect Marketing Team"

  },
];

interface LoginModalProps {
  onSuccess: (user: { displayName: string; identifier: string }) => void;
}

export function LoginModal({ onSuccess }: LoginModalProps) {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    const normalized = identifier.trim().toLowerCase();
    const matched = STATIC_ACCOUNTS.find(
      (acc) =>
        (acc.username.toLowerCase() === normalized ||
          acc.email.toLowerCase() === normalized) &&
        acc.password === password
    );

    if (!matched) {
      setError("Invalid username/email or password. Please try again.");
      setSubmitting(false);
      return;
    }

    const sessionUser = {
      displayName: matched.displayName,
      identifier: matched.email,
    };

    try {
      sessionStorage.setItem(
        "globalconnect_auth_user",
        JSON.stringify(sessionUser)
      );
    } catch {
      // ignore storage errors
    }

    onSuccess(sessionUser);
    setSubmitting(false);
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-modal-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl">
        {/* Header Banner */}
        <div className="bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 px-6 py-6 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 backdrop-blur-xs">
              <Globe className="h-6 w-6 text-white" />
            </div>
            <div>
              <h2
                id="login-modal-title"
                className="text-lg font-bold tracking-tight"
              >
                GlobalConnect Access
              </h2>
              <p className="text-xs text-indigo-100">
                Sign in to explore the global directory &amp; outreach hub
              </p>
            </div>
          </div>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Username or Email
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                required
                autoFocus
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="admin or admin@globalconnect.io"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-10 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" />
            {submitting ? "Signing in..." : "Sign In"}
          </button>

          <div className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
              <ShieldCheck className="h-3.5 w-3.5 text-indigo-500" />
              Static Access
            </span>
            <span>
              User: <strong className="text-slate-700">admin</strong> · Pass:{" "}
              <strong className="text-slate-700">admin123</strong>
            </span>
          </div>
        </form>
      </div>
    </div>
  );
}
