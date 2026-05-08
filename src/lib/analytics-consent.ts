export const ANALYTICS_CONSENT_COOKIE = "analytics-consent";
export const ANALYTICS_CONSENT_ACCEPTED = "accepted";
export const ANALYTICS_CONSENT_GRANTED = "granted";
export const ANALYTICS_CONSENT_DENIED = "denied";

export type StoredAnalyticsConsent =
  | typeof ANALYTICS_CONSENT_ACCEPTED
  | typeof ANALYTICS_CONSENT_GRANTED
  | typeof ANALYTICS_CONSENT_DENIED;

export function readAnalyticsConsentValue() {
  if (typeof window === "undefined") {
    return null;
  }

  const cookiePrefix = `${ANALYTICS_CONSENT_COOKIE}=`;
  const cookieValue = document.cookie
    .split(";")
    .map((value) => value.trim())
    .find((value) => value.startsWith(cookiePrefix));

  return (
    (cookieValue ? decodeURIComponent(cookieValue.slice(cookiePrefix.length)) : null) ||
    window.localStorage.getItem(ANALYTICS_CONSENT_COOKIE)
  );
}

export function hasAnalyticsConsent() {
  const value = readAnalyticsConsentValue();

  // `accepted` is the canonical value used for screenshots; `granted` is kept for older sessions.
  return value === ANALYTICS_CONSENT_ACCEPTED || value === ANALYTICS_CONSENT_GRANTED;
}

export function writeAnalyticsConsentValue(value: StoredAnalyticsConsent) {
  if (typeof window === "undefined") {
    return;
  }

  const maxAgeSeconds = 180 * 24 * 60 * 60;
  document.cookie = `${ANALYTICS_CONSENT_COOKIE}=${encodeURIComponent(
    value
  )}; Path=/; Max-Age=${maxAgeSeconds}; SameSite=Lax`;
  window.localStorage.setItem(ANALYTICS_CONSENT_COOKIE, value);
}
