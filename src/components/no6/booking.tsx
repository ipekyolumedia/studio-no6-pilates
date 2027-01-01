/**
 * GlintFit tarzı randevu arayüzü: gün şeridi + ders kartları, haftalık takvim (eğitmen/yönetici),
 * ders penceresi (yer ayırma, iptal, katılımcılar, yoklama), paket kartı, üye ve eğitmen görünümleri.
 */
import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, Icon, Msg, path, t } from "./ui";
import { DAY_SHORT, fmtDate, isoAdd, lessonIcon, mondayOf, shortDate, todayIso } from "./studio";
import { downloadIcs, FixedSlots, RateBox } from "./extras";

export type BSess = { id: number; date: string; time: string; lesson_id: number; instructor_id: number; cap: number; lesson: string; dur: number; instructor: string; color: string | null; booked: number; past?: boolean };
export type BSettings = { cancelHours: number; remindDays: number; lowLessons: number; calStart: number; calEnd: number; openDays: number; waitlist?: boolean; fixed?: boolean; rating?: boolean };
type MsgT = { t: "ok" | "err"; s: string } | null;

const DAYL = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
export const fDL = (iso: string) => `${Number(iso.slice(8, 10))} ${shortDate(iso).split(" ")[1]} ${DAYL[new Date(`${iso}T12:00:00Z`).getUTCDay()]}`;
const wd = (iso: string) => (new Date(`${iso}T12:00:00Z`).getUTCDay() + 6) % 7;
export const endT = (time: string, dur: number) => { const [h, m] = time.split(":").map(Number); const x = h * 60 + m + (dur || 50); return `${String(Math.floor(x / 60) % 24).padStart(2, "0")}:${String(x % 60).padStart(2, "0")}`; };
const isPastS = (s: { date: string; time: string }) => Date.parse(`${s.date}T${s.time}:00+03:00`) <= Date.now();
export const insColor = (c: string | null | undefined, id = 0) => c || ["#b5715e", "#7b6a5c", "#8b7353", "#6f8a6a", "#7b5689", "#5d7a8c"][id % 6];
export const TL = (n: number) => `${Math.round(n).toLocaleString("tr-TR")} ₺`;

function Dots({ n, cap }: { n: number; cap: number }) {
  return <span className="bk-dots" aria-hidden>{Array.from({ length: Math.min(cap, 12) }, (_, k) => <i key={k} className={k < n ? "f" : ""} />)}</span>;
}

export function Tag({ k, children }: { k: string; children: ReactNode }) {
  return <span className={`bk-tag ${k}`}>{children}</span>;
}
const stCls: Record<string, string> = { ok: "g", soon: "w", late: "r", done: "r", none: "" };

