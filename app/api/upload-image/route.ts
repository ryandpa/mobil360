import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { createClient } from "@supabase/supabase-js";
import sharp from "sharp";
import { authOptions } from "../../../lib/auth";
import { requireCsrfFromRequest } from "../../../lib/csrf";
import { getServerEnv } from "../../../lib/env";
import { createApiResponder } from "../../../lib/observability";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_WIDTH = 1600;

const folderMap: Record<string, string> = {
  sales: "sales",
  car: "cars",
  promo: "promos",
  testimonial: "testimonials"
};

function buildSupabaseClient() {
  const env = getServerEnv();
  const supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    throw new Error("Supabase environment variables are missing");
  }
  return createClient(supabaseUrl, serviceKey);
}

async function optimizeImage(file: File) {
  const arrayBuffer = await file.arrayBuffer();
  const inputBuffer = Buffer.from(arrayBuffer);

  let optimized = await sharp(inputBuffer)
    .resize({ width: MAX_WIDTH, withoutEnlargement: true })
    .webp({ quality: 80 })
    .toBuffer();

  if (optimized.length > 400 * 1024) {
    optimized = await sharp(inputBuffer)
      .resize({ width: MAX_WIDTH, withoutEnlargement: true })
      .webp({ quality: 70 })
      .toBuffer();
  }

  return optimized;
}

export async function POST(req: Request) {
  const api = createApiResponder(req);
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return api.json({ error: "Unauthorized" }, { status: 401 });
    }
    const role = session.user?.role;
    const allowedRoles = ["owner", "sales", "admin"]; // admin disamakan sebagai owner
    if (!role || !allowedRoles.includes(role)) {
      return api.json({ error: "Forbidden" }, { status: 403 });
    }

    const form = await req.formData();
    if (!(await requireCsrfFromRequest(req, form.get("csrfToken") as string | null))) {
      return api.json({ error: "Invalid CSRF token" }, { status: 400 });
    }
    const files = form.getAll("file");
    if (files.length > 1) {
      return api.json({ error: "Hanya boleh mengunggah 1 file" }, { status: 400 });
    }
    const file = files[0] ?? form.get("file");
    const imageType = (form.get("imageType") as string | null) || "misc";

    if (!file || !(file instanceof File)) {
      return api.json({ error: "File tidak ditemukan" }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return api.json({ error: "Ukuran file maksimal 10MB" }, { status: 400 });
    }

    if (!file.type.startsWith("image/")) {
      return api.json({ error: "Hanya file gambar yang diperbolehkan" }, { status: 400 });
    }

    const buffer = await optimizeImage(file);

    const folder = folderMap[imageType] || "misc";
    const fileName = `img-${Date.now()}-${Math.random().toString(16).slice(2)}.webp`;
    const filePath = `${folder}/${fileName}`;

    const supabase = buildSupabaseClient();
    const bucket = getServerEnv().SUPABASE_STORAGE_BUCKET_NAME || "mobil360-images";

    const { error: uploadError } = await supabase.storage.from(bucket).upload(filePath, buffer, {
      contentType: "image/webp",
      cacheControl: "3600",
      upsert: false
    });

    if (uploadError) {
      console.error("Supabase upload error:", uploadError);
      return api.json({ error: uploadError.message }, { status: 500 });
    }

    const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
    if (!data?.publicUrl) {
      console.error("Supabase public URL error for path:", filePath);
      return api.json({ error: "Gagal mendapatkan URL publik" }, { status: 500 });
    }

    return api.json({ url: data.publicUrl });
  } catch (err: any) {
    console.error("Upload error:", err);
    return api.json({ error: err.message || "Upload gagal" }, { status: 500 });
  }
}
