import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "../../../lib/auth";
import { prisma } from "../../../lib/prisma";
import { profileSchema } from "../../../lib/validation";
import { createSalesInvite } from "../../../lib/invites";
import { requireCsrfFromRequest } from "../../../lib/csrf";
import { createApiResponder } from "../../../lib/observability";
import { Prisma } from "@prisma/client";

const salesSchema = profileSchema
  .omit({ email: true })
  .extend({
    email: z.string().email(),
    slug: z.string().min(2),
    dealership: z.string().optional().nullable(),
    csrfToken: z.string().optional().nullable()
  });

export async function GET(req: Request) {
  const api = createApiResponder(req);
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "admin") {
    return api.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sales = await prisma.sales.findMany({ orderBy: { createdAt: "desc" } });
  return api.json(sales);
}

export async function POST(req: Request) {
  const api = createApiResponder(req);
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "admin") {
    return api.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();

    if (!(await requireCsrfFromRequest(req, body?.csrfToken))) {
      return api.json({ error: "Invalid CSRF token" }, { status: 400 });
    }

    const parsed = salesSchema.safeParse(body);
    if (!parsed.success) return api.json({ error: parsed.error.flatten() }, { status: 400 });

    const { csrfToken: _csrf, ...salesData } = parsed.data;

    const sales = await prisma.sales.create({
      data: {
        ...salesData,
        paymentStatus: "paid"
      }
    });

    const invite = await createSalesInvite({ salesId: sales.id, email: salesData.email });

    return api.json(
      { sales, inviteUrl: invite.inviteUrl, expiresAt: invite.expiresAt.toISOString() },
      { status: 201 }
    );
  } catch (err: unknown) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return api.json({ error: "Email atau slug sudah digunakan. Gunakan nilai lain." }, { status: 409 });
    }

    return api.json({ error: "Server error" }, { status: 500 });
  }
}
