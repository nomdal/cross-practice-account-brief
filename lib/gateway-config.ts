// This module is used only by server components and route handlers.
export function gatewayConfig() {
  const model = process.env.AI_PRIMARY_MODEL;
  const fallback = process.env.AI_FALLBACK_MODEL;
  const apiKey = process.env.AI_GATEWAY_API_KEY;
  // On Vercel the Gateway provider can obtain project OIDC credentials.
  return { model, fallback, apiKey, enabled: !!model && (!!apiKey || !!process.env.VERCEL) };
}
