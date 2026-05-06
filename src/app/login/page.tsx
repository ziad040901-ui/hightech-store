"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, Mail, Lock } from "lucide-react";
import { trackLogin } from "@/lib/analytics-client";
import { useAuth } from "@/lib/auth-client";

export default function Login() {
  return (
    <Suspense fallback={<LoginShell />}>
      <LoginContent />
    </Suspense>
  );
}

function LoginShell() {
  return (
    <div className="min-h-screen bg-transparent px-4 py-10 lg:py-14">
      <div className="container mx-auto">
        <div className="mx-auto h-[36rem] max-w-5xl animate-pulse rounded-[2.5rem] border border-white/10 bg-white/5" />
      </div>
    </div>
  );
}

function LoginContent() {
  const { isAuthenticated, isLoading: authLoading, login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/account";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const result = await login(email, password);

      if (!result.ok) {
        setError(result.error || "Email ou mot de passe incorrect");
      } else {
        trackLogin("credentials");
        router.push(callbackUrl);
        router.refresh();
      }
    } catch {
      setError("Une erreur est survenue");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      router.replace(callbackUrl);
    }
  }, [authLoading, callbackUrl, isAuthenticated, router]);

  return (
    <div className="min-h-screen bg-transparent px-4 py-10 lg:py-14">
      <div className="container mx-auto">
        <div className="mx-auto max-w-5xl">
          <div className="lux-panel grid overflow-hidden rounded-[2.5rem] lg:grid-cols-[0.9fr_1.1fr]">
            <div className="border-b border-white/10 p-8 lg:border-b-0 lg:border-r lg:p-10">
              <p className="lux-kicker">Client access</p>
              <h1 className="mt-4 text-4xl font-semibold text-white">Connexion a votre compte</h1>
              <p className="mt-4 max-w-md text-base leading-8 text-slate-300">
                Retrouvez vos commandes, votre panier et votre parcours premium sans modifier la logique d&apos;authentification existante.
              </p>

              <div className="mt-10 space-y-4">
                <div className="rounded-[1.6rem] border border-white/10 bg-white/5 p-5">
                  <p className="text-xs uppercase tracking-[0.28em] text-slate-400">Secure login</p>
                  <p className="mt-3 text-lg font-semibold text-white">Experience compte plus premium</p>
                </div>
                <div className="rounded-[1.6rem] border border-white/10 bg-white/5 p-5">
                  <p className="text-xs uppercase tracking-[0.28em] text-slate-400">Analytics</p>
                  <p className="mt-3 text-lg font-semibold text-white">Evenement login conserve</p>
                </div>
              </div>
            </div>

            <div className="p-8 lg:p-10">
              <p className="text-sm text-slate-400">
                Ou{" "}
                <Link href="/register" className="font-semibold text-sky-200 transition hover:text-white">
                  creez un nouveau compte
                </Link>
              </p>

              <form onSubmit={handleSubmit} className="mt-8 space-y-5">
                {error && (
                  <div className="rounded-[1.2rem] border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-red-100">
                    {error}
                  </div>
                )}

                <div>
                  <label htmlFor="email" className="mb-2 block text-sm font-medium text-slate-300">
                    Adresse email
                  </label>
                  <div className="flex items-center rounded-[1.1rem] border border-white/10 bg-[#030915] px-4">
                    <Mail size={18} className="text-slate-500" />
                    <input
                      id="email"
                      name="email"
                      type="email"
                      className="w-full bg-transparent px-3 py-4 text-white placeholder:text-slate-500 focus:outline-none"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="votre@email.com"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="password" className="mb-2 block text-sm font-medium text-slate-300">
                    Mot de passe
                  </label>
                  <div className="flex items-center rounded-[1.1rem] border border-white/10 bg-[#030915] px-4">
                    <Lock size={18} className="text-slate-500" />
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      className="w-full bg-transparent px-3 py-4 text-white placeholder:text-slate-500 focus:outline-none"
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="********"
                    />
                    <button
                      type="button"
                      className="text-slate-400 transition hover:text-white"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-3 text-sm text-slate-400 sm:flex-row sm:items-center sm:justify-between">
                  <label className="inline-flex items-center gap-2">
                    <input
                      id="remember-me"
                      name="remember-me"
                      type="checkbox"
                      className="h-4 w-4 rounded border-white/20 bg-transparent"
                    />
                    <span>Se souvenir de moi</span>
                  </label>

                  <Link href="/forgot-password" className="transition hover:text-sky-200">
                    Mot de passe oublie ?
                  </Link>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full rounded-full bg-white px-6 py-4 font-semibold text-slate-950 transition hover:bg-slate-100 disabled:opacity-60"
                >
                  {isLoading ? "Connexion..." : "Se connecter"}
                </button>
              </form>

              <p className="mt-6 text-center text-sm text-slate-500">
                Pour la demonstration, utilisez n&apos;importe quelle adresse email et mot de passe.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
