/* Documentação que mente é pior que nenhuma: estes testes a comparam com o código. */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

const read = (path) => readFileSync(path, "utf8");
const guides = ["CLAUDE.md", "supabase/CLAUDE.md", ...readdirSync("src", { recursive: true })
  .map((path) => `src/${path.replaceAll("\\", "/")}`)
  .filter((path) => path.endsWith("CLAUDE.md"))];

describe("documentação do projeto", () => {
  it("o guia raiz continua curto", () => {
    expect(read("CLAUDE.md").split("\n").length).toBeLessThan(150);
  });

  it.each(guides)("%s só aponta para documento que existe", (guide) => {
    const links = [...read(guide).matchAll(/`((?:docs|supabase|scripts)\/[\w./-]+\.\w+|[A-Z]+\.md)`/g)].map((m) => m[1]);
    expect(links.filter((path) => !existsSync(path))).toEqual([]);
  });

  it("toda regra de negócio está no índice do guia raiz", () => {
    const rules = readdirSync("docs/regras-negocio").filter((name) => !name.startsWith("_"));
    expect(rules.filter((name) => !read("CLAUDE.md").includes(`docs/regras-negocio/${name}`))).toEqual([]);
  });

  it("todo SQL tem a situação registrada", () => {
    const files = readdirSync("supabase/migrations").filter((name) => name.endsWith(".sql"));
    expect(files.filter((name) => !read("docs/operacao/banco.md").includes(name))).toEqual([]);
  });

  it("toda rota do App.jsx está em docs/rotas.md", () => {
    const routes = [...read("src/App.jsx").matchAll(/path="([^"]+)"/g)]
      .map((match) => (match[1].startsWith("/") ? match[1] : `/admin/${match[1]}`))
      .filter((path) => !path.startsWith("/admin/administration"));
    expect(routes.filter((path) => !read("docs/rotas.md").includes(`\`${path}\``))).toEqual([]);
  });
});
