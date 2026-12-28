/**
 * A tiny, dependency-free Prometheus registry.
 *
 * The surface we expose is deliberately small — HTTP request counters/latency
 * plus a handful of process gauges — so we keep it in-tree instead of pulling a
 * metrics client into the production image (smaller image, shorter supply
 * chain). The output is the standard Prometheus text exposition format:
 * https://prometheus.io/docs/instrumenting/exposition_formats/
 *
 * Nothing here is per-user and no label carries unbounded cardinality
 * (`method` is a fixed verb and `status` a fixed code), so a label set can
 * never grow without bound under load.
 */
const startTimeMs = Date.now();

/** `${method}\u0000${status}` -> count */
const requestCounts = new Map();
/** `${method}` -> { sum, count } (seconds) */
const requestDurations = new Map();
let inFlight = 0;

export function incInFlight() {
  inFlight += 1;
}

export function decInFlight() {
  inFlight = Math.max(0, inFlight - 1);
}

export function recordRequest(method, status, durationSeconds) {
  const ck = `${method}\u0000${status}`;
  requestCounts.set(ck, (requestCounts.get(ck) || 0) + 1);

  const d = requestDurations.get(method) || { sum: 0, count: 0 };
  d.sum += durationSeconds;
  d.count += 1;
  requestDurations.set(method, d);
}

/** Escape a Prometheus label value per the exposition format. */
function esc(value) {
  return String(value).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');
}

function gauge(lines, name, help, value) {
  lines.push(`# HELP ${name} ${help}`);
  lines.push(`# TYPE ${name} gauge`);
  lines.push(`${name} ${value}`);
}

/**
 * Render the current metrics snapshot as Prometheus text.
 *
 * @param {{ dbStatus?: { status?: string, mode?: string } | null }} [ctx]
 */
export function renderMetrics(ctx = {}) {
  const lines = [];
  const mem = process.memoryUsage();
  const cpu = process.cpuUsage();

  gauge(
    lines,
    'process_uptime_seconds',
    'Seconds the process has been running.',
    ((Date.now() - startTimeMs) / 1000).toFixed(3),
  );
  gauge(lines, 'process_resident_memory_bytes', 'Resident memory size in bytes.', mem.rss);
  gauge(lines, 'nodejs_heap_used_bytes', 'Node.js heap used in bytes.', mem.heapUsed);
  gauge(lines, 'nodejs_heap_total_bytes', 'Node.js total heap size in bytes.', mem.heapTotal);
  gauge(
    lines,
    'http_requests_in_flight',
    'Current number of HTTP requests being served.',
    inFlight,
  );

  lines.push('# HELP process_cpu_seconds_total Total user and system CPU time spent in seconds.');
  lines.push('# TYPE process_cpu_seconds_total counter');
  lines.push(`process_cpu_seconds_total ${((cpu.user + cpu.system) / 1_000_000).toFixed(6)}`);

  lines.push('# HELP http_requests_total Total HTTP requests by method and status code.');
  lines.push('# TYPE http_requests_total counter');
  for (const [key, value] of requestCounts) {
    const [method, status] = key.split('\u0000');
    lines.push(`http_requests_total{method="${esc(method)}",status="${esc(status)}"} ${value}`);
  }

  lines.push('# HELP http_request_duration_seconds Request latency in seconds by method.');
  lines.push('# TYPE http_request_duration_seconds summary');
  for (const [method, d] of requestDurations) {
    lines.push(`http_request_duration_seconds_sum{method="${esc(method)}"} ${d.sum.toFixed(6)}`);
    lines.push(`http_request_duration_seconds_count{method="${esc(method)}"} ${d.count}`);
  }

  if (ctx.dbStatus) {
    const { status, mode } = ctx.dbStatus;
    const up = mode === 'demo' || status === 'connected' ? 1 : 0;
    gauge(
      lines,
      'three_tier_db_up',
      '1 when the data tier is reachable (demo mode counts as up), else 0.',
      up,
    );
  }

  gauge(lines, 'three_tier_up', 'Always 1 while the application process is running.', 1);

  return `${lines.join('\n')}\n`;
}
