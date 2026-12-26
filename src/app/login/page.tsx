"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Login failed. Please check your credentials.");
        return;
      }

      const role = data.user?.role;
      if (role === "ADMIN") {
        router.push("/admin");
      } else if (role === "DOCTOR") {
        router.push("/doctor");
      } else {
        router.push("/patient");
      }
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(demoEmail: string) {
    setEmail(demoEmail);
    setPassword("DemoPass123!");
    setError(null);
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-zinc-50 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-sm border border-zinc-200">
        <div className="mb-4 flex items-center justify-between">
          <Link
            href="/"
            className="text-xs font-medium text-zinc-600 hover:text-zinc-950"
          >
            ← Landing Page
          </Link>
          <Link
            href="/"
            className="text-xs font-semibold text-zinc-900 hover:underline"
          >
            RAY Clinic
          </Link>
        </div>

        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-zinc-900">RAY Clinic</h1>
          <p className="mt-1 text-sm text-zinc-500">
            Sign in to access your portal
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-zinc-700"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="patient@rayclinic.sa"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-zinc-700"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-zinc-900 focus:outline-none"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 border border-red-200">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-zinc-900 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <div className="mt-6 border-t border-zinc-200 pt-4">
          <p className="mb-2 text-xs font-medium text-zinc-500">
            Demo accounts (Password: DemoPass123!)
          </p>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => fillDemo("patient@rayclinic.sa")}
              className="rounded-md border border-zinc-200 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Patient
            </button>
            <button
              type="button"
              onClick={() => fillDemo("dr.sara@rayclinic.sa")}
              className="rounded-md border border-zinc-200 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Doctor
            </button>
            <button
              type="button"
              onClick={() => fillDemo("admin@rayclinic.sa")}
              className="rounded-md border border-zinc-200 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100"
            >
              Admin
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}
