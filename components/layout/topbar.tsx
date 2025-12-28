"use client";

import { signOut } from "next-auth/react";
import Link from "next/link";
import Button from "../ui/button";
import NotificationsBell from "../notifications/notifications-bell";
import RegisterServiceWorker from "../pwa/register-service-worker";

export default function Topbar({ user }: { user?: { email?: string | null; role?: string | null } }) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <RegisterServiceWorker />
      <div className="flex items-center justify-between px-4 py-3 lg:px-8">
        <div className="lg:hidden">
          <Link href="/dashboard" className="inline-flex items-center gap-2 text-lg font-semibold text-slate-900">
            <img src="/img/logo-gradation-mobilhub.png" alt="MobilHub" className="h-6 w-auto" />
          </Link>
        </div>
        <div className="flex items-center gap-4 text-sm text-slate-600">
          {user?.email && (
            <div>
              <p className="font-medium text-slate-900">{user.email}</p>
              <p className="text-xs uppercase tracking-wide text-slate-500">{user.role}</p>
            </div>
          )}
          <NotificationsBell />
          <Button
            variant="secondary"
            onClick={() => signOut({ callbackUrl: "/dashboard/login" })}
          >
            Keluar
          </Button>
        </div>
      </div>
    </header>
  );
}
