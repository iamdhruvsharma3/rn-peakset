interface Env {
  NVIDIA_API_KEY: string;
  NVIDIA_TEXT_MODEL: string;
  NVIDIA_TEXT_FALLBACK_MODEL: string;
  NVIDIA_VISION_MODEL: string;
  PEAKSET_RATE_LIMIT: KVNamespace;
}

type EstimateRequest = {
  description?: string;
  image?: { base64?: string; mimeType?: string };
};

type NutritionEstimate = {
  name: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
  ingredients: { name: string; amount: string; calories: number }[];
  assumptions: string[];
  confidence: 'low' | 'medium' | 'high';
};

const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
const MAX_BODY_BYTES = 2_000_000;
const MAX_IMAGE_BASE64_CHARS = 1_700_000;
const NVIDIA_VISION_TIMEOUT_MS = 20_000;
const NVIDIA_PRIMARY_TEXT_TIMEOUT_MS = 8_000;
const NVIDIA_FALLBACK_TEXT_TIMEOUT_MS = 12_000;
const MAX_ESTIMATES_PER_DAY = 20;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

function badRequest(message: string): Response {
  return json({ error: message }, 400);
}

async function sha256(value: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function consumeDailyEstimate(env: Env, request: Request): Promise<boolean> {
  const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
  const day = new Date().toISOString().slice(0, 10);
  const key = `daily:${day}:${await sha256(ip)}`;
  const used = Number(await env.PEAKSET_RATE_LIMIT.get(key) ?? 0);
  if (!Number.isFinite(used) || used >= MAX_ESTIMATES_PER_DAY) return false;
  await env.PEAKSET_RATE_LIMIT.put(key, String(used + 1), { expirationTtl: 60 * 60 * 30 });
  return true;
}

function validNumber(value: unknown, minimum: number, maximum: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= minimum && value <= maximum;
}

function parseRequest(value: unknown): EstimateRequest | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as Record<string, unknown>;
  const description = typeof record.description === 'string' ? record.description.trim() : undefined;
  const imageRecord = record.image && typeof record.image === 'object' ? record.image as Record<string, unknown> : undefined;
  const base64 = typeof imageRecord?.base64 === 'string' ? imageRecord.base64 : undefined;
  const mimeType = typeof imageRecord?.mimeType === 'string' ? imageRecord.mimeType : undefined;
  if ((!description || description.length > 500) && !base64) return null;
  if (base64 && (base64.length > MAX_IMAGE_BASE64_CHARS || !['image/jpeg', 'image/png', 'image/webp'].includes(mimeType ?? ''))) return null;
  return { description, image: base64 ? { base64, mimeType } : undefined };
}

function extractJson(content: string): unknown {
  const trimmed = content.trim().replace(/^```json\s*/i, '').replace(/\s*```$/, '');
  return JSON.parse(trimmed);
}

function parseEstimate(value: unknown): NutritionEstimate | null {
  if (!value || typeof value !== 'object') return null;
  const data = value as Record<string, unknown>;
  if (typeof data.name !== 'string' || !data.name.trim()
    || !validNumber(data.calories, 1, 10_000)
    || !validNumber(data.proteinG, 0, 1_000)
    || !validNumber(data.carbsG, 0, 1_000)
    || !validNumber(data.fatsG, 0, 1_000)
    || !['low', 'medium', 'high'].includes(String(data.confidence))) return null;
  const ingredients = Array.isArray(data.ingredients) ? data.ingredients.flatMap((item) => {
    if (!item || typeof item !== 'object') return [];
    const ingredient = item as Record<string, unknown>;
    return typeof ingredient.name === 'string' && typeof ingredient.amount === 'string' && validNumber(ingredient.calories, 0, 10_000)
      ? [{ name: ingredient.name.slice(0, 100), amount: ingredient.amount.slice(0, 100), calories: Math.round(ingredient.calories) }]
      : [];
  }).slice(0, 20) : [];
  const assumptions = Array.isArray(data.assumptions)
    ? data.assumptions.filter((item): item is string => typeof item === 'string').map((item) => item.slice(0, 180)).slice(0, 6)
    : [];
  return {
    name: data.name.trim().slice(0, 100), calories: Math.round(data.calories), proteinG: Math.round(data.proteinG * 10) / 10,
    carbsG: Math.round(data.carbsG * 10) / 10, fatsG: Math.round(data.fatsG * 10) / 10,
    ingredients, assumptions, confidence: data.confidence as NutritionEstimate['confidence'],
  };
}

