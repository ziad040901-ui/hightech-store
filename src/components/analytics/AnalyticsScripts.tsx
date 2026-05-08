"use client";

import { useEffect, useState } from "react";
import Script from "next/script";
import {
  ANALYTICS_CONSENT_EVENT,
  getAnalyticsConsentState,
} from "@/lib/analytics-client";

// NEXT_PUBLIC_GA_ID is handled globally by src/components/GoogleAnalytics.tsx.
// This legacy consent-driven key is kept only for projects that still use it.
const gaMeasurementId = process.env.NEXT_PUBLIC_GA_ID
  ? undefined
  : process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
const gaServerContainerUrl = process.env.NEXT_PUBLIC_GA_SERVER_CONTAINER_URL;
// NEXT_PUBLIC_GTM_ID is handled globally by src/components/GoogleTagManager.tsx.
const gtmId = undefined;
const plausibleDomain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;
const plausibleSrc = process.env.NEXT_PUBLIC_PLAUSIBLE_SRC || "https://plausible.io/js/script.js";
const matomoUrl = process.env.NEXT_PUBLIC_MATOMO_URL;
const matomoSiteId = process.env.NEXT_PUBLIC_MATOMO_SITE_ID;

export default function AnalyticsScripts() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const syncConsent = () => {
      setEnabled(getAnalyticsConsentState() === "granted");
    };

    syncConsent();
    window.addEventListener(ANALYTICS_CONSENT_EVENT, syncConsent);
    window.addEventListener("storage", syncConsent);

    return () => {
      window.removeEventListener(ANALYTICS_CONSENT_EVENT, syncConsent);
      window.removeEventListener("storage", syncConsent);
    };
  }, []);

  if (!enabled) {
    return null;
  }

  return (
    <>
      {gaMeasurementId ? (
        <>
          <Script
            id="ga4-src"
            src={`https://www.googletagmanager.com/gtag/js?id=${gaMeasurementId}`}
            strategy="afterInteractive"
          />
          <Script id="ga4-init" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){window.dataLayer.push(arguments);}
              window.gtag = gtag;
              gtag('js', new Date());
              gtag('config', '${gaMeasurementId}', {
                send_page_view: false,
                debug_mode: ${process.env.NODE_ENV !== "production"},
                ${gaServerContainerUrl ? `server_container_url: '${gaServerContainerUrl}',` : ""}
              });
            `}
          </Script>
        </>
      ) : null}

      {gtmId ? (
        <>
          <Script id="gtm-init" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
            `}
          </Script>
          <Script
            id="gtm-src"
            src={`https://www.googletagmanager.com/gtm.js?id=${gtmId}`}
            strategy="afterInteractive"
          />
        </>
      ) : null}

      {plausibleDomain ? (
        <Script
          id="plausible-src"
          data-domain={plausibleDomain}
          src={plausibleSrc}
          strategy="afterInteractive"
        />
      ) : null}

      {matomoUrl && matomoSiteId ? (
        <Script id="matomo-init" strategy="afterInteractive">
          {`
            var _paq = window._paq = window._paq || [];
            _paq.push(['enableLinkTracking']);
            (function() {
              var u='${matomoUrl.endsWith("/") ? matomoUrl : `${matomoUrl}/`}';
              _paq.push(['setTrackerUrl', u + 'matomo.php']);
              _paq.push(['setSiteId', '${matomoSiteId}']);
              var d=document, g=d.createElement('script'), s=d.getElementsByTagName('script')[0];
              g.async=true; g.src=u + 'matomo.js'; s.parentNode.insertBefore(g,s);
            })();
          `}
        </Script>
      ) : null}
    </>
  );
}
