import type { Metadata } from "next";
import Link from "next/link";
import { getAnalyticsSnapshot } from "@/lib/analytics";
import { getMetricsSnapshot } from "@/lib/monitoring";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard Analytics",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AnalyticsPage() {
  const analytics = getAnalyticsSnapshot();
  const metrics = getMetricsSnapshot();

  return (
    <main className="min-h-screen bg-transparent py-10 lg:py-14">
      <div className="container mx-auto px-4">
        <div className="mx-auto max-w-7xl space-y-8">
          <section className="lux-panel overflow-hidden rounded-[2.5rem] p-8 lg:p-10">
            <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-end">
              <div>
                <p className="lux-kicker">Operations dashboard</p>
                <h1 className="mt-4 text-4xl font-semibold text-white md:text-5xl">
                  Analytics & Tracking
                </h1>
                <p className="mt-4 max-w-3xl text-slate-300">
                  Vue interne du pipeline analytics first-party, des conversions e-commerce, des Core Web Vitals et des experiments A/B integres au projet.
                </p>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <Link
                    href="/analytics/lab"
                    className="inline-flex items-center justify-center rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-950 transition hover:bg-slate-100"
                  >
                    Ouvrir l&apos;atelier analytics
                  </Link>
                  <Link
                    href="/products-experiment/1"
                    className="inline-flex items-center justify-center rounded-full border border-white/10 bg-white/5 px-6 py-3 text-sm font-semibold text-white transition hover:border-sky-400/40 hover:bg-white/10"
                  >
                    Tester l&apos;experience produit 70/30
                  </Link>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-[1.8rem] border border-white/10 bg-white/5 p-5">
                  <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Events</p>
                  <p className="mt-3 text-4xl font-semibold text-white">{analytics.totals.events}</p>
                </div>
                <div className="rounded-[1.8rem] border border-white/10 bg-white/5 p-5">
                  <p className="text-xs uppercase tracking-[0.24em] text-slate-400">LCP moyen</p>
                  <p className="mt-3 text-4xl font-semibold text-white">
                    {metrics.webVitals.summaries.find((entry) => entry.name === "LCP")?.average || 0}
                    ms
                  </p>
                </div>
                <div className="rounded-[1.8rem] border border-white/10 bg-white/5 p-5">
                  <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Client</p>
                  <p className="mt-3 text-4xl font-semibold text-white">{analytics.totals.sources.client}</p>
                </div>
                <div className="rounded-[1.8rem] border border-white/10 bg-white/5 p-5">
                  <p className="text-xs uppercase tracking-[0.24em] text-slate-400">Server</p>
                  <p className="mt-3 text-4xl font-semibold text-white">{analytics.totals.sources.server}</p>
                </div>
              </div>
            </div>
          </section>

          <section className="grid gap-6 lg:grid-cols-2">
            <div className="lux-panel rounded-[2rem] p-8">
              <h2 className="text-2xl font-semibold text-white">Funnel e-commerce</h2>
              <div className="mt-6 space-y-4">
                {analytics.funnel.map((step) => (
                  <div
                    key={step.key}
                    className="flex items-center justify-between rounded-[1.6rem] border border-white/10 bg-white/5 px-4 py-4"
                  >
                    <div>
                      <p className="text-sm font-semibold text-white">{step.label}</p>
                      <p className="text-xs uppercase tracking-[0.22em] text-slate-500">
                        {step.key}
                      </p>
                    </div>
                    <span className="text-2xl font-bold text-sky-200">{step.count}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lux-panel rounded-[2rem] p-8">
              <h2 className="text-2xl font-semibold text-white">Conversions</h2>
              <div className="mt-6 space-y-4">
                {analytics.conversions.map((conversion) => (
                  <div
                    key={conversion.name}
                    className="flex items-center justify-between rounded-[1.6rem] border border-white/10 bg-white/5 px-4 py-4"
                  >
                    <p className="font-semibold text-white">{conversion.name}</p>
                    <span className="text-2xl font-bold text-emerald-300">{conversion.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="grid gap-6 lg:grid-cols-2">
            <div className="lux-panel rounded-[2rem] p-8">
              <h2 className="text-2xl font-semibold text-white">Top pages</h2>
              <div className="mt-6 space-y-4">
                {analytics.topPages.map((page) => (
                  <div
                    key={page.path}
                    className="flex items-center justify-between rounded-[1.6rem] border border-white/10 bg-white/5 px-4 py-4"
                  >
                    <p className="font-mono text-sm text-slate-300">{page.path}</p>
                    <span className="text-lg font-bold text-white">{page.views}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lux-panel rounded-[2rem] p-8">
              <h2 className="text-2xl font-semibold text-white">Top events</h2>
              <div className="mt-6 space-y-4">
                {analytics.topEvents.slice(0, 10).map((event) => (
                  <div
                    key={event.name}
                    className="flex items-center justify-between rounded-[1.6rem] border border-white/10 bg-white/5 px-4 py-4"
                  >
                    <p className="font-semibold text-white">{event.name}</p>
                    <span className="text-lg font-bold text-white">{event.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="lux-panel rounded-[2rem] p-8">
            <h2 className="text-2xl font-semibold text-white">Experiments A/B</h2>

            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              {Object.entries(analytics.experiments).map(([experimentName, variants]) => (
                <div
                  key={experimentName}
                  className="rounded-[1.8rem] border border-white/10 bg-white/5 p-6"
                >
                  <h3 className="text-lg font-semibold text-white">{experimentName}</h3>
                  <div className="mt-5 space-y-4">
                    {variants.map((variant) => (
                      <div
                        key={`${experimentName}-${variant.variant}`}
                        className="rounded-[1.5rem] border border-white/10 bg-[#06101d] px-4 py-4"
                      >
                        <div className="flex items-center justify-between">
                          <p className="font-semibold text-white">
                            Variante {variant.variant.toUpperCase()}
                          </p>
                          <p className="text-lg font-bold text-sky-200">{variant.views} vues</p>
                        </div>
                        <div className="mt-3 grid gap-3 text-sm text-slate-300 sm:grid-cols-3">
                          <p>Checkout: {variant.beginCheckout}</p>
                          <p>Achats: {variant.purchases}</p>
                          <p>Conv.: {variant.conversionRate}%</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="lux-panel rounded-[2rem] p-8">
            <h2 className="text-2xl font-semibold text-white">Evenements recents</h2>
            <div className="mt-6 overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-slate-500">
                    <th className="px-3 py-3">Nom</th>
                    <th className="px-3 py-3">Path</th>
                    <th className="px-3 py-3">Experiment</th>
                    <th className="px-3 py-3">Variant</th>
                    <th className="px-3 py-3">Source</th>
                    <th className="px-3 py-3">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.recent.map((event) => (
                    <tr key={event.id} className="border-b border-white/6">
                      <td className="px-3 py-3 font-semibold text-white">{event.name}</td>
                      <td className="px-3 py-3 font-mono text-slate-300">{event.path}</td>
                      <td className="px-3 py-3 text-slate-300">
                        {typeof event.params.experiment_name === "string"
                          ? event.params.experiment_name
                          : typeof event.params.test_name === "string"
                            ? event.params.test_name
                            : "-"}
                      </td>
                      <td className="px-3 py-3 text-slate-300">{event.variant || "-"}</td>
                      <td className="px-3 py-3 text-slate-300">{event.source}</td>
                      <td className="px-3 py-3 text-slate-300">
                        {new Date(event.createdAt).toLocaleString("fr-FR")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
