// Classeur TCG — fonction « push » : envoie les notifications en attente à Apple (iPhone) et Google (Android).
// À créer dans Supabase › Edge Functions › « Deploy a new function » › nom : push, puis coller ce fichier.
// Réglage de la fonction : « Verify JWT » DÉSACTIVÉ (elle est protégée par le mot de passe partagé PUSH_SECRET).
//
// Secrets (Edge Functions › Secrets) :
//   PUSH_SECRET   = la valeur de push_secret (SQL : select value from private.settings where key = 'push_secret')
//   APNS_KEY      = tout le contenu du fichier .p8 de la clé « Apple Push Notifications service »
//   APNS_KEY_ID   = l'identifiant de cette clé (10 caractères)
//   APNS_TEAM_ID  = LY6P7K6SP9
//   FCM_SA        = (plus tard, pour Android) le contenu du fichier JSON du compte de service Firebase
import { createClient } from "npm:@supabase/supabase-js@2";
import { importPKCS8, SignJWT } from "npm:jose@5";

const env = (k: string) => Deno.env.get(k) ?? "";
const TOPIC = "fr.arroye.classeurtcg";
const sb = createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });

// clé collée avec ou sans retours à la ligne : on la remet en forme
const pem = (k: string) => { const b = k.replace(/-----[^-]+-----/g, "").replace(/\\n|\s+/g, ""); return `-----BEGIN PRIVATE KEY-----\n${b.match(/.{1,64}/g)!.join("\n")}\n-----END PRIVATE KEY-----`; };
// jeton Apple (valable 1 h, on le refait toutes les 40 min)
let apnsJwt = { v: "", t: 0 };
async function apnsToken() {
  if (apnsJwt.v && Date.now() - apnsJwt.t < 40 * 60e3) return apnsJwt.v;
  const key = await importPKCS8(pem(env("APNS_KEY")), "ES256");
  apnsJwt = { v: await new SignJWT({}).setProtectedHeader({ alg: "ES256", kid: env("APNS_KEY_ID") }).setIssuer(env("APNS_TEAM_ID")).setIssuedAt().sign(key), t: Date.now() };
  return apnsJwt.v;
}
// jeton Google pour Firebase Cloud Messaging (Android)
let fcmTok = { v: "", t: 0, pid: "" };
async function fcmToken() {
  if (fcmTok.v && Date.now() - fcmTok.t < 40 * 60e3) return fcmTok;
  const sa = JSON.parse(env("FCM_SA"));
  const key = await importPKCS8(pem(sa.private_key), "RS256");
  const a = await new SignJWT({ scope: "https://www.googleapis.com/auth/firebase.messaging" }).setProtectedHeader({ alg: "RS256" })
    .setIssuer(sa.client_email).setAudience("https://oauth2.googleapis.com/token").setIssuedAt().setExpirationTime("1h").sign(key);
  const r = await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: a }) });
  const j = await r.json(); if (!j.access_token) throw new Error("fcm auth");
  fcmTok = { v: j.access_token, t: Date.now(), pid: sa.project_id }; return fcmTok;
}

// renvoie "ok", "gone" (appareil à oublier) ou "err"
async function sendIos(token: string, n: Msg) {
  const r = await fetch(`https://api.push.apple.com/3/device/${token}`, {
    method: "POST",
    headers: { authorization: `bearer ${await apnsToken()}`, "apns-topic": TOPIC, "apns-push-type": "alert", "apns-priority": "10" },
    body: JSON.stringify({ aps: { alert: { title: n.title, body: n.body }, sound: "default" }, url: n.url ?? "" }),
  });
  if (r.ok) return "ok";
  const why = (await r.json().catch(() => ({}))).reason ?? "";
  return r.status === 410 || /BadDeviceToken|Unregistered|DeviceTokenNotForTopic/.test(why) ? "gone" : "err:" + r.status + ":" + why;
}
async function sendAndroid(token: string, n: Msg) {
  if (!env("FCM_SA")) return "err:fcm-absent";
  const f = await fcmToken();
  const r = await fetch(`https://fcm.googleapis.com/v1/projects/${f.pid}/messages:send`, {
    method: "POST", headers: { authorization: `Bearer ${f.v}`, "Content-Type": "application/json" },
    body: JSON.stringify({ message: { token, notification: { title: n.title, body: n.body }, data: { url: n.url ?? "" }, android: { priority: "high" } } }),
  });
  if (r.ok) return "ok";
  const t = await r.text();
  return r.status === 404 || /UNREGISTERED|INVALID_ARGUMENT/.test(t) ? "gone" : "err:" + r.status;
}
type Msg = { id: number; title: string; body: string; url: string | null; tokens: { t: string; p: string }[] };

Deno.serve(async (req) => {
  if (!env("PUSH_SECRET") || req.headers.get("x-push-secret") !== env("PUSH_SECRET")) return new Response("non", { status: 401 });
  let sent = 0, gone = 0; const errs: string[] = [];
  for (let round = 0; round < 10; round++) {
    const { data, error } = await sb.rpc("push_take", { p_n: 200 });
    if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500 });
    const list = (data ?? []) as Msg[]; if (!list.length) break;
    await Promise.all(list.flatMap((n) => n.tokens.map(async (k) => {
      try {
        const r = k.p === "ios" ? await sendIos(k.t, n) : await sendAndroid(k.t, n);
        if (r === "ok") sent++;
        else if (r === "gone") { gone++; await sb.rpc("push_drop_token", { p_token: k.t }); }
        else if (errs.length < 5) errs.push(r);
      } catch (e) { if (errs.length < 5) errs.push(String(e)); }
    })));
  }
  return new Response(JSON.stringify({ sent, gone, errs }), { headers: { "Content-Type": "application/json" } });
});
