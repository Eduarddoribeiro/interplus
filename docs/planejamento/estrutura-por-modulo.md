# Código organizado por módulo

Status: proposta, não começou.

## Por quê

No ERP cada módulo tem sua pasta, com a regra junto. Aqui o código está separado por tipo: mexer em Eventos passa por `pages`, `services`, `helpers` e `constants`. É fácil esquecer um deles, e o guia do módulo não abre sozinho.

## Como ficaria

```
src/modules/<modulo>/
  CLAUDE.md     alarmes do módulo; aponta para docs/regras-negocio
  regras/       funções puras e constantes, com teste ao lado
  dados.js      único arquivo do módulo que fala com o Supabase
  telas/        páginas e componentes
```

Módulos: captacao, alunos, eventos, ficha-da-familia, portal-da-familia, tarefas, meu-quadro, pesquisa, cadastros. O que é de todos continua em `src/admin/ui`, `src/helpers` e `src/lib`.

## Passos

1. Mesclar ou fechar os PRs antigos (#21, #64, #71, #80): mover arquivo com PR aberto gera conflito.
2. Um PR por módulo, só mudança de lugar, começando por Meu quadro (o menor e mais novo).
3. A cada módulo, tirar suas exceções de `scripts/projeto/arquitetura.test.js`.

## Fora do escopo

Trocar de tecnologia (NestJS, Next.js, TypeScript). O Supabase já faz o papel da API, e reescrever poria em risco o que a escola usa todo dia.
