import { redirect } from "next/navigation";
import LoginForm from "../../../../components/forms/login-form";
import { getAuthSession } from "../../../../lib/auth";

export default async function LoginPage({
  searchParams
}: {
  searchParams?: Promise<{ activated?: string; reset?: string }>;
}) {
  const session = await getAuthSession();
  if (session) redirect("/dashboard");
  const params = (await searchParams) ?? {};
  const showActivated = params.activated === "1";
  const showReset = params.reset === "1";

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--m360-bg-soft)] px-4">
      <div className="w-full max-w-md space-y-6 rounded-2xl bg-white p-8 shadow-lg">
        <div className="space-y-2 text-center">
          <div className="flex justify-center">
            <img
              src="/img/logo-gradation-mobilhub.png"
              alt="MobilHub"
              className="h-10 w-auto"
            />
          </div>
          <h1 className="text-2xl font-semibold text-slate-900">Masuk Dashboard</h1>
          <p className="text-sm text-slate-600">Kelola katalog, promo, testimoni, dan leads Anda.</p>
        </div>
        {showActivated || showReset ? (
          <div className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            {showReset ? "Password berhasil diperbarui. Silakan login." : "Akun berhasil diaktifkan. Silakan login."}
          </div>
        ) : null}
        <LoginForm />
      </div>
    </div>
  );
}
