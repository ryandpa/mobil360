import InviteSetPasswordForm from "../../../../components/forms/invite-set-password-form";
import { prisma } from "../../../../lib/prisma";
import { hashInviteToken } from "../../../../lib/invites";

export default async function InvitePage({
  searchParams
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;

  if (!token) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--m360-bg-soft)] px-4">
        <div className="w-full max-w-md space-y-4 rounded-2xl bg-white p-8 shadow-lg">
          <h1 className="text-2xl font-semibold text-slate-900">Tautan tidak valid</h1>
          <p className="text-sm text-slate-600">Tautan tidak valid atau sudah kedaluwarsa.</p>
        </div>
      </div>
    );
  }

  const tokenHash = hashInviteToken(token);
  const invite = await prisma.inviteToken.findUnique({
    where: { tokenHash },
    include: { sales: true }
  });

  const now = Date.now();
  const isPurposeOk = invite?.purpose === "set-password" || invite?.purpose === "reset-password";
  const isValid =
    !!invite &&
    !invite.usedAt &&
    invite.expiresAt.getTime() >= now &&
    isPurposeOk &&
    !!invite.sales &&
    !!invite.sales.email &&
    invite.sales.email.toLowerCase() === invite.email.toLowerCase();

  if (!isValid) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--m360-bg-soft)] px-4">
        <div className="w-full max-w-md space-y-4 rounded-2xl bg-white p-8 shadow-lg">
          <h1 className="text-2xl font-semibold text-slate-900">Tautan tidak valid</h1>
          <p className="text-sm text-slate-600">Tautan tidak valid atau sudah kedaluwarsa.</p>
        </div>
      </div>
    );
  }

  const purpose = invite.purpose as "set-password" | "reset-password";

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--m360-bg-soft)] px-4">
      <div className="w-full max-w-md space-y-6 rounded-2xl bg-white p-8 shadow-lg">
        <div className="space-y-2 text-center">
          <h1 className="text-2xl font-semibold text-slate-900">
            {purpose === "reset-password" ? "Reset Password" : "Buat Password"}
          </h1>
          <p className="text-sm text-slate-600">
            {purpose === "reset-password"
              ? "Buat password baru untuk akun Anda."
              : "Gunakan tautan undangan dari admin untuk mengatur password akun Anda."}
          </p>
        </div>

        <InviteSetPasswordForm token={token} email={invite.email} purpose={purpose} />
        <p className="text-xs text-slate-500">Tautan ini hanya berlaku sekali dan akan kedaluwarsa.</p>
      </div>
    </div>
  );
}
