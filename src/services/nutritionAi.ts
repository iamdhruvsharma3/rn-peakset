export interface NutritionEstimate {
  name: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatsG: number;
  ingredients: { name: string; amount: string; calories: number }[];
  assumptions: string[];
  confidence: 'low' | 'medium' | 'high';
}

type EstimateRequest = { description?: string; imageBase64?: string; imageMimeType?: string };

const endpoint = process.env.EXPO_PUBLIC_AI_NUTRITION_ENDPOINT;

function numberInRange(value: unknown, minimum: number, maximum: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= minimum && value <= maximum;
}

function parseEstimate(value: unknown): NutritionEstimate {
  if (!value || typeof value !== 'object') throw new Error('The nutrition service returned an invalid estimate.');
  const record = value as Record<string, unknown>;
  if (typeof record.name !== 'string' || !record.name.trim()
    || !numberInRange(record.calories, 1, 10000)
    || !numberInRange(record.proteinG, 0, 1000)
    || !numberInRange(record.carbsG, 0, 1000)
    || !numberInRange(record.fatsG, 0, 1000)
    || !['low', 'medium', 'high'].includes(String(record.confidence))) {
    throw new Error('The nutrition service returned an incomplete estimate.');
  }
  const ingredients = Array.isArray(record.ingredients) ? record.ingredients.flatMap((item) => {
    if (!item || typeof item !== 'object') return [];
    const ingredient = item as Record<string, unknown>;
    return typeof ingredient.name === 'string' && typeof ingredient.amount === 'string' && numberInRange(ingredient.calories, 0, 10000)
      ? [{ name: ingredient.name, amount: ingredient.amount, calories: ingredient.calories }]
      : [];
  }) : [];
  const assumptions = Array.isArray(record.assumptions)
    ? record.assumptions.filter((item): item is string => typeof item === 'string').slice(0, 6)
    : [];
  return { name: record.name.trim(), calories: record.calories, proteinG: record.proteinG, carbsG: record.carbsG, fatsG: record.fatsG, ingredients, assumptions, confidence: record.confidence as NutritionEstimate['confidence'] };
}

/**
 * Calls a product-owned server endpoint. Keep provider credentials on that server;
 * EXPO_PUBLIC_AI_NUTRITION_ENDPOINT contains only its URL and is safe to bundle.
 */
export async function estimateNutrition(input: EstimateRequest): Promise<NutritionEstimate> {
  if (!endpoint) throw new Error('AI nutrition is not configured for this build. You can still log the meal manually.');
  if (!input.description?.trim() && !input.imageBase64) throw new Error('Describe a meal or choose a photo first.');
  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        description: input.description?.trim() || undefined,
        image: input.imageBase64 ? { base64: input.imageBase64, mimeType: input.imageMimeType ?? 'image/jpeg' } : undefined,
      }),
    });
  } catch {
    throw new Error('Couldn’t reach AI nutrition. Check your connection, or log the meal manually.');
  }
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: unknown } | null;
    const message = typeof body?.error === 'string' ? body.error : 'AI nutrition is unavailable right now. Retry, edit manually, or use a saved meal.';
    throw new Error(message);
  }
  return parseEstimate(await response.json());
}
