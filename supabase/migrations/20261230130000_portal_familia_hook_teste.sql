/* =========================================================
 * PORTAL DA FAMÍLIA: envio do código, versão de TESTE
 *
 * APLICADO em 2026-12-30 e ligado em Authentication > Hooks >
 * Send SMS hook (Postgres, public.family_sms_hook_teste).
 *
 * Não envia nada. Serve para o login por celular funcionar com os
 * "Test phone numbers" (código fixo, com data de validade) sem Twilio.
 * Números reais não recebem código enquanto este hook estiver ligado.
 * Trocar pelo hook HTTPS da Edge Function family-otp-whatsapp quando a
 * Evolution estiver pronta, e depois apagar esta função.
 * =======================================================*/
create or replace function public.family_sms_hook_teste(event jsonb)
returns jsonb
language plpgsql
as $$
begin
  return '{}'::jsonb;
end;
$$;

grant execute on function public.family_sms_hook_teste(jsonb) to supabase_auth_admin;
revoke execute on function public.family_sms_hook_teste(jsonb) from authenticated, anon, public;
