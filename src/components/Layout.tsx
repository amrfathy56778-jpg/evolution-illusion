import { Link, Outlet, useRouterState } from "@tanstack/react-router";
import { useAuth } from "@/hooks/useAuth";
import { LogIn, LogOut, Home, Sparkles, Dna, Leaf, Microscope, Shield, Sun, Moon, Globe, Check, X, LayoutGrid, BookOpen, RefreshCw, Loader2 } from "lucide-react";
import AppearanceMenu from "@/components/AppearanceMenu";
import { loadAppearance } from "@/lib/appearance";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { createPortal } from "react-dom";
import logo from "@/assets/logo.png";

const NAV = [
  { to: "/", label: "الرئيسية", icon: Home, color: "var(--c-home)" },
  { to: "/critic", label: "ناقد التطور الذكي", icon: Sparkles, color: "var(--c-critic)" },
  { to: "/critique", label: "نقد التطور", icon: Microscope, color: "var(--c-critique)" },
  { to: "/evolution", label: "أساسيات التطور", icon: Leaf, color: "var(--c-evolution)" },
  { to: "/genetics", label: "علم الوراثة", icon: Dna, color: "var(--c-genetics)" },
  { to: "/creation", label: "إبداع الخالق", icon: Sparkles, color: "var(--c-creation)" },
] as const;

