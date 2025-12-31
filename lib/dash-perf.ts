type DashPerfMark = { label: string; ms: number };

function shouldLog() {
  return process.env.DEBUG_DASH_PERF === "1";
}

export function createDashPerfTimer(name: string, extra?: Record<string, unknown>) {
  const enabled = shouldLog();
  const start = performance.now();
  const marks: DashPerfMark[] = [];

  const mark = (label: string) => {
    if (!enabled) return;
    marks.push({ label, ms: performance.now() - start });
  };

  const done = (finalExtra?: Record<string, unknown>) => {
    if (!enabled) return;
    const totalMs = performance.now() - start;
    // eslint-disable-next-line no-console
    console.log("[dash-perf]", name, {
      ms: Math.round(totalMs),
      marks: marks.map((m) => ({ label: m.label, ms: Math.round(m.ms) })),
      ...(extra ?? {}),
      ...(finalExtra ?? {})
    });
  };

  return { mark, done };
}

