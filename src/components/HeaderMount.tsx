"use client";

import dynamic from "next/dynamic";

const SiteHeader = dynamic(() => import("./SiteHeader"), {
  ssr: false,
  loading: () => (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#040b16]/80 backdrop-blur-2xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-4 lg:px-6">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.06] text-sm font-semibold tracking-[0.35em] text-sky-200">
            HT
          </div>
          <div>
            <p className="font-serif text-2xl tracking-tight text-white">HighTECH</p>
            <p className="text-[0.68rem] uppercase tracking-[0.34em] text-slate-400">
              Curated luxury tech
            </p>
          </div>
        </div>
        <a
          href="/login"
          className="inline-flex min-w-[10.5rem] items-center justify-center rounded-full border border-cyan-300/35 bg-cyan-500/20 px-5 py-3 text-sm font-semibold text-cyan-50"
        >
          Client area
        </a>
      </div>
    </header>
  ),
});

export default function HeaderMount() {
  return <SiteHeader />;
}
