"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, Mail, Lock, User } from "lucide-react";
import { trackSignUp } from "@/lib/analytics-client";
import { useAuth } from "@/lib/auth-client";

export default function Register() {
  const { register } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    setSuccess("");

    if (!name.trim()) {
      setError("Le nom est requis");
      setIsLoading(false);
      return;
    }

    if (!email.trim()) {
      setError("L'email est requis");
      setIsLoading(false);
      return;
    }

    if (password.length < 6) {
      setError("Le mot de passe doit contenir au moins 6 caracteres");
      setIsLoading(false);
      return;
    }

    if (password !== confirmPassword) {
      setError("Les mots de passe ne correspondent pas");
      setIsLoading(false);
      return;
    }

    try {
      const result = await register({ name, email, password });

      if (!result.ok) {
        setError(result.error || "Erreur lors de l'inscription");
      } else {
        trackSignUp("credentials");
        setSuccess("Inscription reussie. Connexion en cours...");
        router.push("/account");
        router.refresh();
      }
    } catch {
      setError("Une erreur est survenue lors de l'inscription");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-transparent px-4 py-10 lg:py-14">
      <div className="container mx-auto">
        <div className="mx-auto max-w-5xl">
          <div className="lux-panel grid overflow-hidden rounded-[2.5rem] lg:grid-cols-[0.9fr_1.1fr]">
            <div className="border-b border-white/10 p-8 lg:border-b-0 lg:border-r lg:p-10">
              <p className="lux-kicker">Private account</p>
              <h1 className="mt-4 text-4xl font-semibold text-white">Creer un compte</h1>
              <p className="mt-4 max-w-md text-base leading-8 text-slate-300">
                Rejoignez l&apos;experience premium HighTECH avec la meme logique d&apos;inscription et le tracking analytics deja presents dans le projet.
              </p>

              <div className="mt-10 space-y-4">
                <div className="rounded-[1.6rem] border border-white/10 bg-white/5 p-5">
                  <p className="text-xs uppercase tracking-[0.28em] text-slate-400">Account setup</p>
                  <p className="mt-3 text-lg font-semibold text-white">Creation de compte plus elegante</p>
                </div>
                <div className="rounded-[1.6rem] border border-white/10 bg-white/5 p-5">
                  <p className="text-xs uppercase tracking-[0.28em] text-slate-400">Analytics</p>
                  <p className="mt-3 text-lg font-semibold text-white">Evenement sign_up preserve</p>
                </div>
              </div>
            </div>

            <div className="p-8 lg:p-10">
              <p className="text-sm text-slate-400">
                Deja inscrit ?{" "}
                <Link href="/login" className="font-semibold text-sky-200 transition hover:text-white">
                  Se connecter
                </Link>
              </p>

              <form onSubmit={handleSubmit} className="mt-8 space-y-5">
                {error && (
                  <div className="rounded-[1.2rem] border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm text-red-100">
                    {error}
                  </div>
                )}

                {success && (
                  <div className="rounded-[1.2rem] border border-emerald-400/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
                    {success}
                  </div>
                )}

                <div>
                  <label htmlFor="name" className="mb-2 block text-sm font-medium text-slate-300">
                    Nom complet
                  </label>
                  <div className="flex items-center rounded-[1.1rem] border border-white/10 bg-[#030915] px-4">
                    <User size={18} className="text-slate-500" />
                    <input
                      id="name"
                      name="name"
                      type="text"
                      className="w-full bg-transparent px-3 py-4 text-white placeholder:text-slate-500 focus:outline-none"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Votre nom"
                      disabled={isLoading}
                    />
                  </div>
                </div>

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
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="votre@email.com"
                      disabled={isLoading}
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
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 caracteres"
                      disabled={isLoading}
                    />
                    <button
                      type="button"
                      className="text-slate-400 transition hover:text-white"
                      onClick={() => setShowPassword(!showPassword)}
                      disabled={isLoading}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="confirmPassword" className="mb-2 block text-sm font-medium text-slate-300">
                    Confirmer le mot de passe
                  </label>
                  <div className="flex items-center rounded-[1.1rem] border border-white/10 bg-[#030915] px-4">
                    <Lock size={18} className="text-slate-500" />
                    <input
                      id="confirmPassword"
                      name="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      className="w-full bg-transparent px-3 py-4 text-white placeholder:text-slate-500 focus:outline-none"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirmez votre mot de passe"
                      disabled={isLoading}
                    />
                    <button
                      type="button"
                      className="text-slate-400 transition hover:text-white"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      disabled={isLoading}
                    >
                      {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full rounded-full bg-white px-6 py-4 font-semibold text-slate-950 transition hover:bg-slate-100 disabled:opacity-60"
                  disabled={isLoading}
                >
                  {isLoading ? "Inscription en cours..." : "S'inscrire"}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
