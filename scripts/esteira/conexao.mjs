/*
 * Conexão dos scripts com o banco, só pelas funções que pedem a chave
 * do Meu quadro. A chave fica em .env.esteira (fora do git).
 */
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

// Pasta do projeto, de onde quer que o script seja chamado
const fromRoot = (file) => fileURLToPath(new URL(`../../${file}`, import.meta.url));

export function parseEnv(text) {
  return Object.fromEntries(
    text
      .split(/\r?\n/)
      .map((line) => line.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/))
      .filter(Boolean)
      .map(([, name, value]) => [name, value.replace(/^(["'])(.*)\1$/, "$2")]),
  );
}

/* Chama as funções do banco que pedem chave. Usada também pela ponte das Conversas. */
export function caller({ url, apikey, key }) {
  if (!url || !apikey) throw new Error("Faltam os dados do Supabase no .env.");

  return async (name, params = {}) => {
    const response = await fetch(`${url}/rest/v1/rpc/${name}`, {
      method: "POST",
      headers: { apikey, "Content-Type": "application/json" },
      body: JSON.stringify({ p_key: key, ...params }),
      signal: AbortSignal.timeout(15_000),
    });
    const text = await response.text();
    if (!response.ok) {
      let message = `erro ${response.status}`;
      try {
        message = JSON.parse(text).message ?? message;
      } catch {
        // resposta sem JSON: fica o número do erro
      }
      throw new Error(message);
    }
    return text ? JSON.parse(text) : null;
  };
}

export function connect() {
  const env = [".env", ".env.esteira"].map(fromRoot).filter(existsSync).reduce((all, file) => ({ ...all, ...parseEnv(readFileSync(file, "utf8")) }), {});
  const { VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: apikey, ESTEIRA_CHAVE: key } = env;
  if (!key) throw new Error("Falta a chave: no Meu quadro, abra Esteira, copie a linha e salve em .env.esteira.");

  return caller({ url, apikey, key });
}
