import { NextResponse, type NextRequest } from "next/server";
import {
  HOME_VARIANT_COOKIE,
  PRODUCT_LAYOUT_VARIANT_COOKIE,
  isHomeVariant,
  isProductLayoutVariant,
  pickHomeVariant,
  pickProductLayoutVariant,
} from "@/lib/experiments";
import { isAllowedOrigin } from "@/lib/security";

function normalizeUrlOrigin(value: string | undefined) {
  if (!value) {
    return null;
  }

  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

function buildContentSecurityPolicy() {
  const scriptSources = new Set([
    "'self'",
    "'unsafe-inline'",
    "https://js.stripe.com",
    "https://www.googletagmanager.com",
    "https://plausible.io",
  ]);
  const connectSources = new Set([
    "'self'",
    "https://api.stripe.com",
    "https://www.google-analytics.com",
    "https://region1.google-analytics.com",
    "https://plausible.io",
  ]);
  const imgSources = new Set([
    "'self'",
    "data:",
    "https://*.stripe.com",
    "https://www.google-analytics.com",
  ]);

  const matomoOrigin = normalizeUrlOrigin(process.env.NEXT_PUBLIC_MATOMO_URL);
  if (matomoOrigin) {
    scriptSources.add(matomoOrigin);
    connectSources.add(matomoOrigin);
    imgSources.add(matomoOrigin);
  }

  const plausibleOrigin = normalizeUrlOrigin(process.env.NEXT_PUBLIC_PLAUSIBLE_SRC);
  if (plausibleOrigin) {
    scriptSources.add(plausibleOrigin);
    connectSources.add(plausibleOrigin);
  }

  return [
    `default-src 'self'`,
    `script-src ${Array.from(scriptSources).join(" ")}`,
    `connect-src ${Array.from(connectSources).join(" ")}`,
    `img-src ${Array.from(imgSources).join(" ")}`,
    `style-src 'self' 'unsafe-inline'`,
    `font-src 'self' data:`,
    `frame-ancestors 'none'`,
  ].join("; ");
}

function applySecurityHeaders(response: NextResponse) {
  /**
   * 📋 SECTION 6.6 - Security Headers pour Edge Computing
   * Protègent contre: XSS, clickjacking, content sniffing, etc.
   */
  
  // Protéger contre le clickjacking
  response.headers.set("X-Frame-Options", "DENY");
  
  // Empêcher la détection de MIME type
  response.headers.set("X-Content-Type-Options", "nosniff");
  
  // Protection XSS (pour les navigateurs anciens)
  response.headers.set("X-XSS-Protection", "1; mode=block");
  
  // Contrôler le Referrer envoyé aux sites externes
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  
  // Limiter les permissions du navigateur
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(), payment=()"
  );
  
  // HSTS - Forcer HTTPS (30 jours)
  response.headers.set(
    "Strict-Transport-Security",
    "max-age=31536000; includeSubDomains; preload"
  );
  
  // CSP - Politique de sécurité du contenu
  response.headers.set("Content-Security-Policy", buildContentSecurityPolicy());
  
  // Indiquer au CDN de faire confiance à ces headers
  response.headers.set("X-CDN-Cache", "public");
}

