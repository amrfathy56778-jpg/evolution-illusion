import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { cachePosts } from "@/lib/postCache";
import { thumb } from "@/lib/img";
import { useAuth } from "@/hooks/useAuth";
import { Sparkles, BookOpen, Users, ArrowLeft, ChevronRight, ChevronLeft, Search, PenLine, FileText, Layers } from "lucide-react";
import { AISearchButton } from "@/components/AISearchDialog";

export const Route = createFileRoute("/_app/")({
  staticData: { sitemap: true },
  component: Home,
  validateSearch: z.object({ page: z.coerce.number().int().min(1).optional() }),
  head: () => ({
    meta: [
      { title: "وهم التطور — الرئيسية" },
      { name: "description", content: "منصة علمية للنقد المنهجي لنظرية التطور." },
      { property: "og:url", content: "https://evolution-illusion.lovable.app" },
    ],
    links: [{ rel: "canonical", href: "https://evolution-illusion.lovable.app" }],
  }),
});

const CAT_LABEL: Record<string, string> = {
  critique: "نقد التطور",
  evolution_basics: "أساسيات التطور",
  genetics: "علم الوراثة",
  creation_marvels: "إبداع الخالق",
};
const CAT_COLOR: Record<string, string> = {
  critique: "var(--c-critique)",
  evolution_basics: "var(--c-evolution)",
  genetics: "var(--c-genetics)",
  creation_marvels: "var(--c-creation)",
};
// Strip HTML tags and decode entities so post excerpts never show raw markup.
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


const PAGE_SIZE = 8;

// Scroll the posts list so "آخر المنشورات" sits near the top of the
// viewport, past the Quran verse card, with a small gap above it.
// window.scrollTo is used instead of scrollIntoView so the section's
// scroll-mt-20 does not leave the bottom of the verse card peeking at the top.
function scrollPostsListToTop() {
  const el = document.getElementById("posts-list");
  if (!el) return;
  const GAP_ABOVE = 16;
  window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - GAP_ABOVE, behavior: "smooth" });
}

// Remember where the user was on the homepage before opening a post, so
// coming back from the article can land at the same place.
function saveHomeScroll() {
  sessionStorage.setItem("homeScrollY", String(window.scrollY));
}

