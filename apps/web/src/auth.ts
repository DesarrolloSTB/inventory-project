import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { loginSchema, type UserRole } from "@inventory/schemas";
import { clearLoginAttempts, findUserByCredentials, takeLoginAttempt } from "@/modules/auth/server";

declare module "next-auth" {
  interface User {
    role?: UserRole;
  }
}

/** More than 5 attempts in a minute. The login form reads the code. */
class TooManyAttempts extends CredentialsSignin {
  code = "too_many_attempts";
}

/**
 * Auth.js (ADR-0004): email and password, with the session in an
 * encrypted cookie (JWT, HttpOnly, SameSite=Lax, Secure over HTTPS). The secret is AUTH_SECRET.
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true, // the app is not on Vercel in the demo: use the Host of the request
  session: { strategy: "jwt", maxAge: 8 * 60 * 60 },
  pages: { signIn: "/login" },
  logger: {
    // A wrong password is not a failure of the server: it does not go to the log.
    error(error) {
      if (!(error instanceof CredentialsSignin)) console.error(error);
    },
  },
  providers: [
    Credentials({
      credentials: { email: { type: "email" }, password: { type: "password" } },
      async authorize(input) {
        const parsed = loginSchema.safeParse(input);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;
        if (!takeLoginAttempt(email)) throw new TooManyAttempts();
        const user = await findUserByCredentials(email, password);
        if (user) clearLoginAttempts(email);
        return user;
      },
    }),
  ],
  callbacks: {
    // `user` only comes at sign-in; later calls keep what the token has.
    jwt({ token, user }) {
      if (user) token.role = user.role;
      return token;
    },
    // The role is for display. lib/authz.ts reads the current one from the database.
    session({ session, token }) {
      session.user.id = token.sub ?? "";
      session.user.role = token.role as UserRole;
      return session;
    },
  },
});
