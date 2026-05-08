export const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID;

export type DataLayerEvent = Record<string, unknown> & {
  event?: string;
};

declare global {
  interface Window {
    dataLayer?: Array<Record<string, unknown>>;
  }
}

export function dataLayerPush(event: DataLayerEvent) {
  if (typeof window === "undefined") {
    return;
  }

  // Screenshot hint: inspect window.dataLayer in DevTools after triggering a custom event.
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(event);
}
