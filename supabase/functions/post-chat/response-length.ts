export type ResponseLength = "short" | "medium" | "detailed";

export function normalizeResponseLength(value: unknown): ResponseLength {
  return value === "short" || value === "detailed" ? value : "medium";
}

export const responseLengthInstructions: Record<ResponseLength, string> = {
  short: "طول الإجابة: مختصرة جداً؛ لا تتجاوز 80 كلمة، وأجب مباشرة في فقرة أو فقرتين قصيرتين، واكتفِ بأهم النقاط دون استطراد أو تكرار.",
  medium: "طول الإجابة: متوسط؛ قدّم شرحاً واضحاً متوازناً في 3 إلى 5 فقرات، ولا تتجاوز 350 كلمة، مع أهم الأدلة والاستدلالات ذات الصلة.",
  detailed: "طول الإجابة: مفصلة؛ توسع في التحليل والأدلة والسياق والاعتراضات ذات الصلة، ونظّم الشرح بوضوح، مع تجنب الحشو والتكرار.",
};

export const responseLengthMaxOutputTokens: Record<ResponseLength, number> = {
  short: 256,
  medium: 768,
  detailed: 1536,
};

export function summaryPointRange(length: ResponseLength): string {
  if (length === "short") return "3-4";
  if (length === "detailed") return "7-8";
  return "5-6";
}