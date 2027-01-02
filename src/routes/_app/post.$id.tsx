import { createFileRoute, useParams, useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { getCachedPost, cachePost, removeCachedPost } from "@/lib/postCache";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";
import { Trash2, ArrowRight, Pencil, Save, X, Eye, ImagePlus, ImageOff } from "lucide-react";
import { RichEditor, RichContent } from "@/components/RichEditor";
import { RephraseButton } from "@/components/RephraseButton";
import { PostAIButton } from "@/components/PostAIChat";
import { RelatedPosts } from "@/components/RelatedPosts";
import { thumb } from "@/lib/img";

const SITE_URL = "https://evolution-illusion.lovable.app";

function plainText(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export const Route = createFileRoute("/_app/post/$id")({
  staticData: { sitemap: true },
  component: PostPage,
  // Shown instantly on click while the loader fetches, so the tap never feels dead.
  pendingComponent: () => <div className="glass rounded-2xl p-8 text-center text-muted-foreground">جارٍ فتح المقال…</div>,
  // Server-rendered fetch so crawlers (Google, social previews) get the
  // article's own title/description in the HTML instead of the site-wide default.
  loader: async ({ params }) => {
    // If the post was already fetched for a list, use it instantly so the
    // slide starts at once instead of waiting on a network fetch.
    const cached = getCachedPost(params.id);
    if (cached) return { post: cached };
    try {
      const { data } = await supabase
        .from("posts")
        .select("id, title, content, category, author_name, cover_image_url, created_at, updated_at, views_count")
        .eq("id", params.id)
        .maybeSingle();
      return { post: data ?? null };
    } catch {
      return { post: null };
    }
  },
  head: ({ loaderData }) => {
    const p = loaderData?.post;
    if (!p) {
      return {
        meta: [
          { title: "المقال غير موجود · وهم التطور" },
          { name: "robots", content: "noindex" },
        ],
      };
    }
    const desc = plainText(String(p.content ?? "")).slice(0, 160);
    const url = `${SITE_URL}/post/${p.id}`;
    const img = p.cover_image_url ? thumb(p.cover_image_url, 1200, 75) : "";
    const meta: Array<Record<string, string>> = [
      { title: `${p.title} · وهم التطور` },
      { name: "description", content: desc },
      { property: "og:type", content: "article" },
      { property: "og:title", content: p.title },
      { property: "og:description", content: desc },
      { property: "og:url", content: url },
      { name: "twitter:card", content: img ? "summary_large_image" : "summary" },
      { name: "twitter:title", content: p.title },
      { name: "twitter:description", content: desc },
    ];
    if (img) {
      meta.push({ property: "og:image", content: img });
      meta.push({ name: "twitter:image", content: img });
    }
    return {
      meta,
      links: [{ rel: "canonical", href: url }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: p.title,
            description: desc,
            datePublished: p.created_at,
            dateModified: p.updated_at ?? p.created_at,
            author: { "@type": "Person", name: p.author_name ?? "وهم التطور" },
            image: img || undefined,
            mainEntityOfPage: url,
          }),
        },
      ],
    };
  },
});

const CAT: Record<string, { l: string; c: string }> = {
  critique: { l: "نقد التطور", c: "var(--c-critique)" },
  evolution_basics: { l: "أساسيات التطور", c: "var(--c-evolution)" },
  genetics: { l: "علم الوراثة", c: "var(--c-genetics)" },
  creation_marvels: { l: "إبداع الخالق", c: "var(--c-creation)" },
};

