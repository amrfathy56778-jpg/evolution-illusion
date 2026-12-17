import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { resolveAiCitationParts } from "@/lib/aiCitationText";

export type PostRef = { id: string; title: string };

const norm = (s: string) =>
  s.replace(/[\u064B-\u065F\u0640]/g, "")
    .replace(/[إأآا]/g, "ا")
    .replace(/[ىي]/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .toLowerCase();

let cache: PostRef[] | null = null;

/** كل عناوين مقالات الموقع (تُحمَّل مرة واحدة) لربط استشهادات الذكاء الاصطناعي. */
export function usePostIndex(): PostRef[] {
  const [posts, setPosts] = useState<PostRef[]>(cache ?? []);
  useEffect(() => {
    if (cache) return;
    let alive = true;
    supabase
      .from("posts")
      .select("id, title")
      .order("created_at", { ascending: false })
      .limit(2000)
      .then(({ data }) => {
        cache = (data ?? []) as PostRef[];
        if (alive) setPosts(cache);
      });
    return () => { alive = false; };
  }, []);
  return posts;
}

export function findPost(title: string, index: PostRef[]): PostRef | undefined {
  const t = norm(title);
  if (!t) return undefined;
  return (
    index.find((p) => norm(p.title) === t) ??
    index.find((p) => norm(p.title).includes(t) || t.includes(norm(p.title)))
  );
}

/** يحوّل إحالات المقالات المخفية إلى روابط رقمية بصيغة [1]. */
export function toMarkdownLinks(text: string, index: PostRef[]): string {
  if (!text) return text;
  return resolveAiCitationParts(text, (title) => findPost(title, index))
    .map((part) => {
      if (part.type === "text") return part.value;
      return part.post ? `[${part.number}](/post/${part.post.id})` : `[${part.number}]`;
    })
    .join("");
}

/** يعرض إحالات المقالات كأرقام قابلة للنقر، من دون إظهار عنوان المقال. */
export function linkifyAi(text: string, index: PostRef[]): ReactNode[] {
  if (!text) return [text];
  return resolveAiCitationParts(text, (title) => findPost(title, index)).map((part, i) => {
    if (part.type === "text") return part.value;
    return part.post ? (
      <Link key={`citation-${i}`} to="/post/$id" params={{ id: part.post.id }}
        className="font-bold text-primary underline decoration-primary/50 hover:decoration-primary">
        [{part.number}]
      </Link>
    ) : (
      <span key={`citation-${i}`} className="font-bold">[{part.number}]</span>
    );
  });
}
