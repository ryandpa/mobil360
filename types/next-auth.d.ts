import NextAuth, { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role?: string | null;
      salesId?: number | null;
    } & DefaultSession["user"];
  }

  interface User {
    role?: string | null;
    salesId?: number | null;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: string | null;
    salesId?: number | null;
  }
}