function Home() {
  const { isStaff } = useAuth();
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [stats, setStats] = useState({ posts: 0, supervisors: 0, categories: 4 });
  const [latest, setLatest] = useState<any[]>([]);
  const page = Math.max(0, (search.page ?? 1) - 1);
  const setPage = (p: number) => navigate({ to: "/", search: { page: p === 0 ? undefined : p + 1 }, replace: false });
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[] | null>(null);
  const [searchBusy, setSearchBusy] = useState(false);

  // Typing animation for the slogan: writes the phrase, then stops (no repeat).
  // Time-based (requestAnimationFrame): the visible length always comes from
  // elapsed time, so the speed stays exactly uniform even if the main thread
  // stalls during load — no part can run faster than the rest.
  const TYPED_TEXT = "الدفاع عن الحقيقة في مواجهة الأوهام";
  const [typed, setTyped] = useState("");

  useEffect(() => {
    const startAt = performance.now() + 500; // 500ms pause, then type
    let raf = 0;
    const step = (now: number) => {
      const elapsed = now - startAt;
      if (elapsed < 0) {
        raf = requestAnimationFrame(step);
        return;
      }
      const n = Math.min(TYPED_TEXT.length, Math.floor(elapsed / 70) + 1);
      setTyped(TYPED_TEXT.slice(0, n));
      if (n < TYPED_TEXT.length) raf = requestAnimationFrame(step);
      // stop at end — no repeat
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    (async () => {
      const [{ count: postsCount }, { count: supervisors }] = await Promise.all([
        supabase.from("posts").select("*", { count: "exact", head: true }),
        supabase.from("user_roles").select("*", { count: "exact", head: true }).in("role", ["owner", "moderator"]),
      ]);
      setStats({ posts: postsCount ?? 0, supervisors: supervisors ?? 0, categories: 4 });
      setTotal(postsCount ?? 0);
    })();
  }, []);

  useEffect(() => {
    (async () => {
      const from = page * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;
      const { data } = await supabase
        .from("posts")
        .select("id,title,category,created_at,author_name,cover_image_url,content,updated_at,views_count")
        .order("created_at", { ascending: false })
        .range(from, to);
      setLatest(data ?? []);
      cachePosts(data);
    })();
  }, [page]);

  // Coming back from an article: restore the scroll position saved when the
  // post was opened, once the posts have loaded and the page is tall enough
  // again (the router's own restoration runs before the async fetch, so it
  // lands at the top). Runs once per saved position, then clears it.
  useEffect(() => {
    if (latest.length === 0) return;
    const saved = sessionStorage.getItem("homeScrollY");
    if (saved === null) return;
    sessionStorage.removeItem("homeScrollY");
    const y = Number(saved);
    if (Number.isFinite(y) && y > 0) {
      window.scrollTo({ top: y, behavior: "instant" });
    }
  }, [latest]);

  // Full-site search across ALL posts (server-side ilike on title + content)
  useEffect(() => {
    const q = query.trim();
    if (!q) { setSearchResults(null); return; }
    let cancelled = false;
    setSearchBusy(true);
    const t = setTimeout(async () => {
      const like = `%${q.replace(/[%_]/g, "")}%`;
      const { data } = await supabase
        .from("posts")
        .select("id,title,category,created_at,author_name,cover_image_url,content,updated_at,views_count")
        .or(`title.ilike.${like},content.ilike.${like}`)
        .order("created_at", { ascending: false })
        .limit(50);
      if (!cancelled) { setSearchResults(data ?? []); cachePosts(data); setSearchBusy(false); }
    }, 250);
    return () => { cancelled = true; clearTimeout(t); };
  }, [query]);

  return (
    <div className="space-y-5 sm:space-y-6">
     <section id="hero" className="relative overflow-hidden rounded-[2rem]"
          style={{ background: "linear-gradient(180deg, color-mix(in oklab, var(--card) 72%, transparent) 0%, color-mix(in oklab, var(--card) 15%, transparent) 100%)", border: "1px solid oklch(0.7 0.18 200 / 0.45)", boxShadow: "inset 0 1px 0 oklch(1 0 0 / 0.18), 0 18px 60px -28px oklch(0 0 0 / 0.55)" }}>
        <div className="relative px-5 pt-9 sm:px-8 sm:pt-10 pb-7 text-center space-y-5">
          <p className="hero-badge-pill inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[11px] font-bold tracking-wide text-primary"><svg className="h-2.5 w-2.5 shrink-0" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><path d="M6 0.7L11.3 6 6 11.3 0.7 6Z"/><path d="M6 4.3L7.7 6 6 7.7 4.3 6Z" fill="currentColor" stroke="none"/></svg><span>تحليل علمي</span><svg className="h-2.5 w-2.5 shrink-0" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><path d="M6 0.7L11.3 6 6 11.3 0.7 6Z"/><path d="M6 4.3L7.7 6 6 7.7 4.3 6Z" fill="currentColor" stroke="none"/></svg><span>نقد منهجي</span><svg className="h-2.5 w-2.5 shrink-0" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><path d="M6 0.7L11.3 6 6 11.3 0.7 6Z"/><path d="M6 4.3L7.7 6 6 7.7 4.3 6Z" fill="currentColor" stroke="none"/></svg><span>حقيقة موثقة</span><svg className="h-2.5 w-2.5 shrink-0" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden="true"><path d="M6 0.7L11.3 6 6 11.3 0.7 6Z"/><path d="M6 4.3L7.7 6 6 7.7 4.3 6Z" fill="currentColor" stroke="none"/></svg>
          </p>
          <h1
            className="text-[40px] sm:text-[54px] font-black leading-[1.15]"
            style={{ color: "oklch(0.73 0.19 155)" }}
          >
            وهم التطور
          </h1>
          <p className="text-sm sm:text-base font-medium text-muted-foreground max-w-xl mx-auto min-h-[1.75rem] whitespace-nowrap overflow-hidden text-ellipsis" aria-label={TYPED_TEXT}>
            <span>{typed}</span>
            {typed.length > 0 && typed.length < TYPED_TEXT.length && (
              <span className="inline-block w-[2px] h-[1em] align-[-0.15em] mx-1 bg-primary animate-pulse" />
            )}
          </p>
          <p className="text-xs text-muted-foreground/80">لا تنسونا من صالح دعائكم</p>
          <div className="flex gap-2 justify-center pt-1 w-full max-w-[275px] mx-auto">
            <a
              href="#posts-list"
              onClick={(e) => {
                e.preventDefault();
                scrollPostsListToTop();
              }}
              className="flex-[1.2] inline-flex items-center justify-center gap-2 rounded-full bg-primary text-primary-foreground px-3 py-3 text-[13px] sm:text-sm font-black whitespace-nowrap transition-opacity hover:opacity-90"
            >
              <BookOpen className="h-5 w-5 shrink-0" />
              تصفح المقالات
            </a>
            <AISearchButton variant="outline" className="flex-1 justify-center px-3 py-3 text-[13px] sm:text-sm font-black whitespace-nowrap">
              <Sparkles className="h-5 w-5 shrink-0" strokeWidth={2.5} />
              بحث ذكي
            </AISearchButton>
          </div>
        </div>

        <div className="relative px-3 sm:px-5 pb-3">
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <Link
          to="/critic"
          className="glass hero-card-critic rounded-[1.75rem] px-3 pt-5 pb-3 sm:p-6 group hover:scale-[1.02] transition-transform relative overflow-hidden"
          style={{
            borderColor: "color-mix(in oklab, var(--c-critic) 45%, transparent)",
            backgroundImage: "radial-gradient(ellipse 95% 90% at 82% 0%, color-mix(in oklab, var(--c-critic) 18%, transparent), transparent 70%)",
          }}
        >
          <div className="relative flex flex-col h-full min-h-[120px] sm:min-h-[140px] text-right">
            <div className="flex items-start justify-between">
              <div className="h-11 w-11 sm:h-14 sm:w-14 rounded-full grid place-items-center border"
                   style={{ borderColor: "color-mix(in oklab, var(--c-critic) 60%, transparent)", background: "radial-gradient(circle at 50% 45%, color-mix(in oklab, var(--c-critic) 15%, transparent), color-mix(in oklab, var(--c-critic) 5%, transparent) 75%)", color: "var(--c-critic)", }}>
                <svg className="h-5 w-5 sm:h-6 sm:w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z" />
                  <path d="M12 8h8" />
                  <path d="M12 13h4" />
                  <path d="M12 18h6" />
                </svg>
              </div>
              <ArrowLeft className="h-5 w-5 mt-2.5" style={{ color: "var(--c-critic)" }} />
            </div>
            <div className="pt-4 mt-auto">
              <p className="text-[13px] sm:text-sm font-bold" style={{ color: "var(--c-critic)" }}>مساعد ذكي</p>
              <h3 className="text-[15px] sm:text-xl font-black leading-snug whitespace-nowrap">ناقد التطور الذكي</h3>
              <p className="text-xs text-muted-foreground mt-1">نقد علمي فوري بالذكاء</p>
            </div>
          </div>
        </Link>

        <Link
          to={isStaff ? "/critique" : "/guest-post"}
          className="glass hero-card-guest rounded-[1.75rem] px-3 pt-5 pb-3 sm:p-6 group hover:scale-[1.02] transition-transform relative overflow-hidden"
          style={{
            borderColor: "color-mix(in oklab, var(--c-guest) 45%, transparent)",
            backgroundImage: "radial-gradient(ellipse 95% 90% at 82% 0%, color-mix(in oklab, var(--c-guest) 18%, transparent), transparent 70%)",
          }}
        >
          <div className="relative flex flex-col h-full min-h-[120px] sm:min-h-[140px] text-right">
            <div className="flex items-start justify-between">
              <div className="h-11 w-11 sm:h-14 sm:w-14 rounded-full grid place-items-center border"
                   style={{ borderColor: "color-mix(in oklab, var(--c-guest) 60%, transparent)", background: "radial-gradient(circle at 50% 45%, color-mix(in oklab, var(--c-guest) 15%, transparent), color-mix(in oklab, var(--c-guest) 5%, transparent) 75%)", color: "var(--c-guest)", }}>
                <PenLine className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2} />
              </div>
              <ArrowLeft className="h-5 w-5 mt-2.5" style={{ color: "var(--c-guest)" }} />
            </div>
            <div className="pt-4 mt-auto">
              <p className="text-[13px] sm:text-sm font-bold" style={{ color: "var(--c-guest)" }}><span className="guest-only">شارك بطرحك</span><span className="staff-only">إدارة المحتوى</span></p>
              <h3 className="text-[15px] sm:text-xl font-black leading-snug whitespace-nowrap"><span className="guest-only">النشر كضيف</span><span className="staff-only">إضافة منشور</span></h3>
              <p className="text-xs text-muted-foreground mt-1"><span className="guest-only">أرسل طرحك للمراجعة</span><span className="staff-only">انشر مقالاً جديداً بالأقسام</span></p>
            </div>
          </div>
        </Link>
          </div>
        </div>

        <div className="hero-stats relative grid grid-cols-4 divide-x divide-x-reverse divide-white/10 border-t border-white/10">
        <div className="p-3 sm:p-4 text-center">
          <FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4 mx-auto mb-1" style={{ color: "var(--c-evolution)" }} />
          <div className="text-base sm:text-lg font-black" style={{ color: "var(--c-evolution)" }}>{stats.posts}</div>
          <div className="text-[9px] sm:text-[11px] text-muted-foreground mt-0.5 whitespace-nowrap">منشور</div>
        </div>
        <div className="p-3 sm:p-4 text-center">
          <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4 mx-auto mb-1" style={{ color: "var(--c-genetics)" }} />
          <div className="text-base sm:text-lg font-black" style={{ color: "var(--c-genetics)" }}>{stats.supervisors}</div>
          <div className="text-[9px] sm:text-[11px] text-muted-foreground mt-0.5 whitespace-nowrap">مشرفين</div>
        </div>
        <div className="p-3 sm:p-4 text-center">
          <Layers className="h-3.5 w-3.5 sm:h-4 sm:w-4 mx-auto mb-1" style={{ color: "var(--c-creation)" }} />
          <div className="text-base sm:text-lg font-black" style={{ color: "var(--c-creation)" }}>{stats.categories}</div>
          <div className="text-[9px] sm:text-[11px] text-muted-foreground mt-0.5 whitespace-nowrap">أقسام</div>
        </div>
        <div className="p-3 sm:p-4 text-center">
          <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4 mx-auto mb-1" style={{ color: "var(--c-critic)" }} />
          <div className="text-base sm:text-lg font-black" style={{ color: "var(--c-critic)" }}>AI</div>
          <div className="text-[9px] sm:text-[11px] text-muted-foreground mt-0.5 whitespace-nowrap">نقاشات ذكية</div>
        </div>
        </div>
      </section>

      {/* Mission card with Basmala (matches reference video) */}
      <section aria-label="آية قرآنية" className="glass-strong rounded-[2rem] p-6 sm:p-8 text-center space-y-5 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none opacity-60"
             style={{ background: "radial-gradient(ellipse at top, color-mix(in oklab, var(--primary) 18%, transparent), transparent 65%)" }} />
        <div className="relative space-y-4">
          <p
            translate="no"
            className="notranslate text-xl sm:text-2xl font-bold"
            style={{
              color: "oklch(0.78 0.14 175)",
            }}
          >
            بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ
          </p>
          <p
            translate="no"
            className="notranslate text-base sm:text-xl leading-loose max-w-2xl mx-auto px-1"
            style={{
              color: "oklch(0.82 0.12 165)",
            }}
          >
            ﴿ أَمْ جَعَلُوا لِلَّهِ شُرَكَاءَ خَلَقُوا كَخَلْقِهِ فَتَشَابَهَ الْخَلْقُ عَلَيْهِمْ ۚ قُلِ اللَّهُ خَالِقُ كُلِّ شَيْءٍ وَهُوَ الْوَاحِدُ الْقَهَّارُ ﴾
          </p>
        </div>
      </section>

      {/* Latest posts */}
      <section id="posts-list" className="space-y-4 scroll-mt-20">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 className="text-xl font-bold flex items-center gap-2 text-gradient-emerald">
            📌 آخر المنشورات
          </h2>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="glass-input flex items-center gap-2 rounded-full px-3 py-1.5 flex-1 min-w-0 sm:w-64">
              <Search className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="بحث في كل المقالات…"
                className="bg-transparent outline-none text-xs flex-1 min-w-0"
              />
            </div>
            <AISearchButton className="!px-3 !py-1.5 !text-xs shrink-0" />
          </div>
        </div>
        {(searchResults ?? latest).length === 0 ? (
          <div className="glass rounded-2xl p-8 text-center text-muted-foreground text-sm">
            {query.trim() ? (searchBusy ? "جارٍ البحث…" : "لا توجد نتائج لبحثك.") : "لا توجد منشورات بعد. كن أول من يكتب!"}
          </div>
        ) : (
          <>
          <div className="space-y-3">
            {(searchResults ?? latest).map((p, idx) => (
              <article key={p.id} style={{ animationDelay: `${idx * 60}ms` }}
                className="glass rounded-2xl overflow-hidden hover:bg-white/5 transition animate-pop-in">
                {p.cover_image_url ? (
                  <img src={thumb(p.cover_image_url, 800)} alt={p.title} loading="lazy" decoding="async"
                    width={800} height={320}
                    onError={(e) => { const img = e.currentTarget; if (img.src !== p.cover_image_url) img.src = p.cover_image_url; }}
                    className="w-full h-44 object-cover bg-white/5"/>
                ) : (
                  <div className="relative flex flex-col items-center justify-center gap-1.5 h-44 overflow-hidden"
                    style={{ background: `linear-gradient(135deg, color-mix(in oklab, ${CAT_COLOR[p.category]} 16%, var(--card)), color-mix(in oklab, ${CAT_COLOR[p.category]} 8%, var(--card)) 60%, color-mix(in oklab, ${CAT_COLOR[p.category]} 14%, var(--card)))` }}>
                    <div className="absolute inset-0 pointer-events-none" style={{
                      backgroundImage: `radial-gradient(circle, color-mix(in oklab, ${CAT_COLOR[p.category]} 30%, transparent) 1.2px, transparent 1.2px)`,
                      backgroundSize: "16px 16px",
                    }} />
                    <div className="relative h-14 w-14 rounded-full grid place-items-center border shadow-sm"
                      style={{ background: "var(--card)", borderColor: `color-mix(in oklab, ${CAT_COLOR[p.category]} 30%, transparent)`, color: CAT_COLOR[p.category] }}>
                      <BookOpen className="h-6 w-6" />
                    </div>
                    <div className="relative text-base font-extrabold" style={{ color: CAT_COLOR[p.category] }}>{CAT_LABEL[p.category]}</div>
                    <div className="relative text-xs text-muted-foreground">وهم التطور · مقال علمي</div>
                  </div>
                )}
                <div className="p-5">
                <div className="flex items-center gap-2 mb-2">
                  <span
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold"
                    style={{
                      background: `color-mix(in oklab, ${CAT_COLOR[p.category]} 20%, transparent)`,
                      color: CAT_COLOR[p.category],
                      border: `1px solid color-mix(in oklab, ${CAT_COLOR[p.category]} 40%, transparent)`,
                    }}
                  >
                    {CAT_LABEL[p.category]}
                  </span>
                </div>
                <Link to="/post/$id" params={{ id: p.id }} preload="viewport" onClick={saveHomeScroll} className="block hover:opacity-80 transition active:scale-[0.98]">
                  <h3 className="font-black text-lg mb-1.5">{p.title}</h3>
                </Link>
                <p className="text-xs font-medium text-muted-foreground line-clamp-3 leading-relaxed">
                  {plainText(p.content).slice(0, 200)}...
                </p>
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/10 text-[11px]">
                  <span className="text-muted-foreground">
                    {p.author_name ?? "—"} · {new Date(p.created_at).toLocaleDateString("ar")}
                  </span>
                  <div className="flex items-center gap-2">
                    <Link to="/post/$id" params={{ id: p.id }} preload="viewport" onClick={saveHomeScroll} className="text-primary font-semibold hover:underline active:opacity-70 transition-opacity">
                      اقرأ المزيد ←
                    </Link>
                  </div>
                </div>
                </div>
              </article>
            ))}
          </div>
          {!searchResults && <HomePagination page={page} total={total} onChange={setPage}/>}
          </>
        )}
      </section>
    </div>
  );
}

