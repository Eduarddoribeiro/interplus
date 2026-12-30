/*
 * Envio do código de login do Portal da Família pelo WhatsApp.
 *
 * O Supabase Auth chama esta função no lugar de mandar SMS
 * (Authentication > Hooks > Send SMS hook > HTTPS). Ela:
 *   1. confere a assinatura do Supabase (ninguém mais consegue chamar);
 *   2. só envia se o número estiver na ficha de algum responsável;
 *   3. manda o código pela Evolution API, do número da escola.
 *
 * Responde 200 também quando o número não existe: a tela do login
 * mostra a mesma mensagem nos dois casos.
 *
 * Segredos (supabase secrets set ...), nunca no front nem na Vercel:
 *   SEND_SMS_HOOK_SECRET   "v1,whsec_..." gerado na tela do hook
 *   EVOLUTION_URL          ex.: https://evolution.seudominio.com.br
 *   EVOLUTION_INSTANCE     instância do número que envia códigos
 *   EVOLUTION_API_KEY
 *   (SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY já existem nas funções)
 */
import { Webhook } from "npm:standardwebhooks@1.0.0";
import { createClient } from "npm:@supabase/supabase-js@2";

const hookSecret = (Deno.env.get("SEND_SMS_HOOK_SECRET") ?? "").replace("v1,whsec_", "");

const admin = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  { auth: { persistSession: false } },
);

function message(otp: string) {
  return `Seu código para entrar no Portal da Família: *${otp}*\n\nVale por 5 minutos. Não passe para ninguém: a escola nunca pede esse código.`;
}

Deno.serve(async (req) => {
  const body = await req.text();

  let payload: { user: { phone: string }; sms: { otp: string } };
  try {
    payload = new Webhook(hookSecret).verify(body, Object.fromEntries(req.headers)) as typeof payload;
  } catch {
    return new Response("assinatura inválida", { status: 401 });
  }

  const phone = payload.user.phone.replace(/\D/g, "");

  const { data: known, error } = await admin.rpc("family_phone_exists", { p_phone: phone });
  if (error) {
    console.error("family_phone_exists", error.message);
    return Response.json({ error: { http_code: 500, message: "Falha ao conferir o número." } }, { status: 500 });
  }

  if (!known) return Response.json({});

  const res = await fetch(
    `${Deno.env.get("EVOLUTION_URL")}/message/sendText/${Deno.env.get("EVOLUTION_INSTANCE")}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: Deno.env.get("EVOLUTION_API_KEY")! },
      body: JSON.stringify({ number: phone, text: message(payload.sms.otp) }),
    },
  );

  if (!res.ok) {
    console.error("evolution", res.status, await res.text());
    return Response.json({ error: { http_code: 502, message: "Não foi possível enviar o código." } }, { status: 502 });
  }

  return Response.json({});
});
