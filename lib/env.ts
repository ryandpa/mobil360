import { z } from "zod";

const baseSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  ROOT_DOMAIN: z.string().min(1).default("mobil360.web.id"),
  NEXT_PUBLIC_SITE_URL: z.string().url().optional(),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  SUPABASE_STORAGE_BUCKET_NAME: z.string().min(1).default("mobil360-images")
});

const devSchema = baseSchema.extend({
  DATABASE_URL: z
    .string()
    .min(1)
    .default("postgresql://postgres:postgres@localhost:5432/mobil360"),
  NEXTAUTH_SECRET: z.string().min(1).default("dev-secret"),
  NEXTAUTH_URL: z.string().url().default("http://localhost:3000")
});

const prodSchema = baseSchema.extend({
  DATABASE_URL: z.string().min(1),
  NEXTAUTH_SECRET: z.string().min(1),
  NEXTAUTH_URL: z.string().url()
});

type ServerEnv = z.infer<typeof devSchema> | z.infer<typeof prodSchema>;

let cachedServerEnv: ServerEnv | null = null;

export function getServerEnv() {
  if (cachedServerEnv) return cachedServerEnv;
  const nodeEnv = process.env.NODE_ENV === "production" ? "production" : process.env.NODE_ENV === "test" ? "test" : "development";
  const schema = nodeEnv === "production" ? prodSchema : devSchema;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const message = parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
    throw new Error(`Invalid server environment variables: ${message}`);
  }
  cachedServerEnv = parsed.data;
  return cachedServerEnv;
}

export function getSiteBaseUrl() {
  const env = getServerEnv();
  return (env.NEXT_PUBLIC_SITE_URL ?? env.NEXTAUTH_URL).replace(/\/+$/, "");
}
