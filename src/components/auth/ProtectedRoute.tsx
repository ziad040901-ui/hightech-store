"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-client";

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace(`/login?callbackUrl=${encodeURIComponent(pathname)}`);
    }
  }, [isAuthenticated, isLoading, pathname, router]);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-transparent px-4 py-12">
        <div className="lux-panel mx-auto max-w-xl rounded-[2rem] p-8 text-center">
          <p className="lux-kicker">Client access</p>
          <p className="mt-4 text-lg font-semibold text-white">Verification de votre session...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
