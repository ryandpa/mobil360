import { redirect } from "next/navigation";
import LoginForm from "../../../../components/forms/login-form";
import { getAuthSession } from "../../../../lib/auth";

export default async function LoginPage() {
  const session = await getAuthSession();
  if (session) redirect("/dashboard");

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
        <LoginForm />
      </div>
    </div>
  );
}
