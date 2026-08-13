# AI Nutrition v1

PeakSet remains offline-first. Manual logging and saved food shortcuts never make a network request. AI is used only after the person explicitly taps **Estimate text**, **Photo**, or **Camera** in the food form; its result is editable and is never logged automatically.

## Mobile-to-server contract

Set `EXPO_PUBLIC_AI_NUTRITION_ENDPOINT` at build time to the HTTPS URL of a product-owned service. This public variable holds only the endpoint URL—never place an OpenAI or other provider key in the Expo application.

The application sends `POST` JSON:

```json
{
  "description": "banana shake with 2 bananas and 200 ml milk",
  "image": { "base64": "optional-downscaled-jpeg", "mimeType": "image/jpeg" }
}
```

Either `description` or `image` must be included. For photo estimates, PeakSet downsizes the selected photo to a 1280px maximum edge and JPEG-compresses it locally before transmission. It does not retain the AI meal photo.

The service must return JSON in this form:

```json
{
  "name": "Banana milk shake",
  "calories": 286,
  "proteinG": 10,
  "carbsG": 53,
  "fatsG": 8,
  "ingredients": [
    { "name": "Banana", "amount": "2 medium", "calories": 210 }
  ],
  "assumptions": ["Assumed whole milk and no added sugar."],
  "confidence": "medium"
}
```

The service should use structured output/schema validation, enforce request and image-size limits, rate-limit requests, and delete incoming images after inference. It must not save a user’s meal history or append any raw request data to logs.

## Testing set

Use the prompts in [`nutrition-ai-test-cases.json`](./nutrition-ai-test-cases.json) before changing models or prompts. Each expected value is a range: meals vary by recipe, brand, and portion, so a single exact macro value would be misleading. Photos should be tested separately with a real, consented image set that includes homemade food, restaurant meals, packaged foods, and multi-item plates.

## Failure behavior

If the endpoint is missing, a device is offline, or the service fails, PeakSet shows a short error and leaves the manual food form usable. A confirmed entry can be bookmarked in the existing UI, creating an offline local quick add for future use.