function HomePagination({ page, total, onChange }: { page: number; total: number; onChange: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (pages <= 1) return null;
  const go = (p: number) => {
    onChange(Math.max(0, Math.min(pages - 1, p)));
    setTimeout(() => {
      scrollPostsListToTop();
    }, 50);
  };
  const start = Math.max(0, Math.min(page - 2, pages - 5));
  const end = Math.min(pages, start + 5);
  const nums = Array.from({ length: end - start }, (_, i) => start + i);
  return (
    <div className="flex items-center justify-center gap-1.5 pt-4 flex-wrap">
      <button onClick={()=>go(page-1)} disabled={page===0}
        className="liquid-glass h-9 w-9 rounded-full grid place-items-center disabled:opacity-30 disabled:cursor-not-allowed">
        <ChevronRight className="h-3.5 w-3.5"/>
      </button>
      {nums.map(n => (
        <button key={n} onClick={()=>go(n)}
          aria-current={n === page ? "page" : undefined}
          className={`liquid-glass page-num h-9 w-9 rounded-full grid place-items-center text-xs font-bold leading-none ${n === page ? "pagination-active" : ""}`}>
          <span className="block">{n + 1}</span>
        </button>
      ))}
      <button onClick={()=>go(page+1)} disabled={page>=pages-1}
        className="liquid-glass h-9 w-9 rounded-full grid place-items-center disabled:opacity-30 disabled:cursor-not-allowed">
        <ChevronLeft className="h-3.5 w-3.5"/>
      </button>
      <span className="text-[10px] text-muted-foreground ms-2 basis-full text-center">صفحة {page+1} من {pages}</span>
    </div>
  );
}
