/*
 * Liga a pasta conteudo/ à pasta particular do Google Drive e prepara o
 * Python da arte neste computador. Pode rodar de novo sem estragar nada.
 *
 *   node scripts/conteudo/preparar.mjs "G:\Meu Drive\Conteudo Instagram"
 */
import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, realpathSync, symlinkSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const LINK = join(ROOT, "conteudo");
const VENV = join(ROOT, ".venv-conteudo");
const NEEDED = ["CLAUDE.md", "requirements.txt", "modelos/caminhos.py", "dados/escola.md", "meses", "fotos"];

export const missingIn = (folder) => NEEDED.filter((name) => !existsSync(join(folder, name)));

// O que fazer com conteudo/: criar a ligação, nada (já está certa) ou parar
export function linkAction(link, target) {
  const stat = lstatSync(link, { throwIfNoEntry: false });
  if (!stat) return "criar";
  if (!stat.isSymbolicLink()) throw new Error("conteudo/ já existe como pasta comum. Passe o conteúdo para o Drive e guarde a pasta antiga com outro nome antes de ligar.");
  if (realpathSync(link) !== realpathSync(target)) throw new Error("conteudo/ já está ligada a outra pasta.");
  return "nada";
}

const run = (command, args) => execFileSync(command, args, { cwd: ROOT, stdio: "inherit" });

function main([folder]) {
  if (!folder) throw new Error('Diga a pasta do Drive: node scripts/conteudo/preparar.mjs "G:\\Meu Drive\\Conteudo Instagram"');
  const target = resolve(folder);
  const missing = missingIn(target);
  if (missing.length) throw new Error(`A pasta não é a base de arte, ou o Drive ainda não terminou de baixar. Falta: ${missing.join(", ")}.`);

  // Sem esta proteção as fotos poderiam ir para o repositório público
  try {
    execFileSync("git", ["check-ignore", "-q", "conteudo/CLAUDE.md"], { cwd: ROOT });
  } catch {
    throw new Error("O git não está ignorando conteudo/. Nada foi feito.");
  }

  if (linkAction(LINK, target) === "criar") symlinkSync(target, LINK, "junction");
  console.log(`conteudo/ ligada a ${target}`);

  const python = join(VENV, process.platform === "win32" ? "Scripts/python.exe" : "bin/python");
  if (!existsSync(python)) {
    if (process.platform === "win32") run("py", ["-3.12", "-m", "venv", VENV]);
    else run("python3.12", ["-m", "venv", VENV]);
    run(python, ["-m", "pip", "install", "-q", "--upgrade", "pip"]);
  }
  console.log("Instalando o que falta do Python (na primeira vez demora)...");
  run(python, ["-m", "pip", "install", "-q", "--timeout", "60", "--retries", "10", "--resume-retries", "30", "-r", join(LINK, "requirements.txt")]);
  console.log("Pronto. No Claude Code, use /conteudo.");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    console.error(`Preparar conteúdo: ${error.message}`);
    process.exitCode = 1;
  }
}