/* ------------------------------------------------------------------ */
/* Paket kartı                                                          */
/* ------------------------------------------------------------------ */
export function PkgCard({ pkg, compact = false }: { pkg: any; compact?: boolean }) {
  if (!pkg) return (
    <div className="bk-pkg empty"><Icon n="info" s={20} /><div><b>Paket tanımlı değil</b>{t("bk_nopkg") && <p>{t("bk_nopkg")}</p>}</div></div>
  );
  const st = pkg.status ?? { k: "ok", label: "Aktif", rem: pkg.total - pkg.used };
  const rem = Math.max(0, pkg.total - pkg.used);
  const pct = pkg.total ? Math.min(100, (pkg.used / pkg.total) * 100) : 0;
  return (
    <div className={`bk-pkg${compact ? " compact" : ""}`}>
      <div className="top"><span className="mono">Paketim</span><Tag k={stCls[st.k] ?? ""}>{st.label}</Tag></div>
      <h3 className="disp">{pkg.name}</h3>
      <div className="nums"><div><b>{rem}</b><small>kalan ders</small></div><div><b>{pkg.used}/{pkg.total}</b><small>kullanılan</small></div><div><b>{fmtDate(pkg.end_date)}</b><small>bitiş</small></div></div>
      <div className="bar"><i style={{ width: `${pct}%` }} /></div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Ders penceresi                                                       */
/* ------------------------------------------------------------------ */
export function SessionModal({ id, role, onClose, onChanged }: { id: number; role: string | null; onClose: () => void; onChanged?: () => void }) {
  const [d, setD] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<MsgT>(null);
  const [addM, setAddM] = useState("");
  const [reason, setReason] = useState("");
  const [confirm, setConfirm] = useState<null | { kind: "cancel" | "kick" | "del"; id: number }>(null);
  const load = useCallback(async () => { const r = await api("sessionDetail", { id }); if (r.ok) setD(r); else setMsg({ t: "err", s: r.error ?? "Ders yüklenemedi" }); }, [id]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  const run = async (action: string, body: Record<string, unknown>, okMsg: string, close = false) => {
    setBusy(true); setMsg(null);
    const r = await api(action, body);
    setBusy(false);
    if (!r.ok) { setMsg({ t: "err", s: r.error ?? "İşlem yapılamadı" }); return; }
    onChanged?.();
    if (close) { onClose(); return; }
    setMsg({ t: "ok", s: typeof okMsg === "string" ? okMsg : "Tamam" }); setConfirm(null); setReason(""); void load();
  };
  const s: BSess & { past: boolean; hoursLeft: number } | null = d?.session ?? null;
  const own = !!d?.participants;
  const st = d?.settings as BSettings | undefined;
  return (
    <div className="n6-modal" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="bk-md" onClick={(e) => e.stopPropagation()}>
        <button className="bk-x" aria-label="Kapat" onClick={onClose}><Icon n="x" s={18} /></button>
        {!s ? <div style={{ padding: 30 }}>{msg ? <Msg m={msg} /> : "Yükleniyor"}</div> : (<>
          <p className="mono bk-eye">{fDL(s.date)} · {s.time}–{endT(s.time, s.dur)}</p>
          <h2 className="disp">{s.lesson}</h2>
          <p className="bk-who"><span className="av" style={{ background: insColor(s.color, s.instructor_id) }}>{s.instructor?.[0]}</span>{s.instructor} · {s.booked}/{s.cap} kişi</p>
          <div className="bk-seats">{Array.from({ length: s.cap }, (_, k) => <i key={k} className={k < s.booked ? "f" : ""} />)}</div>

          {!role && (<>
            <p className="mut">{s.booked >= s.cap ? "Bu ders dolu." : `Bu derste ${s.cap - s.booked} yer var.`} {t("bk_guest")}</p>
            <div className="bk-fb"><button className="n6-btn ghost" onClick={onClose}>Kapat</button><Link className="n6-submit" style={{ padding: "0 22px" }} to="/giris" search={{ r: "/randevu" }}><Icon n="user" />Giriş yap / Üye ol</Link></div>
          </>)}

          {role === "member" && (() => {
            const mine = d.mine, P = d.pkg, rem = P ? P.total - P.used : 0;
            if (s.past) return <><p className="mut">{mine ? "Bu derse katıldın." : "Bu ders geçti."}</p><div className="bk-fb"><button className="n6-btn ghost" onClick={onClose}>Kapat</button></div></>;
            if (mine) {
              const late = s.hoursLeft < (st?.cancelHours ?? 12);
              return <>
                <div className={`n6-note${late ? "" : " ok"}`}>{late ? `Derse ${st?.cancelHours} saatten az kaldı; iptal edersen ders hakkın iade edilmez.` : "Bu derste yerin ayrıldı. İptal edersen ders hakkın paketine geri yüklenir."}</div>
                {confirm?.kind === "cancel" && <label className="bk-reason">İptal nedeni (isteğe bağlı)<input className="n6-in" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} /></label>}
                <Msg m={msg} />
                <div className="bk-fb"><button className="n6-btn ghost" onClick={onClose}>Kapat</button>
                  {confirm?.kind === "cancel"
                    ? <button className="n6-btn red" disabled={busy} onClick={() => run("cancelBooking", { id: mine.id, reason }, "Randevun iptal edildi.")}>İptali onayla</button>
                    : <button className="n6-btn red" onClick={() => setConfirm({ kind: "cancel", id: mine.id })}>Randevuyu iptal et</button>}
                </div>
              </>;
            }
            if (s.booked >= s.cap) {
              const W = d.wait as { mine: boolean; count: number } | undefined;
              if (!st?.waitlist || !W) return <><p className="mut">Bu ders dolu. Boş yeri olan başka bir saate bakabilirsin.</p><div className="bk-fb"><button className="n6-btn ghost" onClick={onClose}>Kapat</button></div></>;
              return <>
                <div className={`n6-note${W.mine ? " ok" : ""}`}>{W.mine ? `Bekleme listesindesin (${W.count} kişi). Yer açılınca sana e-posta ve bildirim gelir; ilk yer ayıran alır.` : `Bu ders dolu.${W.count ? ` Bekleme listesinde ${W.count} kişi var.` : ""} Listeye katılırsan yer açıldığında haber veririz.`}</div>
                <Msg m={msg} />
                <div className="bk-fb"><button className="n6-btn ghost" onClick={onClose}>Kapat</button>
                  {W.mine ? <button className="n6-btn ghost" disabled={busy} onClick={() => run("waitLeave", { id: s.id }, "Bekleme listesinden çıktın.")}>Listeden çık</button>
                    : <button className="n6-submit" style={{ padding: "0 22px" }} disabled={busy} onClick={() => run("waitJoin", { id: s.id }, "Bekleme listesine eklendin.")}><Icon n="bell" />Bekleme listesine katıl</button>}
                </div>
              </>;
            }
            const okP = P && rem > 0 && s.date <= P.end_date && s.date >= P.start_date;
            return <>
              <div className="n6-note">{P ? <>{P.name} paketin: kalan <b>{rem}</b> ders · bitiş {fmtDate(P.end_date)}{okP ? " · bu randevu 1 ders düşer." : ""}</> : t("bk_nopkg")}</div>
              {P && !okP && <p className="bk-err">{rem <= 0 ? "Ders hakkın kalmadı." : "Bu ders paketinin tarih aralığı dışında."}</p>}
              {st && t("bk_rules") && <p className="bk-rule"><Icon n="info" s={15} />{t("bk_rules").replace("{saat}", String(st.cancelHours))}</p>}
              <Msg m={msg} />
              <div className="bk-fb"><button className="n6-btn ghost" onClick={onClose}>Vazgeç</button><button className="n6-submit" style={{ padding: "0 22px" }} disabled={!okP || busy} onClick={() => run("bookSession", { id: s.id }, t("bk_ok"))}><Icon n="check" />{t("bk_btn")}</button></div>
            </>;
          })()}

          {role && role !== "member" && !own && <><p className="mut">Bu ders {s.instructor} programında.</p><div className="bk-fb"><button className="n6-btn ghost" onClick={onClose}>Kapat</button></div></>}

          {own && (<>
            <h3 className="bk-dh">Katılımcılar</h3>
            {d.participants.length ? d.participants.map((p: any) => (
              <div className="bk-att" key={p.id}>
                <div><b>{p.name}</b><small>{p.phone || p.email}{p.paid ? "" : " · paket dışı"}</small></div>
                <div className="n6-row" style={{ gap: 6 }}>
                  {s.past ? (<>
                    <button className={`n6-btn sm${p.status === "came" ? " green" : " ghost"}`} disabled={busy} onClick={() => run("attend", { id: p.id, status: "came" }, `${p.name}: geldi`)}>Geldi</button>
                    <button className={`n6-btn sm${p.status === "noshow" ? " red" : " ghost"}`} disabled={busy} onClick={() => run("attend", { id: p.id, status: "noshow" }, `${p.name}: gelmedi`)}>Gelmedi</button>
                  </>) : confirm?.kind === "kick" && confirm.id === p.id
                    ? <button className="n6-btn sm red" disabled={busy} onClick={() => run("cancelBooking", { id: p.id, reason: "Yetkili tarafından çıkarıldı" }, `${p.name} dersten çıkarıldı, hakkı iade edildi.`)}>Çıkarmayı onayla</button>
                    : <button className="n6-btn sm ghost" onClick={() => setConfirm({ kind: "kick", id: p.id })}>Çıkar</button>}
                </div>
              </div>
            )) : <p className="mut">Henüz kayıt yok.</p>}
            {role === "admin" && !s.past && s.booked < s.cap && d.members && (
              <div className="n6-row" style={{ marginTop: 12 }}>
                <select className="n6-in" style={{ flex: "1 1 220px", minHeight: 44 }} value={addM} onChange={(e) => setAddM(e.target.value)} aria-label="Üye seç">
                  <option value="">Üye seç</option>
                  {d.members.map((m: any) => <option key={m.id} value={m.id}>{m.name} · {m.rem == null ? "paket yok" : `${Math.max(0, m.rem)} ders`}</option>)}
                </select>
                <button className="n6-btn" disabled={!addM || busy} onClick={() => run("adminBook", { id: s.id, userId: Number(addM) }, "Üye derse eklendi, bildirim gönderildi.").then(() => setAddM(""))}>Üye ekle</button>
              </div>
            )}
            <Msg m={msg} />
            <div className="bk-fb">
              {!s.past && (confirm?.kind === "del"
                ? <button className="n6-btn red" disabled={busy} onClick={() => run("deleteSession", { id: s.id }, "Ders kaldırıldı", true)}>Kaldırmayı onayla{s.booked ? ` (${s.booked} kişiye bildirilir)` : ""}</button>
                : <button className="n6-btn red ghost" onClick={() => setConfirm({ kind: "del", id: s.id })}>Dersi kaldır</button>)}
              <button className="n6-btn ghost" onClick={onClose}>Kapat</button>
            </div>
          </>)}
        </>)}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Gün şeridi + ders kartları (üye ve ziyaretçi)                        */
/* ------------------------------------------------------------------ */
export function DayAgenda({ role, initialLesson, initialDay, initialTime, onPkg }: { role: string | null; initialLesson?: string; initialDay?: string; initialTime?: string; onPkg?: (p: any) => void }) {
  const [data, setData] = useState<any>(null);
  const [day, setDay] = useState<string>("");
  const [ins, setIns] = useState<number>(0);
  const [lesson, setLesson] = useState<string>(initialLesson ?? "");
  const [open, setOpen] = useState<number | null>(null);
  const load = useCallback(async () => {
    const today = todayIso();
    const r = await api("calendar", { from: today, to: isoAdd(today, 30) });
    if (r.ok) { setData(r); onPkg?.(r.pkg); }
  }, [onPkg]);
  useEffect(() => { void load(); }, [load]);
  const days = useMemo(() => (data ? Array.from({ length: data.settings.openDays }, (_, k) => isoAdd(data.today, k)) : []), [data]);
  const list: BSess[] = useMemo(() => (data?.sessions ?? []).filter((s: BSess) => !isPastS(s) && (!ins || s.instructor_id === ins) && (!lesson || s.lesson === lesson)), [data, ins, lesson]);
  useEffect(() => {
    if (!data || day) return;
    let pick = "";
    if (initialDay) pick = days.find((d) => DAYL[new Date(`${d}T12:00:00Z`).getUTCDay()] === initialDay && list.some((s) => s.date === d)) ?? days.find((d) => DAYL[new Date(`${d}T12:00:00Z`).getUTCDay()] === initialDay) ?? "";
    setDay(pick || days.find((d) => list.some((s) => s.date === d)) || days[0] || "");
  }, [data, days, list, day, initialDay]);
  if (!data) return <div className="n6-panelbox">Takvim yükleniyor</div>;
  const lessons = Array.from(new Set((data.sessions as BSess[]).map((s) => s.lesson)));
  const X = list.filter((s) => s.date === day).sort((a, b) => a.time.localeCompare(b.time));
  return (
    <div className="bk-agenda">
      <div className="bk-filters">
        {data.instructors.length > 1 && (
          <div className="bk-chips" aria-label="Eğitmen">
            <button aria-pressed={!ins} onClick={() => setIns(0)}>Tüm hocalar</button>
            {data.instructors.map((i: any) => <button key={i.id} aria-pressed={ins === i.id} onClick={() => setIns(ins === i.id ? 0 : i.id)}><i style={{ background: insColor(i.color, i.id) }} />{i.name}</button>)}
          </div>
        )}
        {(lessons.length > 1 || lesson) && (
          <div className="bk-chips" aria-label="Ders">
            <button aria-pressed={!lesson} onClick={() => setLesson("")}>Tüm dersler</button>
            {lessons.map((l) => <button key={l} aria-pressed={lesson === l} onClick={() => setLesson(lesson === l ? "" : l)}><Icon n={lessonIcon(l)} s={14} />{l}</button>)}
          </div>
        )}
      </div>
      <div className="bk-days" role="tablist">
        {days.map((d) => {
          const L = list.filter((s) => s.date === d);
          return (
            <button key={d} role="tab" aria-selected={d === day} className={d === data.today ? "today" : ""} onClick={() => setDay(d)}>
              <span>{d === data.today ? "Bugün" : DAY_SHORT[wd(d)]}</span><b>{Number(d.slice(8, 10))}</b>
              <i>{L.slice(0, 6).map((s) => <u key={s.id} className={s.booked >= s.cap ? "f" : data.mine[s.id] ? "m" : ""} />)}</i>
            </button>
          );
        })}
      </div>
      <div className="bk-cards" key={day + ins + lesson}>
        {X.length ? X.map((s, i) => {
          const mine = !!data.mine[s.id], full = s.booked >= s.cap;
          const k = mine ? "mine" : full ? "full" : "open";
          const hl = initialTime && s.time === initialTime && (!initialLesson || s.lesson === initialLesson);
          return (
            <button key={s.id} className={`bk-card ${k}${hl ? " hl" : ""}`} style={{ animationDelay: `${i * 40}ms` }} onClick={() => setOpen(s.id)}>
              <div className="t">{s.time}<Tag k={full ? "r" : mine ? "m" : "g"}>{mine ? "Randevun" : full ? "Dolu" : `${s.cap - s.booked} yer`}</Tag></div>
              <div className="l"><span className="ic"><Icon n={lessonIcon(s.lesson)} s={17} /></span><div><b>{s.lesson}</b><small>{s.time}–{endT(s.time, s.dur)} · {s.dur} dk</small></div></div>
              <div className="who"><span className="av" style={{ background: insColor(s.color, s.instructor_id) }}>{s.instructor?.[0]}</span>{s.instructor}</div>
              <Dots n={s.booked} cap={s.cap} />
              {k === "open" && <span className="go">{role ? t("bk_btn") : "Giriş yap ve ayır"}<Icon n="arrow" s={15} /></span>}
            </button>
          );
        }) : <div className="n6-wk-empty light">{t("bk_empty")}</div>}
      </div>
      {open && <SessionModal id={open} role={role} onClose={() => setOpen(null)} onChanged={load} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Ders ekleme (eğitmen / yönetici)                                     */
/* ------------------------------------------------------------------ */
export function AddSessionModal({ role, lessons, instructors, date, time, scope, settings, onClose, onDone }: { role: string; lessons: any[]; instructors: any[]; date: string; time: string; scope?: number; settings: BSettings; onClose: () => void; onDone: () => void }) {
  const [f, setF] = useState({ lesson_id: String(lessons[0]?.id ?? ""), instructor_id: String(scope || instructors.find((i) => i.role === "instructor")?.id || instructors[0]?.id || ""), date, time, weeks: "1", cap: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<MsgT>(null);
  const T: string[] = [];
  for (let h = settings.calStart; h < settings.calEnd; h++) { T.push(`${String(h).padStart(2, "0")}:00`); T.push(`${String(h).padStart(2, "0")}:30`); }
  const L = lessons.find((l) => String(l.id) === f.lesson_id);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    const r = await api("addSessions", f);
    setBusy(false);
    if (!r.ok) { setMsg({ t: "err", s: r.error ?? "Eklenemedi" }); return; }
    onDone();
    setMsg({ t: "ok", s: `${r.added} ders eklendi${r.skipped ? `, ${r.skipped} tarih atlandı (geçmiş ya da aynı saatte ders var)` : ""}.` });
  };
  return (
    <div className="n6-modal" role="dialog" aria-modal="true" onClick={onClose}>
      <form className="bk-md n6-form" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <button type="button" className="bk-x" aria-label="Kapat" onClick={onClose}><Icon n="x" s={18} /></button>
        <p className="mono bk-eye">Yeni ders</p>
        <h2 className="disp">Takvime ders ekle</h2>
        {role === "admin" && <label>Eğitmen<select className="n6-in" value={f.instructor_id} onChange={(e) => setF({ ...f, instructor_id: e.target.value })}>{instructors.filter((i) => i.active).map((i) => <option key={i.id} value={i.id}>{i.name}{i.role === "admin" ? " (yönetici)" : ""}</option>)}</select></label>}
        <label>Ders<select className="n6-in" value={f.lesson_id} onChange={(e) => setF({ ...f, lesson_id: e.target.value })}>{lessons.map((l) => <option key={l.id} value={l.id}>{l.name} · {l.cap > 1 ? `${l.cap} kişi` : "birebir"} · {l.dur} dk</option>)}</select></label>
        <div className="n6-two">
          <label>Tarih<input className="n6-in" type="date" required value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></label>
          <label>Saat<select className="n6-in" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })}>{T.map((x) => <option key={x}>{x}</option>)}</select></label>
        </div>
        <div className="n6-two">
          <label>Her hafta tekrarla<select className="n6-in" value={f.weeks} onChange={(e) => setF({ ...f, weeks: e.target.value })}>{[1, 2, 4, 6, 8, 12].map((n) => <option key={n} value={n}>{n === 1 ? "Sadece bu tarih" : `${n} hafta boyunca`}</option>)}</select></label>
          <label>Kapasite<input className="n6-in" type="number" min={1} max={50} placeholder={L ? `${L.cap} (ders türü)` : ""} value={f.cap} onChange={(e) => setF({ ...f, cap: e.target.value })} /></label>
        </div>
        <Msg m={msg} />
        <div className="bk-fb"><button type="button" className="n6-btn ghost" onClick={onClose}>Kapat</button><button className="n6-submit" style={{ padding: "0 22px" }} disabled={busy}><Icon n="plus" />Dersi ekle</button></div>
      </form>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Haftalık takvim (eğitmen / yönetici)                                 */
/* ------------------------------------------------------------------ */
const H = 56;
export function WeekGrid({ role, meId, lessons, instructors }: { role: string; meId: number; lessons: any[]; instructors: any[] }) {
  const [mon, setMon] = useState(mondayOf(todayIso()));
  const [scope, setScope] = useState<number>(role === "admin" ? 0 : meId);
  const [data, setData] = useState<any>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [add, setAdd] = useState<null | { date: string; time: string }>(null);
  const [view, setView] = useState<"hafta" | "gun">(typeof window !== "undefined" && window.innerWidth < 760 ? "gun" : "hafta");
  const [day, setDay] = useState(todayIso());
  const load = useCallback(async () => {
    const r = await api("calendar", { from: mon, to: isoAdd(mon, 6), instructor: scope || undefined });
    if (r.ok) setData(r);
  }, [mon, scope]);
  useEffect(() => { void load(); }, [load]);
  const days = Array.from({ length: 7 }, (_, k) => isoAdd(mon, k));
  const st: BSettings | undefined = data?.settings;
  const h0 = st?.calStart ?? 7, h1 = st?.calEnd ?? 22;
  const today = todayIso();
  const list: BSess[] = data?.sessions ?? [];
  const shown = view === "gun" ? [days.includes(day) ? day : days[0]] : days;
  const canAdd = (d: string, h: number) => Date.parse(`${d}T${String(h).padStart(2, "0")}:59:00+03:00`) > Date.now();
  return (
    <div className="bk-week">
      <div className="bk-wbar">
        <div className="n6-cal-nav">
          <button aria-label="Önceki hafta" onClick={() => setMon(isoAdd(mon, -7))}><Icon n="arrowl" s={18} /></button>
          <span>{shortDate(days[0])} – {shortDate(days[6])}</span>
          <button aria-label="Sonraki hafta" onClick={() => setMon(isoAdd(mon, 7))}><Icon n="arrow" s={18} /></button>
          {mon !== mondayOf(today) && <button className="tw" onClick={() => { setMon(mondayOf(today)); setDay(today); }}>Bu hafta</button>}
        </div>
        <div className="n6-row" style={{ gap: 8 }}>
          <div className="n6-seg3"><button aria-pressed={view === "hafta"} onClick={() => setView("hafta")}>Hafta</button><button aria-pressed={view === "gun"} onClick={() => setView("gun")}>Gün</button></div>
          <button className="n6-btn" onClick={() => setAdd({ date: today < days[0] ? days[0] : today, time: "10:00" })}><Icon n="plus" s={16} />Ders ekle</button>
        </div>
      </div>
      {role === "admin" && instructors.length > 1 && (
        <div className="bk-chips" style={{ marginBottom: 12 }}>
          <button aria-pressed={!scope} onClick={() => setScope(0)}>Tüm eğitmenler</button>
          {instructors.filter((i) => i.active).map((i) => <button key={i.id} aria-pressed={scope === i.id} onClick={() => setScope(scope === i.id ? 0 : i.id)}><i style={{ background: insColor(i.color, i.id) }} />{i.name}</button>)}
        </div>
      )}
      {view === "gun" && (
        <div className="bk-days small">{days.map((d) => <button key={d} aria-selected={d === (days.includes(day) ? day : days[0])} className={d === today ? "today" : ""} onClick={() => setDay(d)}><span>{DAY_SHORT[wd(d)]}</span><b>{Number(d.slice(8, 10))}</b><i>{list.filter((s) => s.date === d).slice(0, 6).map((s) => <u key={s.id} />)}</i></button>)}</div>
      )}
      <div className="bk-grid" style={{ ["--n" as any]: shown.length }}>
        <div className="bk-gh"><div />{shown.map((d) => <div key={d} className={d === today ? "is-t" : ""}><span>{DAY_SHORT[wd(d)]}</span><b>{Number(d.slice(8, 10))}</b></div>)}</div>
        <div className="bk-gb" style={{ height: (h1 - h0) * H }}>
          <div className="bk-gut">{Array.from({ length: h1 - h0 }, (_, k) => <span key={k} style={{ top: k * H }}>{String(h0 + k).padStart(2, "0")}:00</span>)}</div>
          {shown.map((d) => {
            const L = list.filter((s) => s.date === d);
            const g: Record<string, BSess[]> = {};
            L.forEach((s) => { (g[s.time] = g[s.time] || []).push(s); });
            let nowY = -1;
            if (d === today) { const n = new Date(Date.now() + 3 * 3600 * 1000); nowY = (n.getUTCHours() + n.getUTCMinutes() / 60 - h0) * H; }
            return (
              <div key={d} className={`bk-col${d === today ? " is-t" : ""}`}>
                {Array.from({ length: h1 - h0 }, (_, k) => canAdd(d, h0 + k)
                  ? <button key={k} className="bk-slot" style={{ top: k * H, height: H }} aria-label={`${fmtDate(d)} ${h0 + k}:00 ders ekle`} onClick={() => setAdd({ date: d, time: `${String(h0 + k).padStart(2, "0")}:00` })}><Icon n="plus" s={14} /></button>
                  : null)}
                {Object.entries(g).flatMap(([tm, arr]) => {
                  const [hh, mm] = tm.split(":").map(Number);
                  if (hh < h0 || hh >= h1) return [];
                  return arr.map((s, k) => {
                    const full = s.booked >= s.cap, past = isPastS(s);
                    return (
                      <button key={s.id} className={`bk-ev${full ? " full" : ""}${past ? " past" : ""}`} style={{ top: (hh - h0) * H + (mm / 60) * H + 2, height: Math.max(26, ((s.dur || 50) / 60) * H - 4), left: `calc(${(k / arr.length) * 100}% + 3px)`, width: `calc(${100 / arr.length}% - 6px)`, ["--ic" as any]: insColor(s.color, s.instructor_id) }} onClick={() => setOpen(s.id)}>
                        <b>{s.time} {s.lesson}</b><span>{s.instructor} · <em>{past ? `${s.booked}/${s.cap}` : full ? "Dolu" : `${s.cap - s.booked} yer`}</em></span>
                      </button>
                    );
                  });
                })}
                {nowY > 0 && nowY < (h1 - h0) * H && <div className="bk-now" style={{ top: nowY }} />}
              </div>
            );
          })}
        </div>
      </div>
      {open && <SessionModal id={open} role={role} onClose={() => setOpen(null)} onChanged={load} />}
      {add && st && <AddSessionModal role={role} lessons={lessons} instructors={instructors} date={add.date} time={add.time} scope={scope || (role === "admin" ? 0 : meId)} settings={st} onClose={() => setAdd(null)} onDone={load} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Üye: randevularım                                                    */
/* ------------------------------------------------------------------ */
export function MemberBookings() {
  const [d, setD] = useState<any>(null);
  const [open, setOpen] = useState<number | null>(null);
  const load = useCallback(async () => { const r = await api("myBookings"); if (r.ok) setD(r); }, []);
  useEffect(() => { void load(); }, [load]);
  if (!d) return <div className="n6-panelbox">Yükleniyor</div>;
  const up = (d.bookings as any[]).filter((b) => b.status === "ok" && !b.past).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const pa = (d.bookings as any[]).filter((b) => b.past || b.status === "cx").slice(0, 30);
  const row = (b: any) => {
    const tag = b.status === "cx" ? <Tag k="r">İptal</Tag> : b.status === "came" ? <Tag k="g">Katıldın</Tag> : b.status === "noshow" ? <Tag k="r">Gelmedin</Tag> : b.past ? <Tag k="">Geçti</Tag> : <Tag k="m">Onaylı</Tag>;
    return (
      <div className="bk-row" key={b.id}>
        <div className="t">{b.time}</div>
        <div className="m"><b>{b.lesson}</b><small>{fDL(b.date)} · <span style={{ color: insColor(b.color) }}>●</span> {b.instructor}</small></div>
        <div className="n6-row" style={{ gap: 8 }}>{tag}{b.fixed_id && !b.past && b.status === "ok" ? <Tag k="">Sabit</Tag> : null}
          {b.status === "ok" && !b.past && <button className="n6-btn sm ghost" title="Telefonunun takvimine ekle" onClick={() => downloadIcs(b)}><Icon n="calendar" s={14} />Takvime ekle</button>}
          {b.status === "ok" && !b.past && <button className="n6-btn sm ghost" onClick={() => setOpen(b.session_id)}>Yönet</button>}
          {d.settings.rating && b.past && (b.status === "ok" || b.status === "came") && <RateBox b={b} onDone={load} />}
        </div>
      </div>
    );
  };
  return (
    <div className="bk-mine">
      <PkgCard pkg={d.pkg} />
      {t("bk_rules") && <p className="bk-rule"><Icon n="info" s={15} />{t("bk_rules").replace("{saat}", String(d.settings.cancelHours))}</p>}
      <div className="bk-two">
        <section className="n6-box"><h3>Yaklaşan randevular</h3>{up.length ? up.map(row) : <><p className="mut">Yaklaşan randevun yok.</p><Link className="n6-btn" to="/randevu"><Icon n="calendar" s={16} />Takvimden seç</Link></>}</section>
        <section className="n6-box"><h3>Geçmiş</h3>{pa.length ? pa.map(row) : <p className="mut">Henüz geçmiş ders yok.</p>}</section>
      </div>
      {d.history?.length > 1 && (
        <section className="n6-box"><h3>Paket geçmişi</h3>{d.history.map((p: any) => <div className="bk-row" key={p.id}><div className="m"><b>{p.name}</b><small>{fmtDate(p.start_date)} – {fmtDate(p.end_date)} · {p.used}/{p.total} ders kullanıldı</small></div>{p.current ? <Tag k="g">Güncel</Tag> : null}</div>)}</section>
      )}
      <FixedSlots lessons={d.lessons ?? []} instructors={d.instructors ?? []} onChanged={load} />
      {open && <SessionModal id={open} role="member" onClose={() => setOpen(null)} onChanged={load} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Eğitmen: derslerim                                                   */
/* ------------------------------------------------------------------ */
export function InsLessons({ role }: { role: string }) {
  const [d, setD] = useState<any>(null);
  const [open, setOpen] = useState<number | null>(null);
  const load = useCallback(async () => { const r = await api("insLessons"); if (r.ok) setD(r); }, []);
  useEffect(() => { void load(); }, [load]);
  if (!d) return <div className="n6-panelbox">Yükleniyor</div>;
  const S = d.sessions as any[];
  const mon = mondayOf(d.today), sun = isoAdd(mon, 6);
  const up = S.filter((s) => !s.past).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const need = S.filter((s) => s.past && s.people.some((p: any) => p.status === "ok")).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
  const wk = S.filter((s) => s.date >= mon && s.date <= sun);
  const g: Record<string, any[]> = {};
  up.forEach((s) => { (g[s.date] = g[s.date] || []).push(s); });
  const row = (s: any) => (
    <div className="bk-row" key={s.id}>
      <div className="t">{s.time}</div>
      <div className="m"><b>{s.lesson} <Tag k={s.booked >= s.cap ? "r" : "g"}>{s.booked}/{s.cap}</Tag></b><small>{s.people.map((p: any) => p.name).join(", ") || "Henüz kayıt yok"}</small></div>
      <button className="n6-btn sm ghost" onClick={() => setOpen(s.id)}>Aç</button>
    </div>
  );
  return (
    <div className="bk-mine">
      <div className="n6-cal-stats" style={{ gridTemplateColumns: "repeat(3,1fr)" }}>
        <div><small>Bu hafta ders</small><b>{wk.length}</b></div>
        <div><small>Bu hafta katılım</small><b>{wk.reduce((n, s) => n + s.booked, 0)}</b></div>
        <div className={need.length ? "p" : ""}><small>Yoklama bekleyen</small><b>{need.length}</b></div>
      </div>
      {need.length > 0 && <section className="n6-box"><h3>Yoklama bekleyen dersler</h3>{need.map(row)}</section>}
      <section className="n6-box"><h3>Önümüzdeki 2 hafta</h3>{Object.keys(g).length ? Object.keys(g).map((day) => <div key={day}><h4 className="bk-dh">{fDL(day)}</h4>{g[day].map(row)}</div>) : <p className="mut">Planlı dersin yok. Takvim sekmesinden ders ekleyebilirsin.</p>}</section>
      {open && <SessionModal id={open} role={role} onClose={() => setOpen(null)} onChanged={load} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Profil                                                               */
/* ------------------------------------------------------------------ */
export function ProfileForm({ user, onSaved }: { user: any; onSaved?: () => void }) {
  const [f, setF] = useState({ name: user.name ?? "", phone: user.phone ?? "" });
  const [msg, setMsg] = useState<MsgT>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form className="n6-box n6-form" style={{ maxWidth: 560 }} onSubmit={async (e) => {
      e.preventDefault(); setBusy(true);
      const r = await api("updateProfile", f); setBusy(false);
      setMsg(r.ok ? { t: "ok", s: "Bilgilerin kaydedildi." } : { t: "err", s: r.error ?? "Kaydedilemedi" });
      if (r.ok) onSaved?.();
    }}>
      <h3>Profil</h3>
      <div className="n6-two">
        <label>Ad soyad<input className="n6-in" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label>Telefon<input className="n6-in" type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
      </div>
      <label>E-posta<input className="n6-in" value={user.email} disabled /></label>
      <Msg m={msg} />
      <div><button className="n6-btn" disabled={busy}>Kaydet</button></div>
    </form>
  );
}

export const goLogin = () => { window.location.href = path("/giris?r=/randevu"); };
