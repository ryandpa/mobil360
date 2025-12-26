export default function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--m360-bg-soft)] px-4">
      <div className="w-full max-w-md space-y-6 rounded-2xl bg-white p-8 shadow-lg">
        <div className="space-y-2 text-center">
          <div className="mx-auto h-7 w-40 rounded bg-slate-200" />
          <div className="mx-auto h-4 w-72 rounded bg-slate-100" />
        </div>

        <div className="space-y-4">
          <div className="space-y-2">
            <div className="h-4 w-16 rounded bg-slate-100" />
            <div className="h-10 w-full rounded bg-slate-100" />
          </div>
          <div className="space-y-2">
            <div className="h-4 w-28 rounded bg-slate-100" />
            <div className="h-10 w-full rounded bg-slate-100" />
          </div>
          <div className="space-y-2">
            <div className="h-4 w-36 rounded bg-slate-100" />
            <div className="h-10 w-full rounded bg-slate-100" />
          </div>
          <div className="h-10 w-40 rounded bg-slate-200" />
        </div>
      </div>
    </div>
  );
}

