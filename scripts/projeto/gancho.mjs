// Executa uma trava: node gancho.mjs <comando|commit|push> [arquivo]
import { readFileSync } from "node:fs";
import { commandProblem, commitProblem, pushProblem } from "./regras.mjs";

const [kind, file] = process.argv.slice(2);
let problem = null;

if (kind === "commit") problem = commitProblem(readFileSync(file, "utf8"));
if (kind === "push") problem = pushProblem(readFileSync(0, "utf8"));
if (kind === "comando") {
  try {
    problem = commandProblem(JSON.parse(readFileSync(0, "utf8"))?.tool_input?.command ?? "");
  } catch {
    problem = null; // entrada que não é do Claude Code
  }
}

if (problem) {
  process.stderr.write(`Barrado pela trava do projeto: ${problem}.\n`);
  process.exit(2);
}
