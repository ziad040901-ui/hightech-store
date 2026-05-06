"use client";

import { SessionProvider } from "next-auth/react";
import AnalyticsProvider from "./analytics/AnalyticsProvider";
import ReactQueryProvider from "./ReactQueryProvider";
import { AuthProvider } from "@/lib/auth-client";

export default function Providers({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SessionProvider>
      <AuthProvider>
        <ReactQueryProvider>
          <AnalyticsProvider>{children}</AnalyticsProvider>
        </ReactQueryProvider>
      </AuthProvider>
    </SessionProvider>
  );
}