function PostPage() {
  const { id } = useParams({ from: "/_app/post/$id" });
  const { post: initialPost } = Route.useLoaderData();
  const router = useRouter();
  const { isStaff } = useAuth();
  const [p, setP] = useState<any>(initialPost);
  const [nf, setNf] = useState(false);
  const [edit, setEdit] = useState(false);
  const [eTitle, setETitle] = useState("");
  const [eContent, setEContent] = useState("");
  const [eCover, setECover] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const coverRef = useRef<HTMLInputElement>(null);
  const viewedRef = useRef(false);

  // The loader already fetched the post; re-fetch only if it came back empty.
  useEffect(() => {
    if (initialPost) return;
    supabase.from("posts").select("*").eq("id", id).maybeSingle().then(({ data }) => {
      if (!data) setNf(true); else setP(data);
    });
  }, [id, initialPost]);

  // Increment view count once per session/post. Optimistically bump the local
  // counter so the user sees the change immediately even though the RPC is async.
  useEffect(() => {
    if (!id || viewedRef.current) return;
    const key = `viewed:${id}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    viewedRef.current = true;
    supabase.rpc("increment_post_views", { _post_id: id }).then(({ error }) => {
      if (!error) setP((prev: any) => prev ? { ...prev, views_count: (prev.views_count ?? 0) + 1 } : prev);
    });
  }, [id]);

  const del = async () => {
    if (!confirm("حذف المنشور؟")) return;
    const { error } = await supabase.from("posts").delete().eq("id", id);
    if (error) toast.error(error.message); else { removeCachedPost(id); toast.success("تم الحذف"); history.back(); }
  };

  const startEdit = () => {
    setETitle(p.title);
    setEContent(p.content);
    setECover(p.cover_image_url ?? null);
    setEdit(true);
  };

  const save = async () => {
    const plain = eContent.replace(/<[^>]+>/g, "").trim();
    const hasMedia = /<(img|video|iframe)\b/i.test(eContent);
    if (eTitle.trim().length < 3) { toast.error("العنوان قصير"); return; }
    if (!hasMedia && plain.length < 20) { toast.error("المحتوى قصير"); return; }
    setBusy(true);
    const { data, error } = await supabase.from("posts")
      .update({ title: eTitle.trim(), content: eContent, cover_image_url: eCover, updated_at: new Date().toISOString() })
      .eq("id", id).select().maybeSingle();
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success("تم الحفظ");
    cachePost(data);
    setP(data); setEdit(false);
  };

  const onCoverFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; e.target.value = "";
    if (!f) return;
    if (f.size > 8 * 1024 * 1024) { toast.error("حجم الصورة الأقصى 8MB"); return; }
    try {
      const ext = f.name.split(".").pop()?.toLowerCase() ?? "jpg";
      const path = `covers/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("post-media").upload(path, f, { contentType: f.type });
      if (error) throw error;
      const { data } = supabase.storage.from("post-media").getPublicUrl(path);
      setECover(data.publicUrl);
    } catch (err: any) { toast.error("تعذّر رفع الغلاف: " + err.message); }
  };

  if (nf) return <div className="glass rounded-2xl p-8 text-center">المنشور غير موجود.</div>;
  if (!p) return <div className="glass rounded-2xl p-8 text-center text-muted-foreground">جارٍ التحميل…</div>;

  const cat = CAT[p.category];
  return (
    <article className="w-full space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <button
          onClick={() => {
            if (typeof window !== "undefined" && window.history.length > 1) window.history.back();
            else router.navigate({ to: "/" });
          }}
          className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
        >
          <ArrowRight className="h-3.5 w-3.5"/> رجوع
        </button>
        {isStaff && !edit && (
          <div className="flex gap-2 text-xs">
            <button onClick={startEdit} className="inline-flex items-center gap-1 glass rounded-full px-3 py-1.5 hover:bg-white/10">
              <Pencil className="h-3.5 w-3.5"/> تعديل
            </button>
            <button onClick={del} className="inline-flex items-center gap-1 glass rounded-full px-3 py-1.5 hover:bg-white/10 text-destructive">
              <Trash2 className="h-3.5 w-3.5"/> حذف
            </button>
          </div>
        )}
      </div>

      <span className="inline-block px-3 py-1 rounded-full text-[11px] font-bold"
        style={{ background: `color-mix(in oklab, ${cat.c} 20%, transparent)`, color: cat.c, border: `1px solid color-mix(in oklab, ${cat.c} 40%, transparent)` }}>
        {cat.l}
      </span>
      {edit ? (
        <div className="space-y-3">
          <div className="flex gap-2">
            <button onClick={save} disabled={busy}
              className="flex-1 rounded-xl py-2.5 font-bold text-sm bg-primary text-primary-foreground inline-flex items-center justify-center gap-1.5 disabled:opacity-50">
              <Save className="h-4 w-4"/> {busy ? "جارٍ الحفظ…" : "حفظ التغييرات"}
            </button>
            <button onClick={()=>setEdit(false)} disabled={busy}
              className="px-4 rounded-xl text-sm font-bold glass inline-flex items-center gap-1.5">
              <X className="h-4 w-4"/> إلغاء
            </button>
          </div>
          <input value={eTitle} onChange={e=>setETitle(e.target.value)} maxLength={200}
            className="glass-input rounded-xl px-3 py-2.5 text-lg font-bold w-full outline-none"/>
          <div className="flex items-center gap-2 flex-wrap">
            <button type="button" onClick={()=>coverRef.current?.click()}
              className="glass-input rounded-full px-3 py-1.5 text-xs inline-flex items-center gap-1.5 hover:bg-white/10">
              <ImagePlus className="h-3.5 w-3.5"/> {eCover ? "تغيير صورة الغلاف" : "إضافة صورة غلاف"}
            </button>
            {eCover && (
              <button type="button" onClick={()=>setECover(null)}
                className="glass-input rounded-full px-3 py-1.5 text-xs inline-flex items-center gap-1.5 hover:bg-white/10 text-destructive">
                <ImageOff className="h-3.5 w-3.5"/> إزالة الغلاف
              </button>
            )}
            <input ref={coverRef} type="file" accept="image/*" className="hidden" onChange={onCoverFile}/>
          </div>
          {eCover && <img src={eCover} alt="غلاف" className="w-full max-h-72 object-cover rounded-2xl"/>}
          <RichEditor value={eContent} onChange={setEContent} placeholder="عدّل المحتوى…"/>
          <div className="flex justify-end">
            <RephraseButton html={eContent} onRephrased={setEContent}/>
          </div>
          <div className="flex gap-2">
            <button onClick={save} disabled={busy}
              className="flex-1 rounded-xl py-2.5 font-bold text-sm bg-primary text-primary-foreground inline-flex items-center justify-center gap-1.5 disabled:opacity-50">
              <Save className="h-4 w-4"/> {busy ? "جارٍ الحفظ…" : "حفظ التغييرات"}
            </button>
            <button onClick={()=>setEdit(false)} disabled={busy}
              className="px-4 rounded-xl text-sm font-bold glass inline-flex items-center gap-1.5">
              <X className="h-4 w-4"/> إلغاء
            </button>
          </div>
        </div>
      ) : (
        <>
          <h1 className="text-3xl font-black text-gradient-emerald">{p.title}</h1>
          <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
            <span>{p.author_name ?? "—"}</span>
            <span>·</span>
            <span>{new Date(p.created_at).toLocaleDateString("ar")}</span>
            {p.updated_at && p.updated_at !== p.created_at && (
              <><span>·</span><span>عُدِّل في {new Date(p.updated_at).toLocaleDateString("ar")}</span></>
            )}
            <span>·</span>
            <span className="inline-flex items-center gap-1"><Eye className="h-3 w-3"/> {p.views_count ?? 0} مشاهدة</span>
            <span className="ms-auto"><PostAIButton post={{ id: p.id, title: p.title, content: p.content }} /></span>
          </div>
          {p.cover_image_url && (
            <img src={thumb(p.cover_image_url, 1200, 75)} alt={p.title}
              loading="eager" decoding="async" fetchPriority="high"
              width={1200} height={630}
              onError={(e) => { const img = e.currentTarget; if (img.src !== p.cover_image_url) img.src = p.cover_image_url; }}
              className="w-full max-h-96 object-cover rounded-3xl bg-white/5"/>
          )}
          <div className="glass glass-long rounded-3xl p-5 sm:p-7">
            <RichContent html={p.content}/>
          </div>
          <RelatedPosts postId={p.id} category={p.category} title={p.title} />
        </>
      )}
    </article>
  );
}
