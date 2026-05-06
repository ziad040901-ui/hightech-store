const processedWebhookEvents = new Map<string, number>();

const WEBHOOK_RETENTION_MS = 24 * 60 * 60 * 1000;

function cleanupExpiredEvents(now = Date.now()) {
  for (const [eventId, processedAt] of processedWebhookEvents.entries()) {
    if (now - processedAt > WEBHOOK_RETENTION_MS) {
      processedWebhookEvents.delete(eventId);
    }
  }
}

export function hasProcessedWebhook(eventId: string) {
  cleanupExpiredEvents();
  return processedWebhookEvents.has(eventId);
}

export function markWebhookProcessed(eventId: string) {
  cleanupExpiredEvents();
  processedWebhookEvents.set(eventId, Date.now());
}
