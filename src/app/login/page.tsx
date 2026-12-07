"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase";

type AuthMode = "signin" | "signup";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      router.replace("/");
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active && data.session) {
        router.replace("/");
      }
    });

    return () => {
      active = false;
    };
  }, [router]);

  if (!isSupabaseConfigured) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    setError(null);
    setSubmitting(true);

    try {
      const result =
        mode === "signin"
          ? await supabase.auth.signInWithPassword({
              email: email.trim(),
              password,
            })
          : await supabase.auth.signUp({
              email: email.trim(),
              password,
            });

      if (result.error) {
        setError(result.error.message);
        setSubmitting(false);
        return;
      }

      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
      setSubmitting(false);
    }
  }

  const isSignIn = mode === "signin";

  return (
    <section className="panel login-panel">
      <p className="eyebrow">ACCOUNT</p>
      <h1>{isSignIn ? "Sign in." : "Create your account."}</h1>

      <form className="field-stack" onSubmit={handleSubmit}>
        <label className="field-label">
          Email
          <input
            type="email"
            className="field-input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            required
          />
        </label>

        <label className="field-label">
          Password
          <input
            type="password"
            className="field-input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            autoComplete={isSignIn ? "current-password" : "new-password"}
            required
          />
        </label>

        <button
          type="submit"
          className="primary-button full"
          disabled={submitting}
        >
          {submitting
            ? isSignIn
              ? "Signing in…"
              : "Creating account…"
            : isSignIn
              ? "Sign in"
              : "Create account"}
        </button>

        {error && <p className="auth-error">{error}</p>}
      </form>

      <div className="auth-footer">
        <button
          type="button"
          className="text-link"
          onClick={() => {
            setMode(isSignIn ? "signup" : "signin");
            setError(null);
          }}
        >
          {isSignIn
            ? "New here? Create an account"
            : "Have an account? Sign in"}
        </button>

        <Link className="text-link muted" href="/">
          Continue without an account
        </Link>
      </div>
    </section>
  );
}
