import InviteSetPasswordForm from "../../../../components/forms/invite-set-password-form";

export default async function InvitePage({
  searchParams
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <div className="w-full max-w-md space-y-6 rounded-2xl bg-white p-8 shadow-lg">
        <div className="space-y-2 text-center">
          <h1 className="text-2xl font-semibold text-slate-900">Buat Password</h1>
          <p className="text-sm text-slate-600">Gunakan tautan undangan dari admin untuk mengatur password akun Anda.</p>
        </div>
        {token ? (
          <InviteSetPasswordForm token={token} />
        ) : (
          <p className="text-sm text-red-600">Token undangan tidak ditemukan. Pastikan Anda membuka tautan yang benar.</p>
        )}
      </div>
    </div>
  );
}