export default function Layout() {
  const { user, isStaff, isOwner, signOut } = useAuth();
  const { location } = useRouterState();
  const path = location.pathname;
  // Show categories nav only on home, section pages and posting pages.
  const showNav = path === "/" || ["/critique", "/evolution", "/genetics", "/creation", "/guest-post"].some(p => path === p || path.startsWith(p + "/"));
  // Reading-focused pages should maximize horizontal space
  const isReadingFocus = path.startsWith("/post/") || path === "/critic";
  const minimalHeader = isReadingFocus;

  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [mounted, setMounted] = useState(false);
  // Logo: fade in only once the image has actually loaded, so it never pops
  // in small, flashes its glow, or jumps size on first paint.
  const [logoLoaded, setLogoLoaded] = useState(false);
  const logoRef = useRef<HTMLImageElement>(null);
  useEffect(() => {
    if (logoRef.current?.complete) setLogoLoaded(true);
  }, []);
  useEffect(() => {
    setTheme(localStorage.getItem("theme") === "light" ? "light" : "dark");
    setMounted(true);
  }, []);
  useEffect(() => {
    if (!mounted) return;
    document.documentElement.classList.toggle("light", theme === "light");
    localStorage.setItem("theme", theme);
  }, [theme, mounted]);

  // Load persisted appearance (theme tokens + FX toggle) once on mount.
  useEffect(() => { loadAppearance(); }, []);

  // Theme toggle — instant flip, no animation.
  const toggleTheme = () => setTheme(theme === "dark" ? "light" : "dark");


  return (
    <div className="ambient-orbs relative min-h-screen">
      <header className="site-header relative z-20">
        <div className="mx-auto max-w-6xl px-4 py-3 flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2 group shrink-0">
            <img ref={logoRef} src={logo} alt="وهم التطور" width={1137} height={1063} onLoad={() => setLogoLoaded(true)} className={`site-logo h-10 w-auto object-contain transition-opacity duration-300 ${logoLoaded ? "opacity-100" : "opacity-0"}`} />
          </Link>

          <div className="flex-1 flex items-center justify-end gap-2 flex-wrap">
            {showNav && !minimalHeader && <SectionsButton current={path}/>}
            {!minimalHeader && <AppearanceMenu />}
            <button onClick={toggleTheme}
              title={theme === "dark" ? "وضع نهاري" : "وضع ليلي"}
              className="liquid-glass inline-flex items-center justify-center h-9 w-9 rounded-full">
              {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
            {!minimalHeader && <TranslateButton />}
            {isStaff && (
              <Link to="/admin" title={isOwner ? "لوحة المالك" : "لوحة المشرف"}
                className="liquid-glass inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold">
                <Shield className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{isOwner ? "لوحة المالك" : "لوحة المشرف"}</span>
              </Link>
            )}
            {user ? (
              <button onClick={signOut} title="خروج" aria-label="خروج"
                className="liquid-glass inline-flex items-center justify-center h-9 w-9 rounded-full text-destructive">
                <LogOut className="h-3.5 w-3.5" />
              </button>
            ) : (
              <Link to="/auth" search={{}} title="دخول" aria-label="دخول"
                className="liquid-glass inline-flex items-center justify-center h-9 w-9 rounded-full text-primary">
                <LogIn className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>

        </div>
      </header>

      <main className={`relative z-10 mx-auto px-2 sm:px-4 py-4 ${isReadingFocus ? "max-w-5xl" : "max-w-6xl"}`}>
        <Outlet />
      </main>

      <footer className="relative z-10 mx-auto max-w-6xl px-4 py-8 text-center text-xs text-muted-foreground">
        وهم التطور · منصة علمية للنقد المنهجي · {new Date().getFullYear()}
      </footer>
      {/* Hidden anchor required by Google Translate script */}
      <div id="google_translate_element" className="sr-only" aria-hidden="true"/>
    </div>
  );
}

/** Button that pops a stunning ring of section links instead of consuming screen space. */
function SectionsButton({ current }: { current: string }) {
  const [open, setOpen] = useState(false);
  const [indexOpen, setIndexOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button onClick={() => setOpen(true)} title="الأقسام" aria-label="الأقسام"
        className="liquid-glass inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-xs font-bold">
        <LayoutGrid className="h-3.5 w-3.5"/>
        <span className="hidden sm:inline">الأقسام</span>
      </button>
      {open && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xl animate-pop-in"
             onClick={() => setOpen(false)}>
          <div onClick={e => e.stopPropagation()}
            className="w-full max-w-md glass-strong rounded-3xl p-4 shadow-2xl border border-white/10">
            <div className="flex items-center justify-between px-2 py-2 border-b border-white/10 mb-3">
              <div className="flex items-center gap-2 text-xs font-bold"><LayoutGrid className="h-4 w-4"/> تصفّح الأقسام</div>
              <button onClick={() => setOpen(false)} className="p-1 rounded-md hover:bg-white/10"><X className="h-3.5 w-3.5"/></button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {NAV.map((item) => {
                const Icon = item.icon;
                const active = current === item.to;
                return (
                  <Link key={item.to} to={item.to} onClick={() => setOpen(false)}
                    style={{
                      borderColor: active ? item.color : undefined,
                    }}
                    className={`flex items-center gap-2 p-3 rounded-2xl text-right transition border border-transparent ${active ? "bg-white/10" : "hover:bg-white/10"}`}>
                    <div className="h-8 w-8 rounded-full grid place-items-center shrink-0"
                      style={{ background: `color-mix(in oklab, ${item.color} 22%, transparent)`, color: item.color }}>
                      <Icon className="h-4 w-4"/>
                    </div>
                    <span data-section-label className="text-xs font-bold" style={{ color: item.color }}>{item.label}</span>
                  </Link>
                );
              })}
            </div>
            <button
              onClick={() => { setOpen(false); setIndexOpen(true); }}
              className="mt-3 w-full flex items-center justify-center gap-2 p-3 rounded-2xl text-sm font-bold border border-white/10 hover:bg-white/10 transition"
              style={{ background: "color-mix(in oklab, var(--primary) 14%, transparent)", color: "var(--primary)" }}>
              <BookOpen className="h-4 w-4"/>
              الفهرس (بالذكاء الاصطناعي)
            </button>
          </div>
        </div>,
        document.body
      )}
      {indexOpen && <IndexModal onClose={() => setIndexOpen(false)} />}
    </>
  );
}

type IndexCategory = { name: string; items: { id: string; title: string }[] };

function IndexModal({ onClose }: { onClose: () => void }) {
  const { isStaff } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<IndexCategory[]>([]);
  const [generatedAt, setGeneratedAt] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const load = async () => {
    setLoading(true);
    const { data: row } = await supabase.from("ai_index").select("data, generated_at").eq("id", 1).maybeSingle();
    setData(((row?.data as unknown) as IndexCategory[]) ?? []);
    setGeneratedAt(row?.generated_at ?? null);
    setLoading(false);
  };
  useEffect(() => { load(); }, []);

  const refresh = async () => {
    if (!isStaff || refreshing) return;
    setRefreshing(true);
    try {
      const { data: r, error } = await supabase.functions.invoke("generate-index");
      if (error) throw error;
      if (r?.error) throw new Error(r.error);
      setData((r?.data as IndexCategory[]) ?? []);
      setGeneratedAt(new Date().toISOString());
      toast.success("تم تحديث الفهرس");
    } catch (e) {
      toast.error("تعذّر تحديث الفهرس: " + ((e as Error)?.message ?? "خطأ"));
    } finally { setRefreshing(false); }
  };

  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/70 backdrop-blur-xl animate-pop-in"
         onClick={onClose}>
      <div onClick={e => e.stopPropagation()}
        className="w-full max-w-lg glass-strong rounded-3xl shadow-2xl border border-white/10 flex flex-col"
        style={{ maxHeight: "85vh" }}>
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <div className="flex items-center gap-2 text-sm font-bold">
            <BookOpen className="h-4 w-4 text-primary"/> فهرس المقالات
            <span className="text-[10px] font-normal text-muted-foreground">بالذكاء الاصطناعي</span>
          </div>
          <div className="flex items-center gap-1">
            {isStaff && (
              <button onClick={refresh} disabled={refreshing} title="إعادة تحديث الفهرس"
                className="liquid-glass inline-flex items-center gap-1 px-2.5 h-8 rounded-full text-[11px] font-bold disabled:opacity-50">
                {refreshing ? <Loader2 className="h-3.5 w-3.5 animate-spin"/> : <RefreshCw className="h-3.5 w-3.5"/>}
                تحديث
              </button>
            )}
            <button onClick={onClose} className="p-1 rounded-md hover:bg-white/10"><X className="h-3.5 w-3.5"/></button>
          </div>
        </div>
        <div className="overflow-y-auto px-4 py-3 scrollbar-thin">
          {loading ? (
            <div className="py-10 text-center text-muted-foreground text-xs"><Loader2 className="h-5 w-5 animate-spin inline"/></div>
          ) : data.length === 0 ? (
            <div className="py-10 text-center text-muted-foreground text-sm">
              لم يُولَّد الفهرس بعد.{isStaff ? " اضغط زر التحديث لإنشائه." : ""}
            </div>
          ) : (
            <div className="space-y-4">
              {data.map((cat, i) => (
                <div key={i} className="space-y-1.5">
                  <h3 className="text-sm font-extrabold text-primary border-b border-white/10 pb-1.5">{cat.name}</h3>
                  <ul className="space-y-0.5">
                    {cat.items.map((it) => (
                      <li key={it.id}>
                        <Link to="/post/$id" params={{ id: it.id }} onClick={onClose}
                          className="block px-2 py-1.5 rounded-lg text-xs hover:bg-white/10 transition text-right">
                          • {it.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
        {generatedAt && (
          <div className="px-4 py-2 border-t border-white/10 text-[10px] text-muted-foreground text-center">
            آخر تحديث: {new Date(generatedAt).toLocaleString("ar")}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

// Custom Google Translate launcher — neat vertical scrollable language list
const LANGS: { code: string; label: string; native: string }[] = [
  { code: "ar", label: "Arabic", native: "العربية" },
  { code: "en", label: "English", native: "English" },
  { code: "fr", label: "French", native: "Français" },
  { code: "es", label: "Spanish", native: "Español" },
  { code: "de", label: "German", native: "Deutsch" },
  { code: "it", label: "Italian", native: "Italiano" },
  { code: "pt", label: "Portuguese", native: "Português" },
  { code: "ru", label: "Russian", native: "Русский" },
  { code: "tr", label: "Turkish", native: "Türkçe" },
  { code: "fa", label: "Persian", native: "فارسی" },
  { code: "ur", label: "Urdu", native: "اردو" },
  { code: "id", label: "Indonesian", native: "Bahasa Indonesia" },
  { code: "ms", label: "Malay", native: "Bahasa Melayu" },
  { code: "hi", label: "Hindi", native: "हिन्दी" },
  { code: "bn", label: "Bengali", native: "বাংলা" },
  { code: "zh-CN", label: "Chinese (Simplified)", native: "简体中文" },
  { code: "zh-TW", label: "Chinese (Traditional)", native: "繁體中文" },
  { code: "ja", label: "Japanese", native: "日本語" },
  { code: "ko", label: "Korean", native: "한국어" },
  { code: "nl", label: "Dutch", native: "Nederlands" },
  { code: "sv", label: "Swedish", native: "Svenska" },
  { code: "pl", label: "Polish", native: "Polski" },
  { code: "uk", label: "Ukrainian", native: "Українська" },
  { code: "el", label: "Greek", native: "Ελληνικά" },
  { code: "he", label: "Hebrew", native: "עברית" },
  { code: "th", label: "Thai", native: "ไทย" },
  { code: "vi", label: "Vietnamese", native: "Tiếng Việt" },
  { code: "sw", label: "Swahili", native: "Kiswahili" },
];

function getCurrentLang(): string {
  if (typeof document === "undefined") return "ar";
  const m = document.cookie.match(/googtrans=\/[^/]+\/([^;]+)/);
  if (m?.[1]) return m[1];
  try {
    const stored = localStorage.getItem("siteLang");
    if (stored) return stored;
  } catch {}
  return "ar";
}

function setLang(code: string) {
  // Set cookie on the current host AND the parent domain (Google reads either)
  const value = `/ar/${code}`;
  const host = window.location.hostname;
  const parts = host.split(".");
  const root = parts.length > 1 ? "." + parts.slice(-2).join(".") : host;
  // Clear prior cookie first (paths/domains that may linger).
  document.cookie = `googtrans=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT`;
  document.cookie = `googtrans=; path=/; domain=${root}; expires=Thu, 01 Jan 1970 00:00:01 GMT`;
  if (code !== "ar") {
    document.cookie = `googtrans=${value}; path=/`;
    document.cookie = `googtrans=${value}; path=/; domain=${root}`;
  }
  try { localStorage.setItem("siteLang", code); } catch {}
  // Trigger sweep animation then reload so Google Translate applies the new target language
  const sweep = document.createElement("div");
  sweep.className = "lang-sweep";
  document.body.appendChild(sweep);
  setTimeout(() => window.location.reload(), 700);
}

function TranslateButton() {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("ar");
  useEffect(() => {
    setCurrent(getCurrentLang());
    // Restore last chosen language from localStorage if cookie was wiped
    try {
      const stored = localStorage.getItem("siteLang");
      const cookieMatch = document.cookie.match(/googtrans=\/[^/]+\/([^;]+)/);
      const cookieLang = cookieMatch?.[1];
      if (stored && stored !== "ar" && cookieLang !== stored) {
        const host = window.location.hostname;
        const parts = host.split(".");
        const root = parts.length > 1 ? "." + parts.slice(-2).join(".") : host;
        document.cookie = `googtrans=/ar/${stored}; path=/`;
        document.cookie = `googtrans=/ar/${stored}; path=/; domain=${root}`;
      }
    } catch {}
    // Load Google Translate script once globally so cookie-based translation applies on every page.
    if (!(window as any).__gt_loaded) {
      (window as any).__gt_loaded = true;
      (window as any).googleTranslateElementInit = () => {
        // eslint-disable-next-line no-new
        new (window as any).google.translate.TranslateElement(
          {
            pageLanguage: "ar",
            autoDisplay: false,
            // SIMPLE layout — no top banner / "show original" toolbar
            layout: (window as any).google?.translate?.TranslateElement?.InlineLayout?.SIMPLE ?? 0,
          },
          "google_translate_element",
        );
        // Belt-and-braces: continually strip the banner if Google re-injects it.
        const strip = () => {
          document.querySelectorAll<HTMLElement>(
            ".goog-te-banner-frame, iframe.goog-te-banner-frame, .goog-te-ftab, .goog-te-balloon-frame, #goog-gt-tt, .goog-tooltip"
          ).forEach(el => el.remove());
          // Google sometimes injects a visible <div class="skiptranslate"> wrapper containing the bar
          document.querySelectorAll<HTMLElement>("body > .skiptranslate").forEach(el => {
            // keep our hidden anchor (#google_translate_element) intact
            if (el.id !== "google_translate_element" && !el.contains(document.getElementById("google_translate_element"))) {
              el.style.display = "none";
            }
          });
          document.body.style.top = "0px";
          document.body.style.position = "static";
          document.documentElement.style.top = "0px";
        };
        strip();
        const mo = new MutationObserver(strip);
        mo.observe(document.body, { childList: true, subtree: true });
        // Extra polling for the first few seconds in case mutations fire before observer is ready
        let count = 0;
        const iv = setInterval(() => { strip(); if (++count > 20) clearInterval(iv); }, 250);
        // Fallback: if the cookie wasn't honoured (e.g. blocked domain cookie), drive Google's own selector.
        let want = "ar";
        try { want = localStorage.getItem("siteLang") || getCurrentLang(); } catch { want = getCurrentLang(); }
        if (want && want !== "ar") {
          let tries = 0;
          const apply = setInterval(() => {
            tries++;
            const translated = /translated-(ltr|rtl)/.test(document.documentElement.className);
            const sel = document.querySelector<HTMLSelectElement>("select.goog-te-combo");
            if (translated || tries > 40) { clearInterval(apply); return; }
            if (sel && sel.options.length > 1) {
              sel.value = want;
              sel.dispatchEvent(new Event("change"));
            }
          }, 300);
        }
      };
      const s = document.createElement("script");
      s.src = "https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
      s.async = true;
      document.body.appendChild(s);
    }
  }, []);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button onClick={() => setOpen(true)} title="ترجمة الموقع"
        className="liquid-glass inline-flex items-center justify-center h-9 w-9 rounded-full">
        <Globe className="h-3.5 w-3.5" />
      </button>
      {open && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/70 backdrop-blur-xl animate-pop-in"
             onClick={() => setOpen(false)}>
          <div onClick={e => e.stopPropagation()}
            className="w-full max-w-xs glass-strong rounded-3xl p-3 shadow-2xl border border-white/10">
            <div className="flex items-center justify-between px-2 py-2 border-b border-white/10 mb-2">
              <div className="flex items-center gap-2 text-xs font-bold">
                <Globe className="h-3.5 w-3.5"/> اختر لغة الترجمة
              </div>
              <button onClick={() => setOpen(false)} className="p-1 rounded-md hover:bg-white/10">
                <X className="h-3.5 w-3.5"/>
              </button>
            </div>
            <ul className="max-h-[60vh] overflow-y-auto flex flex-col gap-0.5 scrollbar-thin">
              {LANGS.map(l => (
                <li key={l.code}>
                  <button onClick={() => setLang(l.code)}
                    className={`w-full flex items-center justify-between gap-2 text-right px-3 py-2.5 rounded-xl text-sm transition ${
                      l.code === current ? "bg-primary/20 text-primary font-bold" : "hover:bg-white/10"}`}>
                    <span className="flex flex-col items-start">
                      <span>{l.native}</span>
                      <span className="text-[10px] text-muted-foreground">{l.label}</span>
                    </span>
                    {l.code === current && <Check className="h-3.5 w-3.5"/>}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}