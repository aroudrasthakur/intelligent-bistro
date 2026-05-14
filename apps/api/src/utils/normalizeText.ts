/** Normalize user text for rule-based parsing (lowercase, punctuation, contractions). */
export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/['']/g, "'")
    .replace(/\bi'll\b/g, "i will")
    .replace(/\bim\b/g, "i am")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function splitIntoPhrases(text: string): string[] {
  return text
    .split(/\band\b|\bthen\b|\bplus\b|,/gi)
    .map((s) => s.trim())
    .filter(Boolean);
}
