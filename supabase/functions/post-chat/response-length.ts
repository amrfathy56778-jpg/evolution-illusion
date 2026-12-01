export type ResponseLength = "short" | "medium" | "detailed";

export function normalizeResponseLength(value: unknown): ResponseLength {
  return value === "short" || value === "detailed" ? value : "medium";
}

export const responseLengthInstructions: Record<ResponseLength, string> = {
  short: "طول الإجابة: مختصرة جداً؛ أجب مباشرة في فقرة إلى فقرتين، واكتفِ بأهم النقاط دون استطراد أو تكرار.",
  medium: "طول الإجابة: متوسط؛ قدّم شرحاً واضحاً متوازناً في بضع فقرات، مع أهم الأدلة والاستدلالات ذات الصلة، وتجنب الإطالة غير الضرورية.",
  detailed: "طول الإجابة: مفصلة؛ توسع في التحليل والأدلة والسياق والاعتراضات ذات الصلة، ونظّم الشرح بوضوح، مع تجنب الحشو والتكرار.",
};

export function summaryPointRange(length: ResponseLength): string {
  if (length === "short") return "3-4";
  if (length === "detailed") return "7-8";
  return "5-6";
}