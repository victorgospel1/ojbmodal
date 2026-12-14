/** Turns Convex Auth failures into something a human can act on. */
export function errMsgFromAuth(err: unknown, flow: "signIn" | "signUp") {
  const m = err instanceof Error ? err.message : "";
  if (/not allowed|ADMIN_EMAIL/i.test(m)) return "This email is not allowed to access the admin.";
  if (/InvalidAccountId|InvalidSecret|Invalid/i.test(m)) return "Wrong email or password.";
  if (/already exists/i.test(m)) return "An account already exists. Use Sign in instead.";
  if (/password/i.test(m) && flow === "signUp") return "Password must be at least 8 characters.";
  return flow === "signIn" ? "Could not sign in. Check your email and password." : "Could not create the account. Check the details and try again.";
}
