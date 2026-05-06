CREATE TABLE IF NOT EXISTS analytics_events (
  event_id UUID DEFAULT generateUUIDv4(),
  event_name LowCardinality(String),
  timestamp DateTime DEFAULT now(),
  user_id Nullable(String),
  session_id Nullable(String),
  page_url String,
  path String,
  variant Nullable(String),
  consent LowCardinality(String),
  source LowCardinality(String),
  user_agent Nullable(String),
  referrer Nullable(String),
  ip Nullable(String),
  event_params JSON
)
ENGINE = MergeTree
PARTITION BY toYYYYMM(timestamp)
ORDER BY (event_name, timestamp, path);

SELECT
  path,
  count() AS views
FROM analytics_events
WHERE event_name = 'page_view'
  AND toDate(timestamp) = yesterday()
GROUP BY path
ORDER BY views DESC
LIMIT 10;
