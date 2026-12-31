import { describe, expect, it } from "vitest";
import { commandProblem, commitProblem, pushProblem } from "./regras.mjs";

describe("travas do projeto", () => {
  it.each([
    "git push origin main",
    "git -c http.sslBackend=schannel push origin HEAD:main",
    "git push --force origin feat/x",
    "git commit --no-verify -m 'x'",
    "npx supabase db push",
    "supabase db query --linked 'select 1'",
  ])("barra: %s", (command) => expect(commandProblem(command)).toBeTruthy());

  it.each([
    "git push -u origin feat/main-menu",
    "git push origin fix/x && git checkout main",
    "git fetch origin main",
    "gh pr create --base main --title 'x'",
    'git commit -m "docs: explica o supabase db push e o --linked"',
    "cat <<'EOF'\ngit push origin main\nEOF",
  ])("deixa passar: %s", (command) => expect(commandProblem(command)).toBeNull());

  it("cobra o padrão no título do commit", () => {
    expect(commitProblem("feat(tarefas): adiciona o quadro\n\ncorpo")).toBeNull();
    expect(commitProblem("Merge branch 'x'")).toBeNull();
    expect(commitProblem("ajustes")).toBeTruthy();
  });

  it("barra push na main, qualquer que seja o branch local", () => {
    expect(pushProblem("refs/heads/feat/x abc refs/heads/main def\n")).toBeTruthy();
    expect(pushProblem("refs/heads/feat/x abc refs/heads/feat/x def\n")).toBeNull();
  });
});
