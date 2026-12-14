// One-time helper: creates the login signing keys and saves them to your Convex dev deployment.
// Run:  node setup-keys.mjs
import { exportJWK, exportPKCS8, generateKeyPair } from "jose";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const convexCli = fileURLToPath(new URL("./node_modules/convex/bin/main.js", import.meta.url));

const keys = await generateKeyPair("RS256", { extractable: true });
const privateKey = (await exportPKCS8(keys.privateKey)).trimEnd().replace(/\n/g, " ");
const jwks = JSON.stringify({ keys: [{ use: "sig", ...(await exportJWK(keys.publicKey)) }] });

if (process.argv.includes("--dry")) {
  console.log("generated OK", privateKey.length, jwks.length);
  process.exit(0);
}

const set = (name, value) => execFileSync(process.execPath, [convexCli, "env", "set", name, "--", value], { stdio: "inherit" });
set("JWT_PRIVATE_KEY", privateKey);
set("JWKS", jwks);
console.log("\nDone. Login keys are saved.");
