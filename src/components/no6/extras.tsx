/**
 * Glint Pilates'ten gelen özelliklerin arayüzü: bildirim kutusu, takvime ekle (.ics), ders değerlendirme,
 * haftalık sabit rezervasyon, gelişim tablosu, eğitmen izin / yerine hoca talepleri, eğitmen performansı,
 * şifre değiştirme, şifremi unuttum ve Google ile giriş.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, Icon, Msg, t } from "./ui";
import { fmtDate, todayIso } from "./studio";
import { endT, fDL, Tag } from "./booking";

type MsgT = { t: "ok" | "err"; s: string } | null;
const DAYS = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
const ts = (s: string) => new Date(/Z|T/.test(s) ? s : s.replace(" ", "T") + "Z").toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "short" });

/* ------------------------------------------------------------------ */
/* Takvime ekle (.ics)                                                  */
/* ------------------------------------------------------------------ */
export function downloadIcs(b: { id: number | string; date: string; time: string; dur?: number; lesson: string; instructor?: string }, place = "Studio No:6 Pilates, İncek, Çankaya / Ankara") {
  const z = (iso: string, hm: string) => { const d = new Date(`${iso}T${hm}:00+03:00`); return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""); };
  const esc = (s: string) => s.replace(/[\\,;]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Studio No6 Pilates//Randevu//TR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VEVENT", `UID:n6-${b.id}@studiono6pilates.com`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")}`,
    `DTSTART:${z(b.date, b.time)}`, `DTEND:${z(b.date, endT(b.time, b.dur ?? 50))}`,
    `SUMMARY:${esc(`${b.lesson} · Studio No:6`)}`, `DESCRIPTION:${esc(`Eğitmen: ${b.instructor ?? ""}`)}`, `LOCATION:${esc(place)}`,
    "BEGIN:VALARM", "TRIGGER:-PT2H", "ACTION:DISPLAY", "DESCRIPTION:Pilates dersin yaklaşıyor", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  a.download = `studio-no6-${b.date}-${b.time.replace(":", "")}.ics`;
  document.body.appendChild(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/* ------------------------------------------------------------------ */
/* Ders değerlendirme                                                   */
/* ------------------------------------------------------------------ */
export function RateBox({ b, onDone }: { b: any; onDone: () => void }) {
  const [r, setR] = useState<number>(b.rating ?? 0);
  const [txt, setTxt] = useState<string>(b.rating_text ?? "");
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState<MsgT>(null);
  if (b.rating && !open) return <button className="n6-btn sm ghost" title="Değerlendirmeni düzenle" onClick={() => setOpen(true)}><span style={{ color: "#c9953c" }}>{"★".repeat(b.rating)}</span></button>;
  if (!open) return <button className="n6-btn sm ghost" onClick={() => setOpen(true)}><Icon n="star" s={14} />Değerlendir</button>;
  return (
    <div className="ex-rate">
      <div className="ex-stars" role="radiogroup" aria-label="Puan">{[1, 2, 3, 4, 5].map((k) => <button key={k} type="button" role="radio" aria-checked={r === k} className={k <= r ? "on" : ""} onClick={() => setR(k)} aria-label={`${k} yıldız`}>★</button>)}</div>
      <input className="n6-in" placeholder="Yorumun (isteğe bağlı)" maxLength={600} value={txt} onChange={(e) => setTxt(e.target.value)} />
      <Msg m={msg} />
      <div className="n6-row" style={{ gap: 6 }}>
        <button className="n6-btn sm ghost" onClick={() => setOpen(false)}>Vazgeç</button>
        <button className="n6-btn sm" disabled={!r} onClick={async () => { const x = await api("rateBooking", { id: b.id, rating: r, text: txt }); if (x.ok) { setOpen(false); onDone(); } else setMsg({ t: "err", s: x.error ?? "Kaydedilemedi" }); }}>Gönder</button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Haftalık sabit rezervasyon                                           */
/* ------------------------------------------------------------------ */
export function FixedSlots({ userId, lessons, instructors, onChanged }: { userId?: number; lessons: any[]; instructors: { id: number; name: string }[]; onChanged?: () => void }) {
  const [d, setD] = useState<any>(null);
  const [f, setF] = useState({ weekday: "1", time: "09:00", lesson_id: "", instructor_id: "" });
  const [msg, setMsg] = useState<MsgT>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => { const r = await api("fixedList", { userId }); if (r.ok) setD(r); }, [userId]);
  useEffect(() => { void load(); }, [load]);
  if (!d) return null;
  if (!d.enabled) return null;
  const add = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    const r = await api<{ added: number }>("fixedAdd", { ...f, userId });
    setBusy(false);
    if (!r.ok) { setMsg({ t: "err", s: r.error ?? "Eklenemedi" }); return; }
    setMsg({ t: "ok", s: r.added ? `Sabit rezervasyon eklendi; ${r.added} derste yerin ayrıldı.` : "Sabit rezervasyon eklendi. Takvime uygun ders eklendiğinde yerin otomatik ayrılır." });
    void load(); onChanged?.();
  };
  return (
    <section className="n6-box">
      <h3>Haftalık sabit rezervasyon</h3>
      <p className="mut" style={{ marginTop: 0 }}>{t("fx_intro")}</p>
      {(d.slots as any[]).map((s) => (
        <div className="bk-row" key={s.id}>
          <div className="t">{s.time}</div>
          <div className="m"><b>Her {DAYS[s.weekday]} · {s.lesson}</b><small>{s.instructor ? s.instructor : "Herhangi bir eğitmen"}{s.last_error ? ` · ${s.last_error}` : ""}</small></div>
          <button className="n6-btn sm ghost" onClick={async () => { await api("fixedDel", { id: s.id }); void load(); }}><Icon n="trash" s={14} />Kaldır</button>
        </div>
      ))}
      <form className="ex-fx" onSubmit={add}>
        <select className="n6-in" value={f.weekday} onChange={(e) => setF({ ...f, weekday: e.target.value })} aria-label="Gün">{DAY_ORDER.map((k) => <option key={k} value={k}>{DAYS[k]}</option>)}</select>
        <input className="n6-in" type="time" step={900} value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} aria-label="Saat" required />
        <select className="n6-in" value={f.lesson_id} onChange={(e) => setF({ ...f, lesson_id: e.target.value })} aria-label="Ders" required><option value="">Ders seç</option>{lessons.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
        <select className="n6-in" value={f.instructor_id} onChange={(e) => setF({ ...f, instructor_id: e.target.value })} aria-label="Eğitmen"><option value="">Herhangi bir eğitmen</option>{instructors.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select>
        <button className="n6-btn" disabled={busy}><Icon n="plus" s={16} />Ekle</button>
      </form>
      <Msg m={msg} />
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Bildirim kutusu                                                      */
/* ------------------------------------------------------------------ */
export function NotifBox({ onCount }: { onCount?: (n: number) => void }) {
  const [list, setList] = useState<any[] | null>(null);
  const load = useCallback(async () => { const r = await api<{ notifications: any[] }>("notifList"); if (r.ok) { setList(r.notifications); onCount?.(r.notifications.filter((n) => !n.read).length); } }, [onCount]);
  useEffect(() => { void load(); }, [load]);
  if (!list) return <div className="n6-panelbox">Yükleniyor</div>;
  const unread = list.filter((n) => !n.read).length;
  const act = async (action: string, body: Record<string, unknown>) => { await api(action, body); void load(); };
  return (
    <div>
      <div className="n6-row" style={{ gap: 8, marginBottom: 12 }}>
        <button className="n6-btn sm ghost" disabled={!unread} onClick={() => act("notifRead", {})}><Icon n="check" s={14} />Tümünü okundu say</button>
        <button className="n6-btn sm ghost" disabled={!list.some((n) => n.read)} onClick={() => act("notifDel", { read: true })}><Icon n="trash" s={14} />Okunanları sil</button>
      </div>
      {list.length ? list.map((n) => (
        <div key={n.id} className={`n6-notif ex-notif${n.read ? "" : " unread"}`} onClick={() => !n.read && act("notifRead", { id: n.id })}>
          <div><b>{n.title}</b><div style={{ lineHeight: 1.55 }}>{n.body}</div><small>{ts(n.created_at)}</small></div>
          <button className="ex-del" aria-label="Sil" onClick={(e) => { e.stopPropagation(); void act("notifDel", { id: n.id }); }}><Icon n="x" s={14} /></button>
        </div>
      )) : <p style={{ color: "var(--muted)" }}>Bildiriminiz yok.</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Gelişim tablosu                                                      */
/* ------------------------------------------------------------------ */
function Spark({ pts, unit }: { pts: { date: string; v: number }[]; unit: string }) {
  if (pts.length < 2) return <div className="ex-spark empty">{pts.length ? `${pts[0].v} ${unit}` : "—"}</div>;
  const W = 220, H = 64, P = 6;
  const vs = pts.map((p) => p.v), lo = Math.min(...vs), hi = Math.max(...vs), span = hi - lo || 1;
  const x = (i: number) => P + (i * (W - 2 * P)) / (pts.length - 1), y = (v: number) => H - P - ((v - lo) * (H - 2 * P)) / span;
  const dpath = pts.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(" ");
  return (
    <svg className="ex-spark" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`İlk ${vs[0]} ${unit}, son ${vs[vs.length - 1]} ${unit}`}>
      <path d={dpath} fill="none" stroke="var(--terra)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      {pts.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.v)} r={i === pts.length - 1 ? 3.6 : 2.4} fill={i === pts.length - 1 ? "var(--terra)" : "#fff"} stroke="var(--terra)" strokeWidth="1.6"><title>{`${fmtDate(p.date)}: ${p.v} ${unit}`}</title></circle>)}
    </svg>
  );
}

export function Progress({ userId, staff = false, admin = false }: { userId?: number; staff?: boolean; admin?: boolean }) {
  const [d, setD] = useState<any>(null);
  const [err, setErr] = useState("");
  const [form, setForm] = useState<null | { id?: number; date: string; data: Record<string, string>; note: string }>(null);
  const [msg, setMsg] = useState<MsgT>(null);
  const [ok, setOk] = useState(false);
  const [confirmOff, setConfirmOff] = useState(false);
  const load = useCallback(async () => { const r = await api("progData", { userId }); if (r.ok) { setD(r); setErr(""); } else setErr(r.error ?? "Yüklenemedi"); }, [userId]);
  useEffect(() => { void load(); }, [load]);
  if (err) return <p className="mut">{err}</p>;
  if (!d) return <div className="n6-panelbox">Yükleniyor</div>;
  const F = d.fields as { k: string; label: string; unit: string }[];
  const rows = d.rows as any[];
  const consent = !!d.member.olcum_riza_at;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await api("progSave", { userId, ...form });
    if (r.ok) { setForm(null); setMsg({ t: "ok", s: "Ölçüm kaydedildi." }); void load(); } else setMsg({ t: "err", s: r.error ?? "Kaydedilemedi" });
  };

  if (!consent) {
    return (
      <div className="n6-box">
        <h3>Ölçüm verileri için açık rıza</h3>
        {staff ? (<>
          <p className="mut" style={{ marginTop: 0 }}>{d.member.name} ölçüm verilerinin (kilo, vücut ölçüleri, yağ oranı gibi) kaydedilmesi için açık rıza vermedi. Bu veriler KVKK'da sağlık verisi sayılabildiği için rıza olmadan ölçüm girilemez.</p>
          {admin && <button className="n6-btn" onClick={async () => { const r = await api("progConsentAdmin", { userId, on: true }); if (r.ok) void load(); }}>Rıza stüdyoda yazılı olarak alındı</button>}
        </>) : (<>
          <p className="mut" style={{ marginTop: 0 }}>{t("pg_consent_intro")}</p>
          <label className="n6-chk"><input type="checkbox" checked={ok} onChange={(e) => setOk(e.target.checked)} /><span>{t("pg_consent")}</span></label>
          <div style={{ marginTop: 10 }}><button className="n6-btn" disabled={!ok} onClick={async () => { const r = await api("progConsent", { on: true }); if (r.ok) void load(); }}>Rıza veriyorum</button></div>
        </>)}
      </div>
    );
  }

  const used = F.filter((f) => rows.some((r) => r.data?.[f.k] != null));
  const series = (k: string) => rows.filter((r) => r.data?.[k] != null).map((r) => ({ date: r.date, v: Number(r.data[k]) }));
  const empty = () => ({ date: todayIso(), data: Object.fromEntries(F.map((f) => [f.k, ""])), note: "" });
  return (
    <div className="ex-prog">
      {!staff && d.intro && <p className="hint">{d.intro}</p>}
      <div className="ex-cards">
        {F.map((f) => {
          const s = series(f.k);
          if (!s.length) return null;
          const first = s[0].v, last = s[s.length - 1].v, diff = Math.round((last - first) * 10) / 10;
          return (
            <div className="n6-box ex-card" key={f.k}>
              <div className="ex-ch"><b>{f.label}</b><span>{last} {f.unit}</span></div>
              <Spark pts={s} unit={f.unit} />
              <small className="mut">{s.length > 1 ? `${fmtDate(s[0].date)}'den bu yana ${diff > 0 ? "+" : ""}${diff} ${f.unit}` : fmtDate(s[0].date)}</small>
            </div>
          );
        })}
      </div>
      {!rows.length && <p className="mut">Henüz ölçüm yok.{d.canEdit ? " İlk ölçümü ekleyebilirsin." : " Eğitmenin ölçümlerini girdiğinde burada görünecek."}</p>}
      {d.canEdit && !form && <button className="n6-btn" onClick={() => setForm(empty())}><Icon n="plus" s={16} />Ölçüm ekle</button>}
      {form && (
        <form className="n6-box n6-form" onSubmit={save}>
          <h3>{form.id ? "Ölçümü düzenle" : "Yeni ölçüm"}</h3>
          <label style={{ maxWidth: 220 }}>Tarih<input className="n6-in" type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></label>
          <div className="ex-grid">{F.map((f) => <label key={f.k}>{f.label}{f.unit ? ` (${f.unit})` : ""}<input className="n6-in" inputMode="decimal" value={form.data[f.k] ?? ""} onChange={(e) => setForm({ ...form, data: { ...form.data, [f.k]: e.target.value } })} /></label>)}</div>
          <label>Not (isteğe bağlı)<input className="n6-in" maxLength={500} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></label>
          <div className="n6-row"><button type="button" className="n6-btn ghost" onClick={() => setForm(null)}>Vazgeç</button><button className="n6-btn">Kaydet</button></div>
        </form>
      )}
      <Msg m={msg} />
      {rows.length > 0 && (
        <div className="n6-box n6-scroll">
          <table className="n6-tbl">
            <thead><tr><th>Tarih</th>{used.map((f) => <th key={f.k}>{f.label}{f.unit ? <small className="mut"> {f.unit}</small> : null}</th>)}<th>Not</th>{d.canEdit && <th />}</tr></thead>
            <tbody>{[...rows].reverse().map((r) => (
              <tr key={r.id}><td>{fmtDate(r.date)}</td>{used.map((f) => <td key={f.k}>{r.data?.[f.k] != null ? String(r.data[f.k]).replace(".", ",") : "—"}</td>)}<td>{r.note}{r.by_name ? <small className="mut"> · {r.by_name}</small> : null}</td>
                {d.canEdit && <td style={{ whiteSpace: "nowrap" }}>
                  <button className="n6-btn sm ghost" onClick={() => setForm({ id: r.id, date: r.date, data: Object.fromEntries(F.map((f) => [f.k, r.data?.[f.k] != null ? String(r.data[f.k]) : ""])), note: r.note ?? "" })}><Icon n="edit" s={14} /></button>
                  <button className="n6-btn sm ghost" onClick={async () => { if (window.confirm("Bu ölçüm silinsin mi?")) { await api("progDel", { id: r.id }); void load(); } }}><Icon n="trash" s={14} /></button>
                </td>}
              </tr>))}</tbody>
          </table>
        </div>
      )}
      <p className="mut" style={{ fontSize: 13 }}>Ölçüm rızası: {fmtDate(String(d.member.olcum_riza_at).slice(0, 10))}{d.member.olcum_riza_by ? ` · ${d.member.olcum_riza_by}` : ""}.
        {(!staff || admin) && (confirmOff
          ? <> <button className="n6-link" onClick={async () => { const r = await api(staff ? "progConsentAdmin" : "progConsent", { userId, on: false }); if (r.ok) { setConfirmOff(false); void load(); } }}>Onaylıyorum: rızayı geri al ve tüm ölçümleri sil</button></>
          : <> <button className="n6-link" onClick={() => setConfirmOff(true)}>Rızayı geri al</button></>)}
      </p>
    </div>
  );
}

/** Eğitmen / yönetici: üye seçip gelişim tablosunu açar. */
export function ProgressPicker({ admin = false }: { admin?: boolean }) {
  const [members, setMembers] = useState<any[] | null>(null);
  const [sel, setSel] = useState<number>(0);
  const [q, setQ] = useState("");
  useEffect(() => { void api<{ members: any[] }>("progMembers").then((r) => r.ok && setMembers(r.members)); }, []);
  const list = useMemo(() => (members ?? []).filter((m) => m.name.toLocaleLowerCase("tr").includes(q.toLocaleLowerCase("tr"))), [members, q]);
  if (!members) return <div className="n6-panelbox">Yükleniyor</div>;
  return (
    <div>
      <div className="n6-row" style={{ marginBottom: 14 }}>
        <input className="n6-in" style={{ flex: "1 1 200px" }} placeholder="Üye ara" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="n6-in" style={{ flex: "2 1 260px" }} value={sel || ""} onChange={(e) => setSel(Number(e.target.value))} aria-label="Üye">
          <option value="">Üye seç</option>
          {list.map((m) => <option key={m.id} value={m.id}>{m.name}{m.olcum_riza_at ? "" : " · rıza yok"}</option>)}
        </select>
      </div>
      {!members.length && <p className="mut">{admin ? "Henüz üye yok." : "Derslerine kayıtlı üye olduğunda burada görünür."}</p>}
      {sel ? <Progress key={sel} userId={sel} staff admin={admin} /> : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Eğitmen talepleri ve performans                                      */
/* ------------------------------------------------------------------ */
const RQ: Record<string, [string, string]> = { wait: ["Bekliyor", "w"], ok: ["Onaylandı", "g"], no: ["Reddedildi", "r"] };
function reqInfo(r: any) {
  return r.kind === "leave"
    ? `İzin · ${fmtDate(r.date_from)}${r.date_to && r.date_to !== r.date_from ? " – " + fmtDate(r.date_to) : ""}`
    : `Yerine hoca · ${r.lesson ?? "Ders"} ${r.date ? `${fDL(r.date)} ${r.time}` : ""}${r.sub_name ? ` · ${r.sub_name}` : ""}`;
}

export function InsRequests() {
  const [d, setD] = useState<any>(null);
  const [kind, setKind] = useState<"leave" | "sub">("leave");
  const [f, setF] = useState({ from: todayIso(), to: todayIso(), session_id: "", sub_id: "", note: "" });
  const [msg, setMsg] = useState<MsgT>(null);
  const load = useCallback(async () => { const r = await api("reqList"); if (r.ok) setD(r); }, []);
  useEffect(() => { void load(); }, [load]);
  if (!d) return <div className="n6-panelbox">Yükleniyor</div>;
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await api("reqCreate", { kind, ...f });
    if (r.ok) { setMsg({ t: "ok", s: "Talebin yöneticiye iletildi." }); setF({ ...f, note: "", session_id: "", sub_id: "" }); void load(); } else setMsg({ t: "err", s: r.error ?? "Gönderilemedi" });
  };
  return (
    <div className="bk-mine">
      <form className="n6-box n6-form" onSubmit={send}>
        <h3>Yeni talep</h3>
        <div className="n6-seg2" role="tablist"><button type="button" role="tab" aria-selected={kind === "leave"} onClick={() => setKind("leave")}>İzin</button><button type="button" role="tab" aria-selected={kind === "sub"} onClick={() => setKind("sub")}>Yerime hoca</button></div>
        {kind === "leave" ? (
          <div className="n6-two"><label>Başlangıç<input className="n6-in" type="date" required value={f.from} onChange={(e) => setF({ ...f, from: e.target.value, to: f.to < e.target.value ? e.target.value : f.to })} /></label><label>Bitiş<input className="n6-in" type="date" required value={f.to} min={f.from} onChange={(e) => setF({ ...f, to: e.target.value })} /></label></div>
        ) : (
          <div className="n6-two">
            <label>Ders<select className="n6-in" required value={f.session_id} onChange={(e) => setF({ ...f, session_id: e.target.value })}><option value="">Ders seç</option>{(d.sessions as any[]).map((s) => <option key={s.id} value={s.id}>{fDL(s.date)} {s.time} · {s.lesson}</option>)}</select></label>
            <label>Önerdiğin hoca (isteğe bağlı)<select className="n6-in" value={f.sub_id} onChange={(e) => setF({ ...f, sub_id: e.target.value })}><option value="">Yönetici belirlesin</option>{(d.instructors as any[]).map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select></label>
          </div>
        )}
        <label>Açıklama (isteğe bağlı)<input className="n6-in" maxLength={600} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
        <Msg m={msg} />
        <div><button className="n6-btn">Talebi gönder</button></div>
      </form>
      <section className="n6-box"><h3>Taleplerim</h3>
        {(d.requests as any[]).length ? (d.requests as any[]).map((r) => (
          <div className="bk-row" key={r.id}>
            <div className="m"><b>{reqInfo(r)}</b><small>{r.note}{r.answer ? ` · Yanıt: ${r.answer}` : ""}</small></div>
            <div className="n6-row" style={{ gap: 6 }}><Tag k={RQ[r.status][1]}>{RQ[r.status][0]}</Tag>{r.status === "wait" && <button className="n6-btn sm ghost" onClick={async () => { await api("reqCancel", { id: r.id }); void load(); }}>Geri çek</button>}</div>
          </div>
        )) : <p className="mut">Henüz talebin yok.</p>}
      </section>
    </div>
  );
}

export function AdminRequests({ onChanged }: { onChanged?: () => void }) {
  const [d, setD] = useState<any>(null);
  const [ans, setAns] = useState<Record<number, { answer: string; sub_id: string }>>({});
  const [msg, setMsg] = useState<MsgT>(null);
  const load = useCallback(async () => { const r = await api("reqList"); if (r.ok) setD(r); }, []);
  useEffect(() => { void load(); }, [load]);
  if (!d) return <div className="n6-panelbox">Yükleniyor</div>;
  const decide = async (r: any, status: "ok" | "no") => {
    const a = ans[r.id] ?? { answer: "", sub_id: "" };
    const x = await api("reqDecide", { id: r.id, status, answer: a.answer, sub_id: a.sub_id });
    setMsg(x.ok ? { t: "ok", s: status === "ok" ? "Talep onaylandı, eğitmene bildirildi." : "Talep reddedildi, eğitmene bildirildi." } : { t: "err", s: x.error ?? "Kaydedilemedi" });
    void load(); onChanged?.();
  };
  const W = (d.requests as any[]).filter((r) => r.status === "wait"), D = (d.requests as any[]).filter((r) => r.status !== "wait");
  return (
    <div className="bk-mine">
      <Msg m={msg} />
      <section className="n6-box"><h3>Bekleyen talepler</h3>
        {W.length ? W.map((r) => (
          <div className="ex-req" key={r.id}>
            <div><b>{r.user_name}</b> · {reqInfo(r)}{r.note ? <div className="mut">{r.note}</div> : null}<small className="mut">{ts(r.created_at)}</small></div>
            {r.kind === "sub" && <select className="n6-in" value={ans[r.id]?.sub_id ?? (r.sub_id ? String(r.sub_id) : "")} onChange={(e) => setAns({ ...ans, [r.id]: { answer: ans[r.id]?.answer ?? "", sub_id: e.target.value } })} aria-label="Derse girecek hoca"><option value="">Derse girecek hoca</option>{(d.instructors as any[]).filter((i) => i.id !== r.user_id).map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select>}
            <input className="n6-in" placeholder="Yanıt (isteğe bağlı)" value={ans[r.id]?.answer ?? ""} onChange={(e) => setAns({ ...ans, [r.id]: { sub_id: ans[r.id]?.sub_id ?? "", answer: e.target.value } })} />
            <div className="n6-row" style={{ gap: 6 }}><button className="n6-btn sm green" onClick={() => decide(r, "ok")}>Onayla</button><button className="n6-btn sm red ghost" onClick={() => decide(r, "no")}>Reddet</button></div>
          </div>
        )) : <p className="mut">Bekleyen talep yok.</p>}
      </section>
      {D.length > 0 && <section className="n6-box"><h3>Sonuçlananlar</h3>{D.slice(0, 30).map((r) => (
        <div className="bk-row" key={r.id}><div className="m"><b>{r.user_name} · {reqInfo(r)}</b><small>{r.decided_by} · {r.decided_at ? ts(r.decided_at) : ""}{r.answer ? ` · ${r.answer}` : ""}</small></div><Tag k={RQ[r.status][1]}>{RQ[r.status][0]}</Tag></div>
      ))}</section>}
    </div>
  );
}

export function InsStats({ id }: { id?: number }) {
  const [d, setD] = useState<any>(null);
  useEffect(() => { void api("insStats", { id }).then((r) => r.ok && setD(r)); }, [id]);
  if (!d) return null;
  return (
    <div className="bk-mine">
      <div className="n6-cal-stats" style={{ gridTemplateColumns: "repeat(3,1fr)" }}>
        <div><small>Üye puanı</small><b>{d.rating != null ? `${String(d.rating).replace(".", ",")} ★` : "—"}</b></div>
        <div><small>Değerlendirme</small><b>{d.ratings}</b></div>
        <div><small>Son 30 gün katılım</small><b>{d.last30.came}</b></div>
      </div>
      <section className="n6-box"><h3>Son değerlendirmeler</h3>
        {(d.recent as any[]).length ? (d.recent as any[]).map((r, k) => (
          <div className="bk-row" key={k}><div className="m"><b><span style={{ color: "#c9953c" }}>{"★".repeat(r.rating)}</span> {r.lesson}</b><small>{fDL(r.date)} {r.time}{r.rating_text ? ` · "${r.rating_text}"` : ""}</small></div></div>
        )) : <p className="mut">Henüz değerlendirme yok. Üyeler ders bittikten sonra puan verebilir.</p>}
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Şifre                                                                */
/* ------------------------------------------------------------------ */
export function PasswordForm({ user }: { user: any }) {
  const [f, setF] = useState({ current: "", password: "", again: "" });
  const [msg, setMsg] = useState<MsgT>(null);
  const hasPw = user.pw_set !== 0;
  return (
    <form className="n6-box n6-form" style={{ maxWidth: 560 }} onSubmit={async (e) => {
      e.preventDefault();
      if (f.password !== f.again) { setMsg({ t: "err", s: "Yeni şifreler aynı değil" }); return; }
      const r = await api("changePassword", f);
      setMsg(r.ok ? { t: "ok", s: "Şifren değiştirildi." } : { t: "err", s: r.error ?? "Değiştirilemedi" });
      if (r.ok) setF({ current: "", password: "", again: "" });
    }}>
      <h3>{hasPw ? "Şifre değiştir" : "Şifre belirle"}</h3>
      {!hasPw && <p className="mut" style={{ marginTop: 0 }}>Google ile giriş yapıyorsun. İstersen e-posta ve şifreyle de girebilmek için bir şifre belirleyebilirsin.</p>}
      {hasPw && <label>Mevcut şifre<input className="n6-in" type="password" required autoComplete="current-password" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} /></label>}
      <div className="n6-two">
        <label>Yeni şifre (en az 8 karakter)<input className="n6-in" type="password" required minLength={8} autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
        <label>Yeni şifre (tekrar)<input className="n6-in" type="password" required minLength={8} autoComplete="new-password" value={f.again} onChange={(e) => setF({ ...f, again: e.target.value })} /></label>
      </div>
      <Msg m={msg} />
      <div><button className="n6-btn">{hasPw ? "Şifreyi değiştir" : "Şifre belirle"}</button></div>
    </form>
  );
}

export function ForgotPassword({ email0 = "", onClose }: { email0?: string; onClose: () => void }) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [email, setEmail] = useState(email0);
  const [code, setCode] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<MsgT>(null);
  const request = async (e?: React.FormEvent) => {
    e?.preventDefault(); setBusy(true); setMsg(null);
    const r = await api("resetRequest", { email });
    setBusy(false);
    if (r.ok) { setStep(2); setMsg({ t: "ok", s: "Bu e-posta ile kayıtlı bir hesap varsa 6 haneli kod gönderildi. Kod birkaç dakika içinde gelir; gelmezse gereksiz (spam) klasörüne bak." }); }
    else setMsg({ t: "err", s: r.error ?? "Gönderilemedi" });
  };
  return (
    <div className="n6-box n6-form ex-forgot">
      <h3>Şifremi unuttum</h3>
      {step === 1 && (<form className="n6-form" onSubmit={request}>
        <p className="mut" style={{ margin: 0 }}>Hesabının e-posta adresini yaz; şifreni sıfırlaman için 6 haneli bir kod gönderelim.</p>
        <label>E-posta<input className="n6-in" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <Msg m={msg} />
        <div className="n6-row"><button type="button" className="n6-btn ghost" onClick={onClose}>Vazgeç</button><button className="n6-btn" disabled={busy}>Kod gönder</button></div>
      </form>)}
      {step === 2 && (<form className="n6-form" onSubmit={async (e) => {
        e.preventDefault();
        if (pw !== pw2) { setMsg({ t: "err", s: "Yeni şifreler aynı değil" }); return; }
        setBusy(true);
        const r = await api("resetConfirm", { email, code, password: pw });
        setBusy(false);
        if (r.ok) { setStep(3); setMsg({ t: "ok", s: "Şifren değiştirildi. Yeni şifrenle giriş yapabilirsin." }); } else setMsg({ t: "err", s: r.error ?? "Değiştirilemedi" });
      }}>
        <Msg m={msg} />
        <label>E-postana gelen kod<input className="n6-in ex-code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} required value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} /></label>
        <div className="n6-two">
          <label>Yeni şifre (en az 8 karakter)<input className="n6-in" type="password" minLength={8} required autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} /></label>
          <label>Yeni şifre (tekrar)<input className="n6-in" type="password" minLength={8} required autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></label>
        </div>
        <div className="n6-row"><button type="button" className="n6-btn ghost" disabled={busy} onClick={() => void request()}>Kodu tekrar gönder</button><button className="n6-btn" disabled={busy}>Şifremi değiştir</button></div>
      </form>)}
      {step === 3 && (<><Msg m={msg} /><div><button className="n6-btn" onClick={onClose}>Girişe dön</button></div></>)}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Google ile giriş (Google Identity Services, yalnız tıklanınca yüklenir) */
/* ------------------------------------------------------------------ */
declare global { interface Window { google?: any } }
let gisLoading: Promise<void> | null = null;
function loadGis() {
  if (window.google?.accounts?.id) return Promise.resolve();
  gisLoading ??= new Promise<void>((res, rej) => {
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client"; s.async = true;
    s.onload = () => res(); s.onerror = () => { gisLoading = null; rej(new Error("Google yüklenemedi")); };
    document.head.appendChild(s);
  });
  return gisLoading;
}

export function GoogleLogin({ clientId, onCredential, label = "Google ile devam et" }: { clientId: string; onCredential: (c: string) => void; label?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"idle" | "loading" | "ready" | "err">("idle");
  const start = useCallback(async () => {
    setState("loading");
    try {
      await loadGis();
      window.google.accounts.id.initialize({ client_id: clientId, callback: (r: any) => r?.credential && onCredential(r.credential), ux_mode: "popup", auto_select: false, itp_support: true });
      setState("ready");
    } catch { setState("err"); }
  }, [clientId, onCredential]);
  useEffect(() => {
    if (state === "ready" && box.current) {
      box.current.innerHTML = "";
      window.google.accounts.id.renderButton(box.current, { type: "standard", theme: "outline", size: "large", text: "continue_with", shape: "pill", locale: "tr", width: Math.min(360, box.current.clientWidth || 320) });
    }
  }, [state]);
  if (!clientId) return null;
  return (
    <div className="ex-google">
      {state !== "ready" && <button type="button" className="n6-btn ghost ex-gbtn" disabled={state === "loading"} onClick={start}><Icon n="google" s={18} />{state === "loading" ? "Google açılıyor…" : label}</button>}
      <div ref={box} className="ex-gbox" />
      {state === "ready" && <small className="mut">Google düğmesine dokunarak hesabını seç.</small>}
      {state === "err" && <small className="bk-err">Google'a bağlanılamadı. İnternet bağlantını kontrol edip tekrar dene.</small>}
    </div>
  );
}
