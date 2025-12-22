import { z } from "zod";

const phoneRegex = /^[0-9+(). -]{8,20}$/;
const safeString = (max: number) => z.string().trim().max(max);

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
});

export const carSchema = z.object({
  name: z.string().min(2).max(100),
  brand: z.string().min(2).max(100),
  model: z.string().min(1).max(100),
  year: z.coerce.number().int().gte(1990),
  priceOtr: z.coerce.number().int().positive(),
  transmission: z.string().min(3).max(50),
  color: z.string().max(80).optional().nullable(),
  description: z.string().max(800).optional().nullable(),
  imageUrl: z.string().url().optional().nullable(),
  isAvailable: z.coerce.boolean().optional().default(true)
});

export const promoSchema = z.object({
  title: z.string().trim().min(1, "Judul wajib diisi").max(140),
  description: z.string().trim().min(1, "Deskripsi wajib diisi").max(800),
  validUntil: z.string().trim().optional().nullable()
});

export const testimonialSchema = z.object({
  customerName: z.string().trim().min(2, "Nama minimal 2 karakter").max(100),
  message: z.string().trim().min(5, "Pesan minimal 5 karakter").max(600),
  rating: z.coerce.number().int().min(1, "Rating minimal 1").max(5, "Rating maksimal 5"),
  photoUrl: z.string().trim().url("URL foto tidak valid").optional().nullable()
});

export const leadSchema = z.object({
  salesId: z.coerce.number().int(),
  name: safeString(100).min(2),
  phone: z.string().regex(phoneRegex, "Nomor telepon tidak valid"),
  email: z.string().email().max(150).optional().nullable(),
  city: safeString(100).optional().nullable(),
  carInterest: safeString(120).optional().nullable(),
  message: safeString(800).optional().nullable(),
  source: z.string().min(2).max(50)
});

export const profileSchema = z.object({
  name: safeString(100).min(2),
  phone: z.string().regex(phoneRegex, "Nomor telepon tidak valid"),
  whatsapp: z.string().regex(phoneRegex, "Nomor WhatsApp tidak valid"),
  email: z.string().email().max(150).optional().nullable(),
  city: safeString(100).min(2),
  dealership: safeString(140).optional().nullable(),
  photoUrl: z.string().url().optional().nullable(),
  bio: safeString(800).optional().nullable()
});

export type LoginInput = z.infer<typeof loginSchema>;
export type CarInput = z.infer<typeof carSchema>;
export type PromoInput = z.infer<typeof promoSchema>;
export type TestimonialInput = z.infer<typeof testimonialSchema>;
export type LeadInput = z.infer<typeof leadSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
