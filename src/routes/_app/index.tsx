import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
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
      const n = Math.min(TYPED_TEXT.length, Math.floor(elapsed / 100) + 1);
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
        .select("id,title,category,created_at,author_name,cover_image_url,content")
        .order("created_at", { ascending: false })
        .range(from, to);
      setLatest(data ?? []);
    })();
  }, [page]);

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
        .select("id,title,category,created_at,author_name,cover_image_url,content")
        .or(`title.ilike.${like},content.ilike.${like}`)
        .order("created_at", { ascending: false })
        .limit(50);
      if (!cancelled) { setSearchResults(data ?? []); setSearchBusy(false); }
    }, 250);
    return () => { cancelled = true; clearTimeout(t); };
  }, [query]);

  return (
    <div className="space-y-5 sm:space-y-6">
     <section id="hero" className="relative overflow-hidden rounded-[2rem] glass-strong"
          style={{ background: "radial-gradient(ellipse 100% 80% at 50% 50%, color-mix(in oklab, var(--primary) 16%, transparent), transparent 70%), var(--card)" }}>
        <div className="absolute inset-0 pointer-events-none opacity-70" style={{ background: "linear-gradient(135deg, color-mix(in oklab, var(--c-critic) 18%, transparent), transparent 35%, color-mix(in oklab, var(--c-genetics) 12%, transparent) 100%)" }} />
        <div className="relative px-5 pt-9 sm:px-8 sm:pt-10 pb-7 text-center space-y-5">
          <p className="inline-flex items-center gap-2 rounded-full glass px-4 py-1.5 text-[11px] font-bold tracking-wide text-primary" style={{ background: "oklch(0.6 0.15 200 / 0.40)" }}>
            ◈ تحليل علمي ◈ نقد منهجي ◈ حقيقة موثقة ◈
          </p>
          <h1
            className="text-[37px] sm:text-5xl font-black leading-[1.15]"
            style={{
              fontFamily: '"Noto Sans Arabic", "Cairo", sans-serif',
              color: "oklch(0.73 0.19 155)",
              textShadow: "0 0 22px oklch(0.73 0.19 155 / 0.55), 0 0 8px oklch(0.73 0.19 155 / 0.4)",
            }}
          >
            وهم التطور
          </h1>
          <p className="text-base sm:text-lg font-bold text-muted-foreground max-w-xl mx-auto min-h-[1.75rem] whitespace-nowrap overflow-hidden text-ellipsis" aria-label={TYPED_TEXT}>
            <span>{typed}</span>
            {typed.length > 0 && typed.length < TYPED_TEXT.length && (
              <span className="inline-block w-[2px] h-[1em] align-[-0.15em] mx-1 bg-primary animate-pulse" />
            )}
          </p>
          <p className="text-xs text-muted-foreground/80">لا تنسونا من صالح دعائكم</p>
          <div className="flex gap-2 justify-center pt-1 w-full max-w-[275px] mx-auto">
            <a
              href="#posts-list"
              className="flex-[1.2] inline-flex items-center justify-center gap-2 rounded-full bg-primary text-primary-foreground px-3 py-3 text-[13px] sm:text-sm font-black whitespace-nowrap transition-opacity duration-150 hover:opacity-90"
              style={{ boxShadow: "0 0 24px color-mix(in oklab, var(--primary) 45%, transparent), 0 0 48px color-mix(in oklab, var(--primary) 22%, transparent)" }}
            >
              <BookOpen className="h-5 w-5 shrink-0" />
              تصفح المقالات
            </a>
            <AISearchButton variant="outline" className="flex-1 justify-center px-3 py-3 text-[13px] sm:text-sm font-black whitespace-nowrap">
              <Sparkles className="h-5 w-5 shrink-0" />
              بحث ذكي
            </AISearchButton>
          </div>
        </div>

        <div className="relative px-3 sm:px-5 pb-3">
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <Link
          to="/critic"
          className="glass hero-card-critic rounded-[1.75rem] px-3 pt-5 pb-3 sm:p-6 group hover:scale-[1.02] transition-transform relative overflow-hidden"
          style={{ borderColor: "color-mix(in oklab, var(--c-critic) 45%, transparent)" }}
        >
          <div className="absolute inset-0 opacity-[0.18] pointer-events-none"
               style={{ background: "radial-gradient(ellipse 95% 90% at 82% 0%, var(--c-critic), transparent 70%)" }} />
          <div className="relative flex flex-col h-full min-h-[120px] sm:min-h-[140px] text-right">
            <div className="flex items-start justify-between">
              <div className="h-11 w-11 sm:h-14 sm:w-14 rounded-full grid place-items-center border"
                   style={{ borderColor: "color-mix(in oklab, var(--c-critic) 60%, transparent)", background: "radial-gradient(circle at 50% 45%, color-mix(in oklab, var(--c-critic) 15%, transparent), color-mix(in oklab, var(--c-critic) 5%, transparent) 75%)", color: "var(--c-critic)", boxShadow: "0 0 8px color-mix(in oklab, var(--c-critic) 18%, transparent), inset 0 0 6px color-mix(in oklab, var(--c-critic) 10%, transparent)" }}>
                <svg className="h-5 w-5 sm:h-6 sm:w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ filter: "drop-shadow(0 0 3px color-mix(in oklab, var(--c-critic) 40%, transparent))" }}>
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
          style={{ borderColor: "color-mix(in oklab, var(--c-guest) 45%, transparent)" }}
        >
          <div className="absolute inset-0 opacity-[0.18] pointer-events-none"
               style={{ background: "radial-gradient(ellipse 95% 90% at 82% 0%, var(--c-guest), transparent 70%)" }} />
          <div className="relative flex flex-col h-full min-h-[120px] sm:min-h-[140px] text-right">
            <div className="flex items-start justify-between">
              <div className="h-11 w-11 sm:h-14 sm:w-14 rounded-full grid place-items-center border"
                   style={{ borderColor: "color-mix(in oklab, var(--c-guest) 60%, transparent)", background: "radial-gradient(circle at 50% 45%, color-mix(in oklab, var(--c-guest) 15%, transparent), color-mix(in oklab, var(--c-guest) 5%, transparent) 75%)", color: "var(--c-guest)", boxShadow: "0 0 8px color-mix(in oklab, var(--c-guest) 18%, transparent), inset 0 0 6px color-mix(in oklab, var(--c-guest) 10%, transparent)" }}>
                <PenLine className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2} style={{ filter: "drop-shadow(0 0 3px color-mix(in oklab, var(--c-guest) 40%, transparent))" }} />
              </div>
              <ArrowLeft className="h-5 w-5 mt-2.5" style={{ color: "var(--c-guest)" }} />
            </div>
            <div className="pt-4 mt-auto">
              <p className="text-[13px] sm:text-sm font-bold" style={{ color: "var(--c-guest)" }}>{isStaff ? "إدارة المحتوى" : "شارك بطرحك"}</p>
              <h3 className="text-[15px] sm:text-xl font-black leading-snug whitespace-nowrap">{isStaff ? "إضافة منشور" : "النشر كضيف"}</h3>
              <p className="text-xs text-muted-foreground mt-1">{isStaff ? "انشر مقالاً جديداً بالأقسام" : "أرسل طرحك للمراجعة"}</p>
            </div>
          </div>
        </Link>
          </div>
        </div>

        <div className="relative grid grid-cols-4 divide-x divide-x-reverse divide-white/10 border-t border-white/10">
        <div className="p-3 sm:p-4 text-center">
          <FileText className="h-3.5 w-3.5 sm:h-4 sm:w-4 mx-auto mb-1" style={{ color: "var(--c-evolution)" }} />
          <div className="text-base sm:text-lg font-black" style={{ fontFamily: '"Cairo", "Tajawal", sans-serif', color: "var(--c-evolution)" }}>{stats.posts}</div>
          <div className="text-[9px] sm:text-[11px] text-muted-foreground mt-0.5 whitespace-nowrap">منشور</div>
        </div>
        <div className="p-3 sm:p-4 text-center">
          <Users className="h-3.5 w-3.5 sm:h-4 sm:w-4 mx-auto mb-1" style={{ color: "var(--c-genetics)" }} />
          <div className="text-base sm:text-lg font-black" style={{ fontFamily: '"Cairo", "Tajawal", sans-serif', color: "var(--c-genetics)" }}>{stats.supervisors}</div>
          <div className="text-[9px] sm:text-[11px] text-muted-foreground mt-0.5 whitespace-nowrap">مشرفين</div>
        </div>
        <div className="p-3 sm:p-4 text-center">
          <Layers className="h-3.5 w-3.5 sm:h-4 sm:w-4 mx-auto mb-1" style={{ color: "var(--c-creation)" }} />
          <div className="text-base sm:text-lg font-black" style={{ fontFamily: '"Cairo", "Tajawal", sans-serif', color: "var(--c-creation)" }}>{stats.categories}</div>
          <div className="text-[9px] sm:text-[11px] text-muted-foreground mt-0.5 whitespace-nowrap">أقسام</div>
        </div>
        <div className="p-3 sm:p-4 text-center">
          <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4 mx-auto mb-1" style={{ color: "var(--c-critic)" }} />
          <div className="text-base sm:text-lg font-black" style={{ fontFamily: '"Cairo", "Tajawal", sans-serif', color: "var(--c-critic)" }}>AI</div>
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
              fontFamily: '"Amiri Quran", "Amiri", "Tajawal", serif',
              color: "oklch(0.78 0.14 175)",
              textShadow: "0 0 18px oklch(0.78 0.14 175 / 0.45)",
            }}
          >
            بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ
          </p>
          <p
            translate="no"
            className="notranslate text-base sm:text-xl leading-loose max-w-2xl mx-auto px-1"
            style={{
              fontFamily: '"Amiri Quran", "Amiri", "Tajawal", serif',
              color: "oklch(0.82 0.12 165)",
              textShadow: "0 0 14px oklch(0.82 0.12 165 / 0.35)",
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
                className="glass rounded-2xl p-5 hover:bg-white/5 transition animate-pop-in">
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
                <Link to="/post/$id" params={{ id: p.id }} preload="intent" className="block hover:opacity-80 transition">
                  <h3 className="font-bold text-base mb-1.5">{p.title}</h3>
                </Link>
                <p className="text-xs text-muted-foreground line-clamp-3 leading-relaxed">
                  {plainText(p.content).slice(0, 200)}...
                </p>
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/10 text-[11px]">
                  <span className="text-muted-foreground">
                    {p.author_name ?? "—"} · {new Date(p.created_at).toLocaleDateString("ar")}
                  </span>
                  <div className="flex items-center gap-2">
                    <Link to="/post/$id" params={{ id: p.id }} preload="intent" className="text-primary font-semibold hover:underline">
                      اقرأ المزيد ←
                    </Link>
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
      const el = document.getElementById("posts-list");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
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
