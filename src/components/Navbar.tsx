"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, X, User } from "lucide-react";
import { useAuth } from "@/lib/auth-client";

const Cart = dynamic(() => import("./Cart"), {
  ssr: false,
  loading: () => null,
});

const navItems = [
  { href: "/", label: "Accueil" },
  { href: "/products", label: "Produits" },
  { href: "/contact", label: "Contact" },
];

const authButtonClass =
  "inline-flex min-w-[10.5rem] items-center justify-center gap-2 rounded-full border border-cyan-300/35 bg-cyan-500/20 px-5 py-3 text-sm font-semibold text-cyan-50 shadow-[0_12px_30px_rgba(8,145,178,0.18)] transition duration-300 hover:-translate-y-0.5 hover:border-cyan-200/50 hover:bg-cyan-400/28";

const logoutButtonClass =
  "inline-flex min-w-[9.5rem] items-center justify-center gap-2 rounded-full border border-red-300/25 bg-red-500/14 px-4 py-3 text-sm font-semibold text-red-50 transition hover:bg-red-500/24";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, logout, user } = useAuth();
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const activePathname = mounted ? pathname : "";

  const linkStyle = (path: string) =>
    activePathname === path
      ? "bg-white/[0.12] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
      : "text-slate-300 hover:bg-white/[0.08] hover:text-white";

  const cartPlaceholder = (
    <div
      aria-hidden="true"
      className="h-12 w-12 rounded-full border border-white/10 bg-white/5"
    />
  );

  const handleLogout = async () => {
    await logout();
    setOpen(false);
    router.push("/login");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#040b16]/80 backdrop-blur-2xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-4 lg:px-6">
        <div className="flex items-center gap-4 lg:gap-8">
          <Link href="/" className="group flex items-center gap-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.06] text-sm font-semibold tracking-[0.35em] text-sky-200 transition duration-300 group-hover:border-sky-400/40 group-hover:bg-sky-400/10">
              HT
            </span>
            <span className="flex flex-col">
              <span className="font-serif text-2xl tracking-tight text-white">HighTECH</span>
              <span className="text-[0.68rem] uppercase tracking-[0.34em] text-slate-400">
                Curated luxury tech
              </span>
            </span>
          </Link>

          <nav className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/5 p-2 lg:flex">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-full px-5 py-2.5 text-sm font-medium transition-all duration-300 ${linkStyle(item.href)}`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="hidden xl:block">
          <p className="text-xs uppercase tracking-[0.34em] text-slate-500">
            Worldwide concierge shipping
          </p>
        </div>

        <div className="flex items-center gap-3">
          {mounted && isAuthenticated ? (
            <div className="flex items-center gap-2">
              <Link
                href="/account"
                className={authButtonClass}
              >
                <User size={17} />
                Mon compte
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className={logoutButtonClass}
              >
                <LogOut size={17} />
                Se deconnecter
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className={authButtonClass}
            >
              <User size={17} />
              Client area
            </Link>
          )}

          <div className="hidden sm:block">
            {mounted ? <Cart /> : cartPlaceholder}
          </div>

          <button
            type="button"
            className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-100 transition hover:bg-white/10 md:hidden"
            onClick={() => setOpen(!open)}
            aria-label="Ouvrir le menu"
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {mounted && open && (
        <div className="border-t border-white/10 px-4 pb-4 md:hidden">
          <div className="mx-auto mt-4 max-w-7xl rounded-[2rem] border border-white/10 bg-[#071321]/95 p-4 shadow-[0_28px_70px_rgba(2,6,23,0.5)]">
            <nav className="flex flex-col gap-2">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-2xl px-4 py-3 text-sm font-medium transition ${linkStyle(item.href)}`}
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </Link>
              ))}
              {isAuthenticated ? (
                <>
                  <Link
                    href="/account"
                    className="mt-2 flex items-center justify-center rounded-2xl border border-cyan-300/35 bg-cyan-500/20 px-4 py-3 text-sm font-semibold text-cyan-50 transition hover:bg-cyan-400/28"
                    onClick={() => setOpen(false)}
                  >
                    Mon compte{user?.name ? ` - ${user.name}` : ""}
                  </Link>
                  <button
                    type="button"
                    className="flex items-center justify-center rounded-2xl border border-red-300/25 bg-red-500/14 px-4 py-3 text-sm font-semibold text-red-50 transition hover:bg-red-500/24"
                    onClick={handleLogout}
                  >
                    Se deconnecter
                  </button>
                </>
              ) : (
                <Link
                  href="/login"
                  className="mt-2 flex items-center justify-center rounded-2xl border border-cyan-300/35 bg-cyan-500/20 px-4 py-3 text-sm font-semibold text-cyan-50 transition hover:bg-cyan-400/28"
                  onClick={() => setOpen(false)}
                >
                  Se connecter
                </Link>
              )}
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
