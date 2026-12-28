import { Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Icon, Lightbox, media, t, waLink, type IconName, type SiteData } from "./ui";

export const DAYS = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
export const DAY_SHORT = ["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"];
const JS_DAY = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];

/** İstanbul saatine göre bugünün tarihi (YYYY-MM-DD). */
export function todayIso() {
  return new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
}
export function isoAdd(iso: string, days: number) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
export function dayNameOf(iso: string) {
  return JS_DAY[new Date(`${iso}T12:00:00Z`).getUTCDay()];
}
/** Verilen tarihin bulunduğu haftanın pazartesisi. */
export function mondayOf(iso: string) {
  const wd = (new Date(`${iso}T12:00:00Z`).getUTCDay() + 6) % 7;
  return isoAdd(iso, -wd);
}
export const fmtDate = (iso: string) => iso.split("-").reverse().join(".");
const MONTHS = ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"];
export const shortDate = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;

export function lessonIcon(name: string): IconName {
  const n = name.toLocaleLowerCase("tr");
  if (n.includes("online")) return "video";
  if (n.includes("reformer")) return "reformer";
  if (n.includes("cadillac")) return "layers";
  if (n.includes("chair")) return "user";
  if (n.includes("mat")) return "mat";
  if (n.includes("sculpt")) return "bolt";
  if (n.includes("fonksiyonel")) return "users";
  if (n.includes("hamile")) return "heart";
  return "star";
}
const isOnline = (name: string) => name.toLocaleLowerCase("tr").includes("online");

