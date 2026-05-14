import { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import prisma from "./prisma";

// Validate required environment variables
if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
  console.error('[auth] Missing required Google OAuth environment variables');
}

if (!process.env.NEXTAUTH_SECRET) {
  console.error('[auth] Missing NEXTAUTH_SECRET environment variable');
}

export const authOptions: NextAuthOptions = {
  adapter: PrismaAdapter(prisma),
  providers: [
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET ? [
      GoogleProvider({
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        authorization: {
          params: {
            prompt: "select_account",
          },
        },
      })
    ] : []),
  ],
  events: {
    async createUser({ user }) {
      // Assign CUSTOMER role to new OAuth users
      try {
        let customerRole = await prisma.role.findFirst({
          where: { name: "CUSTOMER" },
        });

        if (!customerRole) {
          customerRole = await prisma.role.create({
            data: { name: "CUSTOMER" },
          });
        }

        await prisma.user.update({
          where: { id: user.id },
          data: {
            roleId: customerRole.id,
            firstName: user.name?.split(' ')[0] || '',
            lastName: user.name?.split(' ').slice(1).join(' ') || '',
          },
        });
      } catch (error) {
        console.error("Error assigning role to new user:", error);
      }
    },
  },
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider === "google") {
        try {
          // Check if user exists (they might be created by the adapter already)
          const existingUser = await prisma.user.findUnique({
            where: { email: user.email! },
            include: { role: true },
          });

          if (existingUser) {
            // Update existing user info
            if (!existingUser.roleId) {
              // User doesn't have a role, assign CUSTOMER role
              const customerRole = await prisma.role.findFirst({
                where: { name: "CUSTOMER" },
              });

              if (!customerRole) {
                // Create CUSTOMER role if it doesn't exist
                const newRole = await prisma.role.create({
                  data: { name: "CUSTOMER" },
                });

                await prisma.user.update({
                  where: { email: user.email! },
                  data: {
                    roleId: newRole.id,
                    firstName: (profile as any)?.given_name || user.name?.split(' ')[0] || '',
                    lastName: (profile as any)?.family_name || user.name?.split(' ').slice(1).join(' ') || '',
                  },
                });
              } else {
                await prisma.user.update({
                  where: { email: user.email! },
                  data: {
                    roleId: customerRole.id,
                    firstName: (profile as any)?.given_name || user.name?.split(' ')[0] || '',
                    lastName: (profile as any)?.family_name || user.name?.split(' ').slice(1).join(' ') || '',
                  },
                });
              }
            } else {
              // Just update the user info
              await prisma.user.update({
                where: { email: user.email! },
                data: {
                  firstName: (profile as any)?.given_name || existingUser.firstName || user.name?.split(' ')[0] || '',
                  lastName: (profile as any)?.family_name || existingUser.lastName || user.name?.split(' ').slice(1).join(' ') || '',
                },
              });
            }
            return true;
          }
        } catch (error) {
          console.error("Error in signIn callback:", error);
          return false;
        }
      }
      return true;
    },
    async session({ session, user }) {
      try {
        // Get user with role information
        const dbUser = await prisma.user.findUnique({
          where: { email: session.user.email! },
          include: {
            role: true,
            partner: true
          },
        });

        if (dbUser) {
          session.user.id = dbUser.id;
          session.user.role = dbUser.role?.name || 'CUSTOMER';
          session.user.firstName = dbUser.firstName;
          session.user.lastName = dbUser.lastName;
          session.user.phone = dbUser.phone;
          session.user.approvalStatus = dbUser.partner?.approvalStatus;

          // Add location info for specific roles
          if (dbUser.role?.name === 'COUNTRY_HEAD') {
            session.user.locationCountryId = dbUser.locationCountryId;
          }
          if (dbUser.role?.name === 'SUBLOCATION_PARTNER') {
            session.user.locationCountryId = dbUser.locationCountryId;
            session.user.locationIds = dbUser.locationIds;
          }
        }
      } catch (error) {
        console.error("Error in session callback:", error);
      }

      return session;
    },
  },
  session: {
    strategy: "database",
  },
  pages: {
    signIn: "/auth/login",
    error: "/auth/error",
  },
  debug: process.env.NODE_ENV === "development" && !!process.env.NEXTAUTH_DEBUG,
  secret: process.env.NEXTAUTH_SECRET,
};
