import { getServerSession } from "next-auth";
import { authOptions } from "../../../lib/auth";
import { createApiResponder } from "../../../lib/observability";

export async function GET(req: Request) {
  const api = createApiResponder(req);
  const session = await getServerSession(authOptions);
  if (!session?.user) return api.json({ error: "Unauthorized" }, { status: 401 });

  return api.json(
    {
      id: session.user.id,
      role: session.user.role,
      salesId: session.user.salesId ?? null,
      email: session.user.email ?? null,
      name: session.user.name ?? null
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "private, max-age=60, stale-while-revalidate=120"
      }
    }
  );
}

