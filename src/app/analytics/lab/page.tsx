import type { Metadata } from "next";
import AnalyticsLab from "@/components/analytics/AnalyticsLab";

export const metadata: Metadata = {
  title: "Analytics Lab",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AnalyticsLabPage() {
  return (
    <main className="min-h-screen bg-gray-50 py-10 dark:bg-gray-900">
      <div className="container mx-auto px-4">
        <div className="mx-auto max-w-7xl">
          <AnalyticsLab />
        </div>
      </div>
    </main>
  );
}
