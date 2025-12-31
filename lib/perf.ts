function shouldLogPerf() {
  return process.env.NODE_ENV !== "production" || process.env.DEBUG_PERF === "1" || process.env.PERF_LOG === "1";
}

export function createPerfTimer(name: string, extra?: Record<string, unknown>) {
  const enabled = shouldLogPerf();
  const start = performance.now();
  const marks: Array<{ label: string; ms: number }> = [];

  const mark = (label: string) => {
    if (!enabled) return;
    marks.push({ label, ms: performance.now() - start });
  };

  const done = (finalExtra?: Record<string, unknown>) => {
    if (!enabled) return;
    const totalMs = performance.now() - start;
    // eslint-disable-next-line no-console
    console.log("[perf]", name, {
      ms: Math.round(totalMs),
      marks: marks.map((m) => ({ label: m.label, ms: Math.round(m.ms) })),
      ...(extra ?? {}),
      ...(finalExtra ?? {})
    });
  };

  return { mark, done };
}

