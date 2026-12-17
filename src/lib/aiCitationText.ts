export type CitationPost = { id: string; title: string };

export type AiCitationPart =
  | { type: "text"; value: string }
  | { type: "citation"; number: number; post?: CitationPost };

type PostResolver = (title: string) => CitationPost | undefined;

const CITATION_TOKEN = /\[\[cite\s*:\s*([\s\S]*?)\]\]|\[(?:مقال|Article|article)\s*:\s*([^\]]+)\]/gi;
const OPEN_CITATION = /\[\[cite\s*:|\[(?:مقال|Article|article)\s*:/gi;

function visibleEnd(text: string): number {
  let lastStart = -1;
  let lastIsNewFormat = false;

  for (const match of text.matchAll(OPEN_CITATION)) {
    lastStart = match.index ?? -1;
    lastIsNewFormat = match[0].startsWith("[[");
  }

  if (lastStart < 0) return text.length;

  const closing = lastIsNewFormat ? "]]" : "]";
  return text.indexOf(closing, lastStart) < 0 ? lastStart : text.length;
}

/** Parse hidden article-title markers into numbered references for rendering. */
export function resolveAiCitationParts(text: string, resolvePost: PostResolver): AiCitationPart[] {
  if (!text) return [];

  const safeText = text.slice(0, visibleEnd(text));
  const parts: AiCitationPart[] = [];
  const numbers = new Map<string, number>();
  let last = 0;
  let match: RegExpExecArray | null;

  CITATION_TOKEN.lastIndex = 0;
  while ((match = CITATION_TOKEN.exec(safeText)) !== null) {
    const title = (match[1] ?? match[2] ?? "").trim();
    if (!title) continue;

    if (match.index > last) parts.push({ type: "text", value: safeText.slice(last, match.index) });

    const post = resolvePost(title);
    const key = post?.id ?? title.toLowerCase();
    let number = numbers.get(key);
    if (number === undefined) {
      number = numbers.size + 1;
      numbers.set(key, number);
    }

    parts.push({ type: "citation", number, ...(post ? { post } : {}) });
    last = match.index + match[0].length;
  }

  if (last < safeText.length) parts.push({ type: "text", value: safeText.slice(last) });
  return parts;
}