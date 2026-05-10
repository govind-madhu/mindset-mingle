import NextAuth from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
      role?: string;
      firstName?: string | null;
      lastName?: string | null;
      phone?: string | null;
      locationCountryId?: string | null;
      locationIds?: string[];
      approvalStatus?: string;
    };
  }

  interface User {
    id: string;
    name?: string | null;
    email?: string | null;
    image?: string | null;
    role?: string;
    firstName?: string | null;
    lastName?: string | null;
    phone?: string | null;
    locationCountryId?: string | null;
    locationIds?: string[];
    approvalStatus?: string;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role?: string;
    locationCountryId?: string | null;
    locationIds?: string[];
  }
}
