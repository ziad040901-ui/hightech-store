"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import { useAuth } from "@/lib/auth-client";

export default function AccountPage() {
  return (
    <ProtectedRoute>
      <AccountContent />
    </ProtectedRoute>
  );
}

function AccountContent() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-transparent px-4 py-10 lg:py-14">
      <div className="container mx-auto">
        <section className="lux-panel mx-auto max-w-4xl rounded-[2.5rem] p-8 lg:p-10">
          <p className="lux-kicker">Client area</p>
          <h1 className="mt-4 text-4xl font-semibold text-white">Mon compte</h1>
          <p className="mt-4 max-w-2xl text-slate-300">
            Vous etes connecte. Votre session est conservee apres refresh grace au cookie NextAuth et au snapshot local.
          </p>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <div className="rounded-[1.6rem] border border-white/10 bg-white/5 p-5">
              <p className="text-xs uppercase tracking-[0.28em] text-slate-400">Nom</p>
              <p className="mt-3 text-lg font-semibold text-white">{user?.name || "Client HighTECH"}</p>
            </div>
            <div className="rounded-[1.6rem] border border-white/10 bg-white/5 p-5">
              <p className="text-xs uppercase tracking-[0.28em] text-slate-400">Email</p>
              <p className="mt-3 text-lg font-semibold text-white">{user?.email || "Email indisponible"}</p>
            </div>
          </div>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/cart"
              className="inline-flex items-center justify-center rounded-full border border-emerald-300/30 bg-emerald-500/16 px-6 py-4 text-sm font-semibold text-emerald-50 transition hover:bg-emerald-400/24"
            >
              Voir mon panier
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center rounded-full border border-red-300/25 bg-red-500/12 px-6 py-4 text-sm font-semibold text-red-50 transition hover:bg-red-500/20"
            >
              Se deconnecter
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
