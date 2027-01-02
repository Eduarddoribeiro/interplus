# Conversas: ligar o WhatsApp

Tudo roda no computador da escola, sem custo: a Evolution API (Docker) fala com o WhatsApp, e a ponte leva as mensagens ao CRM.

```
WhatsApp ⇄ Evolution (Docker, 127.0.0.1:8085) ⇄ ponte (Node, 127.0.0.1:8086) ⇄ funções whatsapp_ponte_* ⇄ CRM
```

## Primeira vez

1. Aplicar `20270102120000_conversas.sql` e conferir (abaixo).
2. No CRM, abrir Conversas, **Conectar** e salvar a linha em `.env.whatsapp`, na pasta do projeto.
3. Com o Docker Desktop aberto, rodar `npm run conversas`. Na primeira vez baixa a Evolution (cerca de 400 MB) e cria as senhas locais sozinho.
4. No CRM, em **Ver conexão**, adicionar cada número com o nome da unidade. O QR Code aparece em alguns segundos. No celular daquele número: Aparelhos conectados, Conectar um aparelho.

Depois disso, basta rodar `npm run conversas` ao ligar o computador.

## Saber

- `.env.whatsapp` está fora do git. Nunca colar no chat nem pôr no Drive.
- A Evolution fica na **2.3.8**: a partir da 2.4.0 ela exige ativar licença.
- Ela guarda uma cópia das mensagens no volume `conversas_banco`, neste computador. Apagar a conversa no CRM não apaga essa cópia.
- Trocar a chave ou Desligar corta a ponte na hora. Para tirar o aparelho de vez, desconecte também no celular.
- Número novo ou desligado no CRM: a ponte percebe sozinha em segundos, sem mexer em arquivo.
- Cada celular precisa ligar com internet de vez em quando: o WhatsApp desconecta os aparelhos depois de 14 dias sem ele.
- Parar: Ctrl+C na janela e `docker compose -p conversas stop`.

## Conferir o SQL (só leitura, sem dado pessoal)

```sql
select
  (select count(*) from pg_class where relname in ('whatsapp_bridges','whatsapp_links','whatsapp_chats','whatsapp_messages') and relrowsecurity) as tabelas_com_rls,
  (select count(*) from pg_proc where pronamespace = 'public'::regnamespace and proname like 'whatsapp\_%') as funcoes,
  has_table_privilege('anon', 'public.whatsapp_messages', 'select') as publico_le,
  has_function_privilege('anon', 'public.whatsapp_send(uuid, text, text)', 'execute') as publico_envia;
```

Esperado: `4`, `16`, `false`, `false`.

### Áudio, foto e documento (`20270102130000_conversas_midia.sql`)

```sql
select
  (select count(*) from pg_proc where pronamespace = 'public'::regnamespace and proname like 'whatsapp\_%') as funcoes,
  (select public from storage.buckets where id = 'conversas') as bucket_publico,
  (select count(*) from pg_policies where schemaname = 'storage' and policyname like 'conversas\_%') as policies,
  has_function_privilege('anon', 'public.whatsapp_file_request(uuid)', 'execute') as publico_pede;
```

Esperado: `22`, `false`, `3`, `false`.

Desfazer só esta parte (antes, esvaziar e apagar o bucket `conversas` no painel do Supabase, em Storage):

```sql
begin;
drop policy conversas_insert on storage.objects;
drop policy conversas_read on storage.objects;
drop policy conversas_delete on storage.objects;
drop function public.whatsapp_file_request(uuid), public.whatsapp_files_forget(uuid[]), public.whatsapp_ponte_detalhe(text, uuid, text, jsonb),
  public.whatsapp_ponte_arquivos(text, uuid[]), public.whatsapp_ponte_arquivo_pronto(text, uuid, boolean), public.whatsapp_upload_open(text);
alter table public.whatsapp_messages drop column file, drop column file_status, drop column file_path, drop column file_at;
commit;
```

## Desfazer tudo

Apaga as conversas guardadas no CRM. Contatos e alunos não mudam.

```sql
begin;
drop table public.whatsapp_messages, public.whatsapp_chats, public.whatsapp_links, public.whatsapp_bridges;
drop function public.whatsapp_chat_key(text), public.whatsapp_key_create(), public.whatsapp_status(), public.whatsapp_key_revoke(),
  public.whatsapp_number_save(text, uuid), public.whatsapp_number_off(uuid), public.whatsapp_send(uuid, text, text), public.whatsapp_start(uuid, text, text),
  public.whatsapp_ponte_owner(text), public.whatsapp_ponte_link(text, uuid), public.whatsapp_ponte_numeros(text),
  public.whatsapp_ponte_situacao(text, uuid, text, text), public.whatsapp_ponte_receber(text, uuid, jsonb), public.whatsapp_ponte_fila(text, uuid[]),
  public.whatsapp_ponte_enviada(text, uuid, text), public.whatsapp_ponte_tique(text, uuid, text, text);
commit;
```
