import crypto from "crypto";
import { prisma } from "./prisma";
import { getSiteBaseUrl } from "./env";

export type InvitePurpose = "set-password" | "reset-password";

function base64Url(input: Buffer) {
  return input
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

export function hashInviteToken(token: string) {
  return crypto.createHash("sha256").update(token, "utf8").digest("hex");
}

export function generateInviteToken() {
  return base64Url(crypto.randomBytes(32));
}

export async function createSalesInvite(params: {
  salesId: number;
  email: string;
  purpose?: InvitePurpose;
  expiresInMs?: number;
}) {
  const purpose = params.purpose ?? "set-password";
  const expiresInMs = params.expiresInMs ?? 1000 * 60 * 60 * 24; // 24h
  const token = generateInviteToken();
  const tokenHash = hashInviteToken(token);
  const expiresAt = new Date(Date.now() + expiresInMs);

  await prisma.inviteToken.create({
    data: {
      tokenHash,
      salesId: params.salesId,
      email: params.email,
      purpose,
      expiresAt
    }
  });

  const inviteUrl = `${getSiteBaseUrl()}/dashboard/invite?token=${encodeURIComponent(token)}`;
  return { token, tokenHash, inviteUrl, expiresAt };
}
