/*
 * Regras das travas do projeto, puras para o teste. Usadas pelos
 * ganchos do git (.githooks) e pelo gancho do Claude Code.
 */
const COMMANDS = [
  [/\bgit\b[^\n;&|]*--no-verify\b/, "não pular os ganchos do git: corrija o que o gancho barrou"],
  [/\bgit\b[^\n;&|]*\spush\b[^\n;&|]*(\s-f\b|--force(?!-with-lease))/, "push forçado reescreve o histórico"],
  [
    /\bgit\b[^\n;&|]*\spush\b[^\n;&|]*\s(\+|[\w./-]+:)?(refs\/heads\/)?main(\s|$|[;&|])/,
    "push direto na main: abra um PR",
  ],
  [/\bsupabase\b[^\n;&|]*\sdb\s+(push|reset)\b/, "o banco é produção: o usuário executa o SQL (docs/operacao/banco.md)"],
  [/\bsupabase\b[^\n;&|]*--linked\b/, "o banco é produção: o usuário executa o SQL (docs/operacao/banco.md)"],
];

// Texto entre aspas e corpo de heredoc (mensagem, corpo de PR) não é comando
const bare = (command) =>
  command
    .replace(/<<-?\s*['"]?(\w+)['"]?[^\n]*\n[\s\S]*?\n\s*\1[ \t]*(?=\n|$)/g, "<<TEXTO")
    .replace(/'[^']*'|"(?:\\.|[^"\\])*"/g, "''");

// Motivo da recusa, ou null
export function commandProblem(command) {
  const text = bare(command);
  return COMMANDS.find(([pattern]) => pattern.test(text))?.[1] ?? null;
}

const COMMIT = /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([\w/-]+\))?!?: \S/;

export function commitProblem(message) {
  const title = message.split(/\r?\n/).find((line) => line.trim() && !line.startsWith("#")) ?? "";
  if (/^(Merge|Revert|fixup!|squash!) ?/.test(title) || COMMIT.test(title)) return null;
  return `título fora do padrão "tipo(escopo): descrição": ${title || "(vazio)"}`;
}

// Entrada do pre-push: "<ref local> <sha> <ref remota> <sha>" por linha
export function pushProblem(input) {
  const toMain = input.split(/\r?\n/).some((line) => line.split(" ")[2] === "refs/heads/main");
  return toMain ? "push direto na main: abra um PR" : null;
}
