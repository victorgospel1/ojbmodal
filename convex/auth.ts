import { convexAuth } from "@convex-dev/auth/server";
import { Password } from "@convex-dev/auth/providers/Password";
import { env } from "./env";

// Admin-only authentication. Only the address in the ADMIN_EMAIL Convex env var
// can ever sign up or sign in. Customers check out as guests and never need an account.
export const { auth, signIn, signOut, store, isAuthenticated } = convexAuth({
  providers: [
    Password({
      profile(params) {
        const email = String(params.email ?? "").trim().toLowerCase();
        const admin = (env("ADMIN_EMAIL") ?? "").trim().toLowerCase();
        if (!admin) throw new Error("ADMIN_EMAIL is not configured on the server.");
        if (email !== admin) throw new Error("This email is not allowed to access the admin.");
        return { email };
      },
    }),
  ],
});
