/* Camadas de docs/arquitetura.md: tela → serviço → banco; regra não fala com ninguém. */
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Dívida conhecida: já falava direto com o Supabase. A lista só diminui.
const DIRECT = [
  "src/admin/components/ProtectedRoute.jsx",
  "src/admin/pages/ContactDetails.jsx",
  "src/admin/pages/Login.jsx",
  "src/components/family/FamilyLogin.jsx",
  "src/pages/FamilyPortal.jsx",
  "src/pages/Landing.jsx",
];

const files = readdirSync("src", { recursive: true })
  .map((path) => `src/${path.replaceAll("\\", "/")}`)
  .filter((path) => /\.jsx?$/.test(path) && !path.endsWith(".test.js"));
const read = (path) => readFileSync(path, "utf8");

describe("camadas", () => {
  it("só o serviço importa o cliente do Supabase", () => {
    const direct = files.filter(
      (path) => !/^src\/(services|lib|demo)\//.test(path) && /import \{[^}]*\bsupabase\b[^}]*\} from/.test(read(path)),
    );
    expect(direct.sort()).toEqual(DIRECT);
  });

  it("regra não importa serviço nem tela", () => {
    const wrong = files.filter(
      (path) => /^src\/(helpers|constants)\//.test(path) && /from "[^"]*(services|admin|components|pages)\//.test(read(path)),
    );
    expect(wrong).toEqual([]);
  });

  it("serviço não importa React nem tela", () => {
    const wrong = files.filter(
      (path) => /^src\/services\//.test(path) && /from "(react|[^"]*(admin|components|pages)\/[^"]*)"/.test(read(path)),
    );
    expect(wrong).toEqual([]);
  });
});