function systemPrompt(): string {
  return `You estimate nutrition for a meal tracker. Return ONLY one JSON object with this exact schema: {"name":string,"calories":number,"proteinG":number,"carbsG":number,"fatsG":number,"ingredients":[{"name":string,"amount":string,"calories":number}],"assumptions":[string],"confidence":"low"|"medium"|"high"}. Estimate a single serving described or shown. Count every stated item and quantity (for example, 2 eggs means 2 eggs, not 1). Totals must describe the complete serving and be broadly consistent with macros: calories ≈ 4×proteinG + 4×carbsG + 9×fatsG. Be conservative: unknown oils, sauces, portion sizes, and recipe details require explicit assumptions and low or medium confidence. Never give medical advice. Do not include markdown or an explanation outside JSON.`;
}

async function requestNvidia(
  env: Env,
  input: EstimateRequest,
  model: string,
  timeoutMs: number,
  enableReasoning: boolean,
): Promise<NutritionEstimate | null> {
  const content = input.image
    ? [
        { type: 'text', text: `${input.description ? `User description: ${input.description}\n` : ''}Estimate the food in this image.` },
        { type: 'image_url', image_url: { url: `data:${input.image.mimeType};base64,${input.image.base64}` } },
      ]
    : `User description: ${input.description}`;
  const response = await Promise.race<Response>([
    fetch('https://integrate.api.nvidia.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.NVIDIA_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: [{ role: 'system', content: systemPrompt() }, { role: 'user', content }],
        temperature: 0.1,
        max_tokens: 350,
        stream: false,
        ...(input.image ? { extra_body: { chat_template_kwargs: { enable_thinking: false } } } : enableReasoning ? { reasoning_effort: 'none' } : {}),
      }),
    }),
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error('NVIDIA request timed out')), timeoutMs)),
  ]);
  if (!response.ok) throw new Error(`NVIDIA returned ${response.status}`);
  const provider = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
  const contentText = provider.choices?.[0]?.message?.content;
  if (!contentText) return null;
  try { return parseEstimate(extractJson(contentText)); } catch { return null; }
}

async function askNvidia(env: Env, input: EstimateRequest): Promise<NutritionEstimate | null> {
  if (input.image) return requestNvidia(env, input, env.NVIDIA_VISION_MODEL, NVIDIA_VISION_TIMEOUT_MS, false);
  try {
    const primaryEstimate = await requestNvidia(env, input, env.NVIDIA_TEXT_MODEL, NVIDIA_PRIMARY_TEXT_TIMEOUT_MS, true);
    if (primaryEstimate) return primaryEstimate;
  } catch {
    // The free Ultra endpoint may time out or reject a structured response. Fall through to the reliable text fallback.
  }
  return requestNvidia(env, input, env.NVIDIA_TEXT_FALLBACK_MODEL, NVIDIA_FALLBACK_TEXT_TIMEOUT_MS, false);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === 'GET' && url.pathname === '/health') return json({ ok: true });
    if (request.method !== 'POST' || url.pathname !== '/nutrition/estimate') return json({ error: 'Not found' }, 404);
    if (!(await consumeDailyEstimate(env, request))) return json({ error: 'Daily AI estimate limit reached. Use a saved meal or try again tomorrow.' }, 429);
    const contentLength = Number(request.headers.get('Content-Length') ?? 0);
    if (contentLength > MAX_BODY_BYTES) return json({ error: 'Meal request is too large.' }, 413);
    let input: EstimateRequest | null;
    try { input = parseRequest(await request.json()); } catch { return badRequest('Send a meal description or a supported image.'); }
    if (!input) return badRequest('Describe a meal (up to 500 characters) or send a small JPEG, PNG, or WebP image.');
    try {
      const estimate = await askNvidia(env, input);
      if (!estimate) return json({ error: 'Could not form a reliable estimate. Add more detail or log it manually.' }, 422);
      return json(estimate);
    } catch {
      return json({ error: 'AI nutrition is temporarily unavailable. You can still log the meal manually.' }, 503);
    }
  },
} satisfies ExportedHandler<Env>;
