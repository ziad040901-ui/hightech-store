import type { Metadata } from "next";
import "bootstrap/dist/css/bootstrap.min.css";
import "./globals.css";

import Chatbot from "@/components/chat/Chatbot";
import GoogleAnalytics from "@/components/GoogleAnalytics";
import GoogleTagManager from "@/components/GoogleTagManager";
import HeaderMount from "@/components/HeaderMount";
import Providers from "@/components/Providers";
import WebVitalsTracker from "@/components/WebVitalsTracker";
import { buildRootMetadata } from "@/lib/seo";

export const metadata: Metadata = buildRootMetadata();

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body className="antialiased" suppressHydrationWarning>
        <GoogleAnalytics />
        <GoogleTagManager />
        <Providers>
          <WebVitalsTracker />
          <HeaderMount />
          {children}
        </Providers>
        <Chatbot />
      </body>
    </html>
  );
}
