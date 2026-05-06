type PaymentStatus = "success" | "failed";
type LogLevel = "info" | "warn" | "error";
type WebhookStatus = "processed" | "duplicate" | "failed";
type HealthStatus = "healthy" | "warning" | "critical";
type WebVitalName = "LCP" | "CLS" | "INP";
type WebVitalRating = "good" | "needs-improvement" | "poor";

type WebVitalEntry = {
  id: string;
  name: WebVitalName;
  path: string;
  value: number;
  rating: WebVitalRating;
  target?: string | null;
  timestamp: string;
};

const paymentMetrics = {
  total: {
    success: 0,
    failed: 0,
  },
  providerTotals: new Map<string, { success: number; failed: number }>(),
  durationMs: new Map<string, number[]>(),
};

const webhookMetrics = {
  processed: 0,
  duplicate: 0,
  failed: 0,
};

const webVitalMetrics = {
  latest: new Map<string, WebVitalEntry>(),
  byName: new Map<WebVitalName, number[]>(),
};

const paymentLogs: Array<Record<string, unknown>> = [];
const MAX_LOG_ENTRIES = 200;

function ensureProvider(provider: string) {
  if (!paymentMetrics.providerTotals.has(provider)) {
    paymentMetrics.providerTotals.set(provider, { success: 0, failed: 0 });
  }

  if (!paymentMetrics.durationMs.has(provider)) {
    paymentMetrics.durationMs.set(provider, []);
  }
}

function ensureWebVital(name: WebVitalName) {
  if (!webVitalMetrics.byName.has(name)) {
    webVitalMetrics.byName.set(name, []);
  }
}

export function logPaymentEvent(level: LogLevel, message: string, metadata: Record<string, unknown>) {
  const logEntry = {
    level,
    message,
    timestamp: new Date().toISOString(),
    ...metadata,
  };

  paymentLogs.unshift(logEntry);
  if (paymentLogs.length > MAX_LOG_ENTRIES) {
    paymentLogs.length = MAX_LOG_ENTRIES;
  }

  if (level === "error") {
    console.error(JSON.stringify(logEntry));
    return;
  }

  if (level === "warn") {
    console.warn(JSON.stringify(logEntry));
    return;
  }

  console.info(JSON.stringify(logEntry));
}

export function recordPaymentMetric(status: PaymentStatus, provider: string, durationMs: number) {
  ensureProvider(provider);

  paymentMetrics.total[status] += 1;
  const providerMetrics = paymentMetrics.providerTotals.get(provider)!;
  providerMetrics[status] += 1;
  paymentMetrics.durationMs.get(provider)!.push(durationMs);
}

export function recordWebhookMetric(status: WebhookStatus) {
  webhookMetrics[status] += 1;
}

export function recordWebVitalMetric(metric: Omit<WebVitalEntry, "timestamp">) {
  ensureWebVital(metric.name);

  const entry: WebVitalEntry = {
    ...metric,
    timestamp: new Date().toISOString(),
  };

  webVitalMetrics.latest.set(`${metric.name}:${metric.path}`, entry);
  webVitalMetrics.byName.get(metric.name)!.push(metric.value);
}

function average(values: number[]) {
  if (values.length === 0) {
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function getWebVitalsSnapshot() {
  const summaries = (["LCP", "CLS", "INP"] as WebVitalName[]).map((name) => ({
    name,
    average: Number(average(webVitalMetrics.byName.get(name) || []).toFixed(name === "CLS" ? 4 : 0)),
    samples: webVitalMetrics.byName.get(name)?.length || 0,
  }));

  return {
    summaries,
    latest: Array.from(webVitalMetrics.latest.values()).slice(-20),
  };
}

export function getMetricsSnapshot() {
  const providers = Array.from(paymentMetrics.providerTotals.entries()).map(([provider, totals]) => ({
    provider,
    success: totals.success,
    failed: totals.failed,
    averageDurationMs: Number(average(paymentMetrics.durationMs.get(provider) || []).toFixed(2)),
  }));

  return {
    payments: {
      totalSuccess: paymentMetrics.total.success,
      totalFailed: paymentMetrics.total.failed,
      providers,
    },
    webhooks: {
      ...webhookMetrics,
    },
    webVitals: getWebVitalsSnapshot(),
  };
}

export function getRecentPaymentLogs() {
  return paymentLogs;
}

export function getPaymentHealthSummary() {
  const totalAttempts = paymentMetrics.total.success + paymentMetrics.total.failed;
  const failureRate = totalAttempts === 0 ? 0 : (paymentMetrics.total.failed / totalAttempts) * 100;
  const webVitalSummary = getWebVitalsSnapshot().summaries;

  let status: HealthStatus = "healthy";
  if (failureRate > 5) {
    status = "critical";
  } else if (failureRate > 2) {
    status = "warning";
  }

  return {
    status,
    totalAttempts,
    totalSuccess: paymentMetrics.total.success,
    totalFailed: paymentMetrics.total.failed,
    failureRate: Number(failureRate.toFixed(2)),
    webhookFailed: webhookMetrics.failed,
    webhookDuplicate: webhookMetrics.duplicate,
    webVitals: webVitalSummary,
  };
}

export function getPrometheusMetrics() {
  const snapshot = getMetricsSnapshot();
  const lines = [
    "# HELP payments_total Nombre total de paiements par statut et fournisseur",
    "# TYPE payments_total counter",
  ];

  for (const provider of snapshot.payments.providers) {
    lines.push(`payments_total{status="success",provider="${provider.provider}"} ${provider.success}`);
    lines.push(`payments_total{status="failed",provider="${provider.provider}"} ${provider.failed}`);
  }

  lines.push("# HELP payment_duration_average_ms Duree moyenne des paiements par fournisseur");
  lines.push("# TYPE payment_duration_average_ms gauge");

  for (const provider of snapshot.payments.providers) {
    lines.push(
      `payment_duration_average_ms{provider="${provider.provider}"} ${provider.averageDurationMs}`
    );
  }

  lines.push("# HELP webhook_events_total Nombre total de webhooks par statut");
  lines.push("# TYPE webhook_events_total counter");
  lines.push(`webhook_events_total{status="processed"} ${snapshot.webhooks.processed}`);
  lines.push(`webhook_events_total{status="duplicate"} ${snapshot.webhooks.duplicate}`);
  lines.push(`webhook_events_total{status="failed"} ${snapshot.webhooks.failed}`);

  for (const webVital of snapshot.webVitals.summaries) {
    lines.push(
      `web_vital_average{name="${webVital.name}"} ${webVital.average}`
    );
    lines.push(
      `web_vital_samples{name="${webVital.name}"} ${webVital.samples}`
    );
  }

  return lines.join("\n");
}
