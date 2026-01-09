-- SQL untuk update tabel Testimonial secara manual

-- 1. Tambah kolom token
ALTER TABLE "Testimonial" ADD COLUMN "token" TEXT;

-- 2. Buat token unik (agar tidak ada link ganda)
CREATE UNIQUE INDEX "Testimonial_token_key" ON "Testimonial"("token");

-- 3. Tambah kolom expiresAt, isUsed, isVisible
ALTER TABLE "Testimonial" ADD COLUMN "expiresAt" TIMESTAMP(3);
ALTER TABLE "Testimonial" ADD COLUMN "isUsed" BOOLEAN DEFAULT false;
ALTER TABLE "Testimonial" ADD COLUMN "isVisible" BOOLEAN DEFAULT false;
