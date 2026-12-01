import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export const { handlers, signIn, signOut, auth } = NextAuth({
  trustHost: true,
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  providers: [
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const user = await prisma.user.findUnique({
          where: { email: credentials.email as string },
        });

        if (!user || !user.passwordHash) {
          return null;
        }

        const isValid = await bcrypt.compare(
          credentials.password as string,
          user.passwordHash
        );

        if (!isValid) {
          return null;
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        };
      },
    }),
  ],
  callbacks: {
    async authorized() {
      // Allow all routes - we handle protection client-side with SessionGuard
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.id = user.id as string;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.role = token.role as string;
        session.user.id = token.id as string;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
});

/**API route authentication helpers*/

export type UserRole = 'ADMIN' | 'KITCHEN'

interface AuthResult {
  authenticated: boolean
  role?: string
  userId?: string
  error?: string
}

/**check if request is authenticated and has required role*/
export async function checkAuth(
  allowedRoles: UserRole[]
): Promise<AuthResult> {
  try {
    const session = await auth();

    if (!session?.user) {
      return { authenticated: false, error: 'Not authenticated' }
    }

    const userRole = session.user.role as string

    if (!allowedRoles.includes(userRole as UserRole)) {
      return { 
        authenticated: false, 
        role: userRole,
        error: 'Insufficient permissions' 
      }
    }

    return {
      authenticated: true,
      role: userRole,
      userId: session.user.id as string,
    }
  } catch (error) {
    console.error('Auth check error:', error)
    return { authenticated: false, error: 'Authentication error' }
  }
}

/**quick check for ADMIN only routes*/
export async function requireAdmin(): Promise<AuthResult> {
  return checkAuth(['ADMIN'])
}

/**Quick check for KITCHEN or ADMIN routes*/
export async function requireKitchenOrAdmin(): Promise<AuthResult> {
  return checkAuth(['KITCHEN', 'ADMIN'])
}
