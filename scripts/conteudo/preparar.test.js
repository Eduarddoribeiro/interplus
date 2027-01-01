import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { linkAction, missingIn } from "./preparar.mjs";

let base;
beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), "conteudo-"));
  ["drive", "outra", "comum"].forEach((name) => mkdirSync(join(base, name)));
});
afterEach(() => rmSync(base, { recursive: true, force: true }));

describe("preparar conteúdo", () => {
  it("aponta o que falta na pasta do Drive", () => {
    expect(missingIn(join(base, "drive"))).toContain("modelos/caminhos.py");
  });

  it("liga uma vez e nunca por cima do que já existe", () => {
    const link = join(base, "conteudo");
    expect(linkAction(link, join(base, "drive"))).toBe("criar");
    symlinkSync(join(base, "drive"), link, "junction");
    expect(linkAction(link, join(base, "drive"))).toBe("nada");
    expect(() => linkAction(link, join(base, "outra"))).toThrow("outra pasta");
    expect(() => linkAction(join(base, "comum"), join(base, "drive"))).toThrow("pasta comum");
  });

  it("o repositório público ignora a pasta, mesmo como ligação", () => {
    expect(readFileSync(".gitignore", "utf8").split(/\r?\n/)).toContain("/conteudo");
  });
});
