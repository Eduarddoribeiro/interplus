# Conteúdo do Instagram em mais de um computador

A pasta `conteudo/` mora numa pasta **particular** do Google Drive da escola. Cada computador tem uma ligação para ela; nada dela vai para o GitHub.

| Aparelho | Uso |
| --- | --- |
| Celular | pedir: card "Arte: ..." no Meu quadro, em Em andamento. Ver as artes: aplicativo do Drive, em `meses/` |
| Computador | fazer: Claude Code aberto na pasta do projeto, com `/conteudo` ou `/conteudo vigiar` |

## Preparar um computador

1. Instalar Git, Node 24, Python 3.12, Google Chrome, Claude Code e **Google Drive para computador**, com a conta da escola.
2. No Drive, marcar a pasta do conteúdo como **disponível off-line** e esperar terminar de baixar.
3. Baixar o projeto do GitHub e rodar `npm install`.
4. Criar o `.env` (igual ao do outro computador) e o `.env.esteira`, com a **mesma** chave. Não trocar a chave: isso derruba o outro computador.
5. `node scripts/conteudo/preparar.mjs "G:\Meu Drive\Conteudo Instagram"`
6. Abrir o Claude Code na pasta do projeto, aceitar o servidor `meu-quadro` e pedir `/conteudo`.

## Cuidados

- **Um computador vigiando por vez.** Com dois, o mesmo card é feito duas vezes.
- Esperar o Drive terminar de sincronizar antes de trocar de computador.
- A pasta nunca recebe link público: há fotos de crianças. Compartilhar só com pessoas da equipe, pelo nome.
- Python (`.venv-conteudo/`), rascunhos e modelo de recorte ficam em cada computador, fora do Drive.
- Chave e senha nunca vão para o Drive.

## Se a arte não sair

- **O Python fecha sozinho, sem mensagem:** Windows com o Visual C++ antigo não roda o `onnxruntime` novo. O `requirements.txt` da pasta já fixa a versão 1.19.2, que funciona.
- **"Falta: ..." ao preparar:** o Drive ainda não baixou tudo, ou o caminho não é o da pasta certa.
