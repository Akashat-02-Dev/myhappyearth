// src/app/admin/page.tsx
"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import AdminDashboard from "@/components/admin/AdminDashboard";
import { Lock, ShieldCheck, Eye, EyeOff, ArrowLeft } from "lucide-react";

export default function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [adminUser, setAdminUser] = useState<string>("admin");
  const [isChecking, setIsChecking] = useState(true);
  const [isConfigured, setIsConfigured] = useState(true);

  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/auth/session", { credentials: "include" })
      .then((res) => res.json())
      .then((data) => {
        setIsConfigured(Boolean(data.configured));
        if (data.authenticated) {
          setIsAuthenticated(true);
          if (data.username) setAdminUser(data.username);
        }
      })
      .catch(() => {})
      .finally(() => setIsChecking(false));
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ username: userId, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Invalid credentials. Access Denied.");
        return;
      }

      setAdminUser(data.username || userId);
      setIsAuthenticated(true);
      setPassword("");
    } catch {
      setError("Network error while verifying credentials.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/auth/logout", {
        method: "POST",
        credentials: "include",
      });
    } finally {
      setIsAuthenticated(false);
      setUserId("");
      setPassword("");
    }
  };

  if (isChecking) {
    return (
      <div className="min-h-screen bg-[#F9F8F4] flex items-center justify-center text-sm font-semibold text-[#1C3A2F]">
        Verifying secure admin session...
      </div>
    );
  }

  if (isAuthenticated) {
    return <AdminDashboard adminUsername={adminUser} onLogout={handleLogout} />;
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F9F8F4] text-[#1C3A2F] p-6">
      <div className="w-full max-w-md mb-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1C3A2F]/70 hover:text-[#C85A32] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Storefront
        </Link>
      </div>

      <div className="bg-white w-full max-w-md p-8 sm:p-10 rounded-3xl shadow-xl border border-[#1C3A2F]/10 space-y-6">
        <div className="flex flex-col items-center text-center">
          <div className="w-14 h-14 bg-[#E4EFE9] text-[#1C3A2F] rounded-2xl flex items-center justify-center mb-4">
            <Lock className="w-7 h-7" />
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E4EFE9]/75 text-[11px] font-bold uppercase tracking-wider text-[#1C3A2F] mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            Server-Signed HttpOnly Auth
          </span>
          <h1 className="text-3xl font-extrabold text-[#1C3A2F]">
            Admin Portal
          </h1>
          <p className="text-sm text-[#1C3A2F]/70 mt-1">
            Restricted access for My Happy Earth operations.
          </p>
        </div>

        {!isConfigured && (
          <div className="p-4 rounded-2xl bg-[#D97706]/10 border border-[#D97706]/30 text-xs text-[#92400E] leading-relaxed">
            <strong>Setup required:</strong> Configure{" "}
            <code className="font-mono">ADMIN_USERNAME</code>,{" "}
            <code className="font-mono">ADMIN_PASSWORD</code>, and{" "}
            <code className="font-mono">ADMIN_SESSION_SECRET</code> in server{" "}
            <code className="font-mono">.env.local</code> to enable admin sign-in.
          </div>
        )}

        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          {error && (
            <div className="bg-red-50 text-red-700 p-3.5 rounded-2xl text-xs font-semibold border border-red-200 text-center">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#1C3A2F]/70 mb-1.5">
              Admin ID
            </label>
            <input
              type="text"
              autoComplete="username"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              className="w-full px-4 py-3 bg-[#F9F8F4] border border-[#1C3A2F]/15 rounded-2xl text-sm focus:border-[#1C3A2F] focus:bg-white outline-none transition"
              placeholder="Enter Admin ID"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#1C3A2F]/70 mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 pr-11 bg-[#F9F8F4] border border-[#1C3A2F]/15 rounded-2xl text-sm focus:border-[#1C3A2F] focus:bg-white outline-none transition"
                placeholder="••••••••••••"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#1C3A2F]/55 hover:text-[#1C3A2F] cursor-pointer"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || !isConfigured}
            className="w-full bg-[#C85A32] hover:bg-[#B04A25] disabled:opacity-50 text-white py-3.5 rounded-full font-bold text-sm transition shadow-md mt-2 cursor-pointer"
          >
            {submitting ? "Verifying..." : "Sign In Securely"}
          </button>
        </form>
      </div>
    </div>
  );
}
