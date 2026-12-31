// Roda no "npm install" e liga os ganchos de .githooks. Sem git (Vercel), segue em frente.
import { execFileSync } from "node:child_process";

try {
  execFileSync("git", ["config", "core.hooksPath", ".githooks"], { stdio: "ignore" });
} catch {
  // instalação fora de um repositório git
}
