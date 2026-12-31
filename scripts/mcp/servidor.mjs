// MCP do Meu quadro, no computador (ver docs/operacao/mcp.md). A saída padrão
// é do protocolo: nada de console.log aqui.
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import { connect } from "../esteira/conexao.mjs";
import { createServer } from "./quadro.mjs";

// Conecta a cada pedido: sem chave, a ferramenta responde como ligar, em vez de o servidor cair
const rpc = async (name, params) => connect()(name, params);

await createServer(rpc).connect(new StdioServerTransport());