function applyProductCacheHeaders(response: NextResponse) {
  response.headers.set("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
  response.headers.set("CDN-Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
  response.headers.set(
    "Vercel-CDN-Cache-Control",
    "public, s-maxage=60, stale-while-revalidate=300"
  );
}

function isCorsManagedPath(pathname: string) {
  return (
    pathname.startsWith("/api/checkout") ||
    pathname.startsWith("/api/shipping") ||
    pathname.startsWith("/api/auth/register") ||
    pathname.startsWith("/api/metrics") ||
    pathname.startsWith("/api/monitoring") ||
    pathname.startsWith("/api/analytics")
  );
}

function applyCorsHeaders(request: NextRequest, response: NextResponse) {
  const origin = request.headers.get("origin");

  if (isAllowedOrigin(origin, request.nextUrl.origin)) {
    response.headers.set("Access-Control-Allow-Origin", origin || "");
    response.headers.set("Access-Control-Allow-Credentials", "true");
  }

  response.headers.set("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  response.headers.set(
    "Access-Control-Allow-Headers",
    "Content-Type,Stripe-Signature,Authorization"
  );
}

function isProtectedPath(pathname: string) {
  return pathname === "/account" || pathname.startsWith("/account/") ||
    pathname === "/orders" || pathname.startsWith("/orders/") ||
    pathname === "/checkout" || pathname.startsWith("/checkout/");
}

function hasAuthSession(request: NextRequest) {
  return Boolean(
    request.cookies.get("next-auth.session-token")?.value ||
      request.cookies.get("__Secure-next-auth.session-token")?.value
  );
}

export function proxy(request: NextRequest) {
  const forwardedProto = request.headers.get("x-forwarded-proto");
  if (
    process.env.NODE_ENV === "production" &&
    forwardedProto &&
    forwardedProto !== "https"
  ) {
    const httpsUrl = request.nextUrl.clone();
    httpsUrl.protocol = "https";
    return NextResponse.redirect(httpsUrl, 308);
  }

  if (isCorsManagedPath(request.nextUrl.pathname) && request.method === "OPTIONS") {
    const response = NextResponse.json({});
    applySecurityHeaders(response);
    applyCorsHeaders(request, response);
    return response;
  }

  if (isProtectedPath(request.nextUrl.pathname) && !hasAuthSession(request)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("callbackUrl", request.nextUrl.pathname);

    const response = NextResponse.redirect(loginUrl);
    applySecurityHeaders(response);
    return response;
  }

  const requestHeaders = new Headers(request.headers);
  const cookieVariant = request.cookies.get(HOME_VARIANT_COOKIE)?.value;
  const productLayoutVariant = request.cookies.get(PRODUCT_LAYOUT_VARIANT_COOKIE)?.value;

  if (request.nextUrl.pathname === "/") {
    const assignedVariant = isHomeVariant(cookieVariant) ? cookieVariant : pickHomeVariant();
    requestHeaders.set("x-ab-variant", assignedVariant);

    const rewriteUrl = request.nextUrl.clone();
    rewriteUrl.pathname = `/home/${assignedVariant}`;

    const response = NextResponse.rewrite(rewriteUrl, {
      request: {
        headers: requestHeaders,
      },
    });

    if (!isHomeVariant(cookieVariant)) {
      response.cookies.set(HOME_VARIANT_COOKIE, assignedVariant, {
        maxAge: 60 * 60 * 24 * 30,
        sameSite: "lax",
        path: "/",
      });
    }

    response.headers.set("X-AB-Variant", assignedVariant);
    response.headers.set("Vary", "Cookie");
    applySecurityHeaders(response);
    applyCorsHeaders(request, response);
    return response;
  }

  const productExperimentMatch = request.nextUrl.pathname.match(/^\/products-experiment\/(\d+)$/);
  if (productExperimentMatch) {
    const assignedVariant = isProductLayoutVariant(productLayoutVariant)
      ? productLayoutVariant
      : pickProductLayoutVariant();
    const productId = productExperimentMatch[1];

    requestHeaders.set("x-product-layout-variant", assignedVariant);

    const rewriteUrl = request.nextUrl.clone();
    rewriteUrl.pathname = `/products-experiment/variant/${assignedVariant}/${productId}`;

    const response = NextResponse.rewrite(rewriteUrl, {
      request: {
        headers: requestHeaders,
      },
    });

    if (!isProductLayoutVariant(productLayoutVariant)) {
      response.cookies.set(PRODUCT_LAYOUT_VARIANT_COOKIE, assignedVariant, {
        maxAge: 60 * 60 * 24 * 30,
        sameSite: "lax",
        path: "/",
      });
    }

    response.headers.set("X-Product-Layout-Variant", assignedVariant);
    response.headers.set("Vary", "Cookie");
    applySecurityHeaders(response);
    applyCorsHeaders(request, response);
    return response;
  }

  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  if (isHomeVariant(cookieVariant)) {
    response.headers.set("X-AB-Variant", cookieVariant);
  }

  if (isProductLayoutVariant(productLayoutVariant)) {
    response.headers.set("X-Product-Layout-Variant", productLayoutVariant);
  }

  applySecurityHeaders(response);

  if (
    request.nextUrl.pathname === "/api/products" ||
    request.nextUrl.pathname.startsWith("/api/products/")
  ) {
    applyProductCacheHeaders(response);
  }

  if (isCorsManagedPath(request.nextUrl.pathname)) {
    applyCorsHeaders(request, response);
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
