import { getCsrfToken } from "next-auth/react";
import InviteSetPasswordForm from "../../../../components/forms/invite-set-password-form";

export default async function InvitePage({
  searchParams
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  // CSRF token harus tersedia untuk request POST/PUT/PATCH/DELETE yang dilindungi
  const csrfToken = await getCsrfToken();

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--m360-bg-soft)] px-4">
      <div className="w-full max-w-md space-y-6 rounded-2xl bg-white p-8 shadow-lg">
        <div className="space-y-2 text-center">
          <h1 className="text-2xl font-semibold text-slate-900">Buat Password</h1>
          <p className="text-sm text-slate-600">Gunakan tautan undangan dari admin untuk mengatur password akun Anda.</p>
        </div>

        {!csrfToken && token ? (
          <p className="text-xs text-amber-600">
            CSRF token gagal dimuat. Coba refresh halaman lalu submit ulang.
          </p>
        ) : null}
      </div>
    </div>
  );
}