/* ------------------------------------------------------------------ */
/* Açılış: online ders hızlı formu (WhatsApp'a mesaj)                   */
/* ------------------------------------------------------------------ */
export function OnlineQuick({ site }: { site: SiteData }) {
  const s = site.settings as Record<string, any>;
  const c = s.contact as Record<string, string>;
  const names = (site.lessonCategories as any[]).map((x) => x.name as string);
  const [name, setName] = useState("");
  const [lesson, setLesson] = useState(names.find(isOnline) ?? names[0] ?? "Online Ders");
  const [type, setType] = useState("Birebir");
  const [when, setWhen] = useState("Akşam");
  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const msg = `${t("oq_msg")}\n\nAd Soyad: ${name.trim()}\nDers: ${lesson}\nDers tipi: ${type}\nUygun zaman: ${when}`;
    window.open(waLink(c.whatsapp, msg), "_blank", "noopener");
  };
  return (
    <form className="n6-oq" id="online-form" onSubmit={send}>
      <div className="n6-oq-h">
        {t("oq_live") && <span className="live"><b />{t("oq_live")}</span>}
        <h2 className="disp">{s.hero?.online_title || "Online ders"}</h2>
        <p>{s.hero?.online_text}</p>
      </div>
      <label>{t("oq_name")}<input className="n6-in" required minLength={2} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ad Soyad" autoComplete="name" /></label>
      <label>{t("oq_lesson")}
        <select className="n6-in" value={lesson} onChange={(e) => setLesson(e.target.value)}>{names.map((n) => (<option key={n}>{n}</option>))}</select>
      </label>
      <div className="n6-oq-seg" role="radiogroup" aria-label="Ders tipi">
        {["Birebir", "Küçük grup"].map((t) => (<button type="button" role="radio" aria-checked={type === t} key={t} onClick={() => setType(t)}>{t}</button>))}
      </div>
      <div className="n6-oq-seg four" role="radiogroup" aria-label="Uygun zaman">
        {["Sabah", "Öğle", "Akşam", "Hafta sonu"].map((t) => (<button type="button" role="radio" aria-checked={when === t} key={t} onClick={() => setWhen(t)}>{t}</button>))}
      </div>
      <button className="n6-oq-go"><Icon n="wa" s={20} />{t("oq_btn")}</button>
      <div className="n6-oq-alt">
        <Link to="/online-dersler"><Icon n="mail" s={15} />{t("oq_mail")}</Link>
        <Link to="/randevu" search={{ ders: lesson }}><Icon n="calendar" s={15} />{t("oq_member")}</Link>
      </div>
      {t("oq_note") && <p className="n6-oq-note">{t("oq_note")}</p>}
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Stüdyo görselleri: oval yörüngede akan, imlece tepki veren şerit     */
/* ------------------------------------------------------------------ */
const large = (u: string) => u.replace(/^(\/assets\/studio\/g\d+)\.jpg$/, "$1-l.jpg");

export function StudioFlow({ site }: { site: SiteData }) {
  const items = site.gallery as { id: number; image: string; caption: string | null }[];
  const [idx, setIdx] = useState<number | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const list = useMemo(() => [...items, ...items], [items]);

  useEffect(() => {
    const w = wrap.current as HTMLDivElement, t = track.current as HTMLDivElement;
    if (!w || !t || !items.length) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const els = Array.from(t.children) as HTMLElement[];
    let geo: { l: number; w: number }[] = [];
    let half = 1, vw = w.clientWidth;
    const measure = () => {
      geo = els.map((e) => ({ l: e.offsetLeft, w: e.offsetWidth }));
      half = Math.max(1, t.scrollWidth / 2);
      vw = w.clientWidth;
    };
    measure();
    const imgs = t.querySelectorAll("img");
    imgs.forEach((im) => im.addEventListener("load", measure));
    const ro = new ResizeObserver(measure);
    ro.observe(w);

    let pos = 0, v = reduce ? 0 : 0.45, target = v, visible = true, raf = 0, drag: null | { x: number; p: number } = null, moved = 0;
    const base = reduce ? 0 : 0.45;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(tick); }, { rootMargin: "100px" });
    io.observe(w);

    function tick() {
      raf = 0;
      if (!visible) return;
      if (!drag) { v += (target - v) * 0.06; pos -= v; }
      pos = ((pos % half) - half) % half;
      t.style.transform = `translate3d(${pos}px,0,0)`;
      const c = vw / 2;
      for (let i = 0; i < els.length; i++) {
        const g = geo[i]; if (!g) continue;
        const x = g.l + g.w / 2 + pos;
        const k = Math.max(-1.4, Math.min(1.4, (x - c) / (vw * 0.62)));
        const y = k * k * 46, sc = 1 - k * k * 0.14, r = k * 5;
        els[i].style.transform = `translate3d(0,${y.toFixed(1)}px,0) rotate(${r.toFixed(2)}deg) scale(${sc.toFixed(3)})`;
        els[i].style.opacity = String(Math.max(0.35, 1 - Math.abs(k) * 0.42));
      }
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);

    const onMove = (e: PointerEvent) => {
      const r = w.getBoundingClientRect();
      if (drag) { const dx = e.clientX - drag.x; moved = Math.max(moved, Math.abs(dx)); pos = drag.p + dx; return; }
      if (e.pointerType !== "mouse") return;
      const n = (e.clientX - r.left) / r.width - 0.5; // -0.5 .. 0.5
      target = reduce ? 0 : n * 7; // imlecin olduğu yöne doğru akar, ortada yavaşlar
    };
    const onLeave = () => { target = base; drag = null; };
    const onDown = (e: PointerEvent) => { if (e.pointerType === "mouse") return; drag = { x: e.clientX, p: pos }; moved = 0; };
    const onUp = () => { if (drag) { v = 0; target = base; } drag = null; };
    w.addEventListener("pointermove", onMove);
    w.addEventListener("pointerleave", onLeave);
    w.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    (w as any).__moved = () => moved;
    return () => {
      cancelAnimationFrame(raf); io.disconnect(); ro.disconnect();
      imgs.forEach((im) => im.removeEventListener("load", measure));
      w.removeEventListener("pointermove", onMove); w.removeEventListener("pointerleave", onLeave);
      w.removeEventListener("pointerdown", onDown); window.removeEventListener("pointerup", onUp);
    };
  }, [list, items.length]);

  if (!items.length) return null;
  const open = (i: number) => { const m = (wrap.current as any)?.__moved?.() ?? 0; if (m < 8) setIdx(i % items.length); };
  return (
    <section className="n6-flow" id="galeri" aria-label="Stüdyomuzdan kareler">
      <div className="wrap n6-flow-h">
        <div><span className="mono k">{t("gal_k")}</span><h2 className="disp">{t("gal_title")}</h2></div>
        {t("gal_note") && <p>{t("gal_note")}</p>}
      </div>
      <div className="n6-flow-w" ref={wrap}>
        <div className="n6-flow-t" ref={track}>
          {list.map((g, i) => (
            <button key={`${g.id}-${i}`} className="n6-oval" onClick={() => open(i)} aria-label={g.caption ?? "Görseli büyüt"} tabIndex={i < items.length ? 0 : -1}>
              <img src={media(g.image)} alt={i < items.length ? g.caption ?? "Stüdyo görseli" : ""} loading={i < 8 ? "eager" : "lazy"} decoding="async" draggable={false} />
              {g.caption && <span>{g.caption}</span>}
            </button>
          ))}
        </div>
      </div>
      {idx !== null && <Lightbox natural items={items.map((g) => ({ image: large(g.image), caption: g.caption }))} index={idx} onClose={() => setIdx(null)} />}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Google yorumları                                                     */
/* ------------------------------------------------------------------ */
function initials(n: string) {
  return n.split(/\s+/).map((x) => x[0]).slice(0, 2).join("").toLocaleUpperCase("tr");
}
/** Fotoğraf listesi dizi ya da JSON metni olarak gelebilir. */
function toList(v: unknown): string[] {
  if (Array.isArray(v)) return v.filter((x) => typeof x === "string");
  if (typeof v === "string") { try { const j = JSON.parse(v); return Array.isArray(j) ? j.filter((x) => typeof x === "string") : []; } catch { return []; } }
  return [];
}
export function ReviewsFlow({ site, embed = false }: { site: SiteData; embed?: boolean }) {
  const c = (site.settings as any).contact as Record<string, string>;
  const g = site.google as null | { rating: number | null; count: number | null; url: string | null; reviews: any[] };
  type Rv = { author: string; rating: number; text: string; date: string; photo: string | null; images: string[] };
  const list: Rv[] = [
    ...(site.reviews as any[]).map((r) => ({ author: r.author, rating: r.rating, text: r.text, date: r.date, photo: r.photo, images: toList(r.images) })),
    ...(g?.reviews ?? []).map((r: any) => ({ ...r, images: [] as string[] })),
  ];
  const url = c.google_reviews_url || g?.url || c.maps;
  const rating = g?.rating ? g.rating.toFixed(1).replace(".", ",") : c.google_rating;
  const count = g?.count ?? c.google_count;
  const rail = useRef<HTMLDivElement>(null);
  const [lb, setLb] = useState<null | { items: { image: string }[]; i: number }>(null);
  const go = (d: 1 | -1) => rail.current?.scrollBy({ left: d * Math.min(rail.current.clientWidth * 0.8, 760), behavior: "smooth" });
  if (!list.length && !url) return null;
  const body = (<>
        <div className="n6-sh">
          <div>
            <span className="mono k">{t("rv_k")}</span>
            <h2 className="disp">{t("rv_title")}</h2>
            {rating ? <p><span className="n6-gbadge"><Icon n="google" /> {rating} <span style={{ color: "#e0a43c" }}>★★★★★</span>{count ? <span style={{ color: "var(--muted)", fontWeight: 400 }}>{count} yorum</span> : null}</span></p> : null}
          </div>
          {list.length > 1 && (
            <div className="n6-arrows"><button aria-label="Geri" onClick={() => go(-1)}><Icon n="arrowl" /></button><button aria-label="İleri" onClick={() => go(1)}><Icon n="arrow" /></button></div>
          )}
        </div>
        <div className="n6-rail n6-rvrail" ref={rail}>
          {list.map((r, i) => (
            <article className="n6-rv2" key={i}>
              <div className="top">
                <i className="av">{r.photo ? <img src={media(r.photo)} alt="" loading="lazy" referrerPolicy="no-referrer" /> : initials(r.author || "G")}</i>
                <span><b>{r.author}</b><small>{r.date || "Google"}</small></span>
                <Icon n="google" s={20} />
              </div>
              <div className="stars" aria-label={`${r.rating} yıldız`}>{"★".repeat(Math.max(1, Math.min(5, r.rating || 5)))}</div>
              <p>{r.text}</p>
              {r.images.length > 0 && (
                <div className="ph">
                  {r.images.slice(0, 4).map((im, j) => (
                    <button key={j} onClick={() => setLb({ items: r.images.map((x) => ({ image: x })), i: j })} aria-label="Fotoğrafı büyüt"><img src={media(im)} alt="" loading="lazy" referrerPolicy="no-referrer" /></button>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
        <div className="n6-rvmore">
          <a href={url} target="_blank" rel="noopener"><Icon n="google" s={20} />{t("rv_more")}{count ? ` (${count})` : ""}<Icon n="arrow" s={18} /></a>
        </div>
      </>);
  const lightbox = lb && <Lightbox natural items={lb.items} index={lb.i} onClose={() => setLb(null)} />;
  if (embed) return <div className="n6-rvs n6-duo-rv" id="yorumlar">{body}{lightbox}</div>;
  return (
    <section className="n6-sec n6-cream n6-rvs" id="yorumlar">
      <div className="wrap">{body}</div>
      {lightbox}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Ders paketleri                                                       */
/* ------------------------------------------------------------------ */
export function Packages({ site, title = true }: { site: SiteData; title?: boolean }) {
  const cats = site.lessonCategories as any[];
  const [open, setOpen] = useState<any>(null);
  const featured = cats.find((x) => isOnline(x.name));
  const rest = cats.filter((x) => x !== featured);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(null); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);
  const card = (x: any, big = false) => (
    <article
      key={x.id}
      className={`n6-pk${big ? " big" : ""}`}
      tabIndex={0}
      role="button"
      aria-label={`${x.name} — ${t("pk_hover")}`}
      onClick={() => setOpen(x)}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpen(x); } }}
    >
      {x.image ? <img src={media(x.image)} alt="" loading="lazy" decoding="async" /> : null}
      <div className="sh" />
      {t("pk_hover") && <span className="n6-pk-look"><Icon n="search" s={16} />{t("pk_hover")}</span>}
      <div className="cap">
        <span className="ic"><Icon n={lessonIcon(x.name)} s={big ? 22 : 18} /></span>
        {big && t("pk_featured") && <span className="badge">{t("pk_featured")}</span>}
        <h3 className="disp">{x.name}</h3>
        {big && <div className="desc"><p>{x.description}</p></div>}
      </div>
    </article>
  );
  return (
    <div>
      {title && (
        <div className="n6-sh">
          <div><span className="mono k">{t("pk_k")}</span><h2 className="disp">{t("pk_title")}</h2>{t("pk_note") && <p className="n6-note-line">{t("pk_note")}</p>}</div>
          {t("pk_btn_top") && <Link className="n6-btn ghost" to="/randevu"><Icon n="calendar" s={16} />{t("pk_btn_top")}</Link>}
        </div>
      )}
      <div className="n6-pks">
        {featured && card(featured, true)}
        {rest.map((x) => card(x))}
      </div>
      {open && (
        <div className="n6-modal n6-pkm" role="dialog" aria-modal="true" aria-label={open.name} onClick={() => setOpen(null)}>
          <div onClick={(e) => e.stopPropagation()}>
            <button className="x" aria-label="Kapat" onClick={() => setOpen(null)}><Icon n="x" s={18} /></button>
            {open.image && <img src={media(open.image)} alt={open.name} />}
            <div className="b">
              <span className="ic"><Icon n={lessonIcon(open.name)} s={20} /></span>
              <h3 className="disp">{open.name}</h3>
              {(open.dur || open.cap) && <p className="meta">{open.dur ? `${open.dur} dakika` : ""}{open.dur && open.cap ? " · " : ""}{open.cap ? (open.cap > 1 ? `En fazla ${open.cap} kişi` : "Birebir") : ""}</p>}
              <p className="d">{open.description}</p>
              {t("pk_detail_note") && <div className="n6-note">{t("pk_detail_note")}</div>}
              <div className="n6-row" style={{ marginTop: 18 }}>
                <Link className="n6-submit" style={{ padding: "0 24px", flex: "1 1 auto" }} to="/randevu" search={{ ders: open.name }}><Icon n="calendar" />{t("pk_book")}</Link>
                {isOnline(open.name) && <a className="n6-btn ghost" href="#online-form" onClick={() => setOpen(null)}><Icon n="wa" s={16} />{t("oq_btn")}</a>}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Haftalık program                                                     */
/* ------------------------------------------------------------------ */
type Slot = { id: number; day: string; time: string; lesson: string; instructor?: string | null };
export function WeekSchedule({ rows, book = true, dark = true }: { rows: Slot[]; book?: boolean; dark?: boolean }) {
  const today = todayIso();
  const mon = mondayOf(today);
  const todayName = dayNameOf(today);
  const [day, setDay] = useState(todayName);
  const [f, setF] = useState<string>("");
  const [all, setAll] = useState(false);
  const lessons = useMemo(() => Array.from(new Set(rows.map((r) => r.lesson))).sort((a, b) => a.localeCompare(b, "tr")), [rows]);
  const by = useMemo(() => {
    const m: Record<string, Slot[]> = {};
    for (const d of DAYS) m[d] = rows.filter((r) => r.day === d).sort((a, b) => a.time.localeCompare(b.time));
    return m;
  }, [rows]);
  const show = (by[day] ?? []).filter((r) => !f || r.lesson === f);
  return (
    <div className={`n6-wk${dark ? " dark" : ""}`}>
      <div className="n6-wk-days" role="tablist" aria-label="Günler">
        {DAYS.map((d, i) => {
          const n = (by[d] ?? []).filter((r) => !f || r.lesson === f).length;
          const date = isoAdd(mon, i);
          return (
            <button key={d} role="tab" aria-selected={!all && day === d} className={d === todayName ? "today" : ""} onClick={() => { setDay(d); setAll(false); }}>
              <small>{DAY_SHORT[i]}</small><b>{Number(date.slice(8, 10))}</b><i>{n ? `${n} ders` : "—"}</i>
            </button>
          );
        })}
        <button role="tab" aria-selected={all} className="allb" onClick={() => setAll(!all)}><Icon n="calendar" s={18} /><i>Tüm hafta</i></button>
      </div>
      {lessons.length > 1 && (
        <div className="n6-wk-f">
          <button aria-pressed={!f} onClick={() => setF("")}>Tümü</button>
          {lessons.map((l) => (<button key={l} aria-pressed={f === l} onClick={() => setF(f === l ? "" : l)}><Icon n={lessonIcon(l)} s={14} />{l}</button>))}
        </div>
      )}
      {all ? (
        <div className="n6-wk-grid">
          {DAYS.map((d, i) => (
            <div key={d} className={d === todayName ? "today" : ""}>
              <h4>{d}<small>{shortDate(isoAdd(mon, i))}</small></h4>
              {(by[d] ?? []).map((r) => (
                <button key={r.id} className={`n6-wk-mini${f && r.lesson !== f ? " dim" : ""}`} onClick={() => { setDay(d); setAll(false); setF(r.lesson === f ? f : ""); }}>
                  <b>{r.time}</b>{r.lesson}
                </button>
              ))}
              {!(by[d] ?? []).length && <span className="none">Ders yok</span>}
            </div>
          ))}
        </div>
      ) : (
        <div className="n6-wk-list" key={day + f}>
          {show.length ? show.map((r, i) => (
            <div className="n6-wk-slot" key={r.id} style={{ animationDelay: `${i * 45}ms` }}>
              <span className="t">{r.time}</span>
              <span className="ic"><Icon n={lessonIcon(r.lesson)} s={18} /></span>
              <span className="l"><b>{r.lesson}</b><small>{r.instructor ? r.instructor : day}</small></span>
              {book && <Link className="b" to="/randevu" search={{ gun: r.day, saat: r.time, ders: r.lesson }}>{t("pr_slot_btn")}<Icon n="arrow" s={15} /></Link>}
            </div>
          )) : <div className="n6-wk-empty">{f ? `${day} günü ${f} dersi yok.` : `${day} günü planlı ders yok.`}</div>}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Randevu takvimi (üye, eğitmen ve yönetici panelleri)                 */
/* ------------------------------------------------------------------ */
export const ST: Record<string, string> = { pending: "Onay bekliyor", approved: "Onaylandı", cancelled: "İptal" };
export type Appt = { id: number; date: string; time: string; lesson: string; status: string; [k: string]: any };

export function ApptCalendar({ appts, who, actions, list }: { appts: Appt[]; who?: (a: Appt) => ReactNode; actions?: (a: Appt, close: () => void) => ReactNode; list?: ReactNode }) {
  const today = todayIso();
  const [view, setView] = useState<"hafta" | "liste">("hafta");
  const [mon, setMon] = useState(mondayOf(today));
  const [sel, setSel] = useState<number | null>(null);
  const week = DAYS.map((_, i) => isoAdd(mon, i));
  const inWeek = appts.filter((a) => a.date >= week[0] && a.date <= week[6]);
  const upcoming = appts.filter((a) => a.date >= today && a.status !== "cancelled");
  const pending = appts.filter((a) => a.status === "pending").length;
  const cur = appts.find((a) => a.id === sel) ?? null;
  return (
    <div className="n6-cal">
      <div className="n6-cal-stats">
        <div><small>Yaklaşan</small><b>{upcoming.length}</b></div>
        <div className="p"><small>Onay bekleyen</small><b>{pending}</b></div>
        <div><small>Bu hafta</small><b>{inWeek.filter((a) => a.status !== "cancelled").length}</b></div>
        <div><small>Sıradaki</small><b className="s">{upcoming.length ? `${shortDate([...upcoming].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0].date)} · ${[...upcoming].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0].time}` : "—"}</b></div>
      </div>
      <div className="n6-cal-bar">
        <div className="n6-seg3">
          <button aria-pressed={view === "hafta"} onClick={() => setView("hafta")}><Icon n="calendar" s={16} />Haftalık</button>
          <button aria-pressed={view === "liste"} onClick={() => setView("liste")}><Icon n="menu" s={16} />Liste</button>
        </div>
        {view === "hafta" && (
          <div className="n6-cal-nav">
            <button aria-label="Önceki hafta" onClick={() => setMon(isoAdd(mon, -7))}><Icon n="arrowl" s={18} /></button>
            <span>{shortDate(week[0])} – {shortDate(week[6])}</span>
            <button aria-label="Sonraki hafta" onClick={() => setMon(isoAdd(mon, 7))}><Icon n="arrow" s={18} /></button>
            {mon !== mondayOf(today) && <button className="tw" onClick={() => setMon(mondayOf(today))}>Bu hafta</button>}
          </div>
        )}
      </div>
      {view === "hafta" ? (
        <div className="n6-cal-grid">
          {week.map((d, i) => {
            const items = inWeek.filter((a) => a.date === d).sort((a, b) => a.time.localeCompare(b.time));
            return (
              <div key={d} className={`col${d === today ? " today" : ""}${d < today ? " past" : ""}`}>
                <h4><small>{DAY_SHORT[i]}</small>{Number(d.slice(8, 10))}</h4>
                {items.map((a) => (
                  <button key={a.id} className={`ev ${a.status}`} onClick={() => setSel(a.id)}>
                    <b>{a.time}</b><span>{a.lesson}</span>{who && <small>{who(a)}</small>}
                  </button>
                ))}
                {!items.length && <span className="none">·</span>}
              </div>
            );
          })}
        </div>
      ) : list}
      {cur && (
        <div className="n6-modal" role="dialog" aria-modal="true" onClick={() => setSel(null)}>
          <div onClick={(e) => e.stopPropagation()} style={{ maxWidth: 460 }}>
            <header><span>Randevu</span><button aria-label="Kapat" onClick={() => setSel(null)}><Icon n="x" s={18} /></button></header>
            <div className="body" style={{ whiteSpace: "normal" }}>
              <div className="n6-apd">
                <span className={`n6-st ${cur.status}`}>{ST[cur.status]}</span>
                <h3 className="disp">{cur.lesson}</h3>
                <p><Icon n="calendar" s={16} />{fmtDate(cur.date)} · {dayNameOf(cur.date)} · {cur.time}</p>
                {who && <p><Icon n="user" s={16} />{who(cur)}</p>}
                {cur.instructor_name && <p><Icon n="star" s={16} />Eğitmen: {cur.instructor_name}</p>}
                {cur.note && <p style={{ whiteSpace: "pre-line" }}><Icon n="info" s={16} />{cur.note}</p>}
              </div>
              {actions && <div className="n6-row" style={{ marginTop: 16 }}>{actions(cur, () => setSel(null))}</div>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
