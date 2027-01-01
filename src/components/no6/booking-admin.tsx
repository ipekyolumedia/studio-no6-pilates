/**
 * Yönetim paneli: randevu sistemi (özet, üyeler, üye dosyası, paketler ve kurallar),
 * site metinleri ve e-posta gönderim ayarları.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { API, api, Icon, Msg } from "./ui";
import { FixedSlots, InsStats, Progress } from "./extras";
import { fmtDate, isoAdd, todayIso } from "./studio";
import { fDL, insColor, PkgCard, SessionModal, Tag, TL, WeekGrid } from "./booking";
import { COPY_GROUPS, COPY_DEFAULTS } from "../../lib/studio/copy";

type Flash = (t: "ok" | "err", s: string) => void;
const stCls: Record<string, string> = { ok: "g", soon: "w", late: "r", done: "r", none: "" };

function Modal({ title, eyebrow, onClose, children, wide = false }: { title: string; eyebrow?: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [onClose]);
  return (
    <div className="n6-modal" role="dialog" aria-modal="true" onClick={onClose}>
      <div className={`bk-md${wide ? " wide" : ""}`} onClick={(e) => e.stopPropagation()}>
        <button className="bk-x" aria-label="Kapat" onClick={onClose}><Icon n="x" s={18} /></button>
        {eyebrow && <p className="mono bk-eye">{eyebrow}</p>}
        <h2 className="disp">{title}</h2>
        {children}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
export function useBk() {
  const [bk, setBk] = useState<any>(null);
  const load = useCallback(async () => { const r = await api("bkAdmin"); if (r.ok) setBk(r); }, []);
  useEffect(() => { void load(); }, [load]);
  return { bk, load };
}

/* ------------------------------------------------------------------ */
/* Özet                                                                 */
/* ------------------------------------------------------------------ */
export function AdminDash({ bk, reload, go }: { bk: any; reload: () => void; go: (tab: string) => void }) {
  const [open, setOpen] = useState<number | null>(null);
  const [pkgFor, setPkgFor] = useState<any>(null);
  const t = bk.today as string;
  const mon = isoAdd(t, -((new Date(`${t}T12:00:00Z`).getUTCDay() + 6) % 7));
  const S = bk.sessions as any[];
  const wk = S.filter((s) => s.date >= mon && s.date <= isoAdd(mon, 6));
  const done = wk.filter((s) => s.past && s.booked);
  const seats = wk.reduce((n, s) => n + s.cap, 0), fill = wk.reduce((n, s) => n + s.booked, 0);
  const nx = S.filter((s) => !s.past && s.date <= isoAdd(t, 6)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const gaps = nx.filter((s) => s.booked < s.cap);
  const M = bk.members as any[];
  const soon = M.filter((m) => m.status.k === "soon"), late = M.filter((m) => m.status.k === "late" || m.status.k === "done"), none = M.filter((m) => m.status.k === "none" && m.active);
  const todayL = S.filter((s) => s.date === t).sort((a, b) => a.time.localeCompare(b.time));
  const needAtt = S.filter((s) => s.past && s.booked && s.date >= isoAdd(t, -7)).sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time)).slice(0, 8);
  return (
    <div className="bk-mine">
      <div className="n6-cal-stats bk-kpis">
        <div><small>Bu hafta işlenen ders</small><b>{done.length}</b><i>{wk.length} planlı dersten</i></div>
        <div><small>Bu hafta doluluk</small><b>%{seats ? Math.round((fill / seats) * 100) : 0}</b><i>{fill}/{seats} yer</i></div>
        <div><small>Boş yer · 7 gün</small><b>{gaps.reduce((n, s) => n + s.cap - s.booked, 0)}</b><i>{gaps.length} derste</i></div>
        <div className={soon.length ? "p" : ""}><small>Bitmek üzere</small><b>{soon.length}</b><i>üye</i></div>
        <div><small>Süresi geçen / biten</small><b>{late.length}</b><i>üye</i></div>
      </div>
      {!S.length && (
        <div className="n6-note">Takvimde henüz ders yok. <button className="n6-link" onClick={() => go("rz_takvim")}>Takvim</button> sekmesinden ders ekleyin ya da <button className="n6-link" onClick={() => go("rz_kural")}>Paketler ve kurallar</button> sekmesinden haftalık programı takvime aktarın.</div>
      )}
      <div className="bk-two">
        <section className="n6-box"><h3>Bugünün dersleri</h3>
          {todayL.length ? todayL.map((s) => (
            <div className="bk-row" key={s.id}><div className="t">{s.time}</div><div className="m"><b>{s.lesson} <Tag k={s.booked >= s.cap ? "r" : "g"}>{s.booked}/{s.cap}</Tag></b><small><span style={{ color: insColor(s.color, s.instructor_id) }}>●</span> {s.instructor}</small></div><button className="n6-btn sm ghost" onClick={() => setOpen(s.id)}>Aç</button></div>
          )) : <p className="mut">Bugün ders yok.</p>}
        </section>
        <section className="n6-box"><h3>Dikkat isteyen paketler</h3>
          {[...late, ...soon].length ? [...late, ...soon].map((m) => (
            <div className="bk-row" key={m.id}><Tag k={stCls[m.status.k]}>{m.status.label}</Tag><div className="m"><b>{m.name}</b><small>{m.pkg_name} · kalan {Math.max(0, m.status.rem)}/{m.total} · bitiş {fmtDate(m.end_date)}</small></div><button className="n6-btn sm" onClick={() => setPkgFor(m)}>Yenile</button></div>
          )) : <p className="mut">Her şey yolunda.</p>}
          {none.length > 0 && <p className="hint" style={{ marginTop: 10 }}>{none.length} üyenin paketi yok: {none.slice(0, 5).map((m) => m.name).join(", ")}{none.length > 5 ? "…" : ""} <button className="n6-link" onClick={() => go("rz_uyeler")}>Üyeler</button></p>}
        </section>
        <section className="n6-box"><h3>Boşluklar · önümüzdeki 7 gün</h3>
          {gaps.length ? gaps.slice(0, 10).map((s) => (
            <div className="bk-row" key={s.id}><div className="t">{s.time}</div><div className="m"><b>{s.lesson} <Tag k="g">{s.cap - s.booked} yer</Tag></b><small>{fDL(s.date)} · {s.instructor}</small></div><button className="n6-btn sm ghost" onClick={() => setOpen(s.id)}>Aç</button></div>
          )) : <p className="mut">Önümüzdeki 7 günde boş yer yok.</p>}
        </section>
        <section className="n6-box"><h3>Son dersler · yoklama</h3>
          {needAtt.length ? needAtt.map((s) => (
            <div className="bk-row" key={s.id}><div className="t">{s.time}</div><div className="m"><b>{s.lesson}</b><small>{fDL(s.date)} · {s.instructor} · {s.booked} kişi</small></div><button className="n6-btn sm ghost" onClick={() => setOpen(s.id)}>Yoklama</button></div>
          )) : <p className="mut">Son 7 günde ders yok.</p>}
        </section>
      </div>
      <section className="n6-box"><h3>Son bildirimler</h3>
        {(bk.notifs as any[]).length ? bk.notifs.map((n: any, i: number) => <p key={i} className="bk-nrow"><b>{n.title}</b> · <span>{n.body}</span></p>) : <p className="mut">Bildirim yok.</p>}
      </section>
      {open && <SessionModal id={open} role="admin" onClose={() => setOpen(null)} onChanged={reload} />}
      {pkgFor && <AssignPkg bk={bk} m={pkgFor} onClose={() => setPkgFor(null)} onDone={reload} />}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Takvim                                                               */
/* ------------------------------------------------------------------ */
export function AdminCalendar({ bk, meId }: { bk: any; meId: number }) {
  return <WeekGrid role="admin" meId={meId} lessons={bk.lessons} instructors={bk.instructors} />;
}

/* ------------------------------------------------------------------ */
/* Üyeler                                                               */
/* ------------------------------------------------------------------ */
export function AdminMembers({ bk, reload, flash }: { bk: any; reload: () => void; flash: Flash }) {
  const [q, setQ] = useState("");
  const [f, setF] = useState("all");
  const [edit, setEdit] = useState<any>(null);
  const [pkgFor, setPkgFor] = useState<any>(null);
  const [fileOf, setFileOf] = useState<number | null>(null);
  const M = bk.members as any[];
  const t = todayIso();
  const idle = (m: any) => !m.last_came || (Date.parse(t) - Date.parse(m.last_came)) / 86400000 > 30;
  const cnt = (k: string) => M.filter((m) => (k === "late" ? m.status.k === "late" || m.status.k === "done" : m.status.k === k)).length;
  const filters: [string, string, number][] = [["all", "Tümü", M.length], ["ok", "Aktif", cnt("ok")], ["soon", "Bitmek üzere", cnt("soon")], ["late", "Süresi geçen / biten", cnt("late")], ["none", "Paketsiz", cnt("none")], ["noted", "Notlu", M.filter((m) => m.notes).length], ["idle", "30+ gündür gelmeyen", M.filter(idle).length]];
  const rows = M.filter((m) => {
    const s = q.toLocaleLowerCase("tr");
    if (s && !`${m.name} ${m.email} ${m.phone ?? ""}`.toLocaleLowerCase("tr").includes(s)) return false;
    if (f === "all") return true;
    if (f === "late") return m.status.k === "late" || m.status.k === "done";
    if (f === "noted") return m.notes > 0;
    if (f === "idle") return idle(m);
    return m.status.k === f;
  });
  return (
    <div>
      <div className="n6-row" style={{ marginBottom: 12 }}>
        <button className="n6-btn" onClick={() => setEdit({})}><Icon n="plus" s={16} />Üye ekle</button>
        <input className="n6-in" style={{ flex: "1 1 240px", minHeight: 44 }} placeholder="Ad, e-posta, telefon ara" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Üye ara" />
      </div>
      <div className="bk-chips" style={{ marginBottom: 14 }}>{filters.map(([k, l, n]) => <button key={k} aria-pressed={f === k} onClick={() => setF(k)}>{l} · {n}</button>)}</div>
      <div className="n6-box n6-scroll" style={{ padding: "6px 16px" }}>
        <table className="n6-tbl bk-mtbl"><thead><tr><th>Üye</th><th>Paket</th><th>Kalan</th><th>Başlangıç</th><th>Bitiş</th><th>Durum</th><th>Son ders</th><th>İşlem</th></tr></thead>
          <tbody>{rows.map((m) => (
            <tr key={m.id}>
              <td><b>{m.name}</b>{m.notes ? <span title="Notu var"> ✎</span> : null}<br /><small className="mut">{m.email}{m.phone ? ` · ${m.phone}` : ""}</small></td>
              <td>{m.pkg_name ?? "—"}</td>
              <td>{m.pkg_id ? `${Math.max(0, m.status.rem)}/${m.total}` : "—"}</td>
              <td>{m.start_date ? fmtDate(m.start_date) : "—"}</td>
              <td>{m.end_date ? fmtDate(m.end_date) : "—"}</td>
              <td><Tag k={stCls[m.status.k]}>{m.status.label}</Tag>{!m.active && <Tag k="r">Pasif</Tag>}</td>
              <td>{m.last_came ? fmtDate(m.last_came) : "—"}</td>
              <td><div className="n6-row" style={{ gap: 6, flexWrap: "nowrap" }}>
                <button className="n6-btn sm" onClick={() => setPkgFor(m)}>{m.pkg_id ? "Paket yenile" : "Paket tanımla"}</button>
                <button className="n6-btn sm ghost" onClick={() => setFileOf(m.id)}>Dosya</button>
                <button className="n6-btn sm ghost" aria-label="Düzenle" onClick={() => setEdit(m)}><Icon n="edit" s={15} /></button>
              </div></td>
            </tr>
          ))}</tbody></table>
        {!rows.length && <p className="mut">Bu listede üye yok.</p>}
      </div>
      {edit && <MemberEdit m={edit} onClose={() => setEdit(null)} onDone={(id?: number) => { reload(); flash("ok", "Üye kaydedildi"); setEdit(null); if (id && !edit.id) setPkgFor({ id, name: "Yeni üye" }); }} />}
      {pkgFor && <AssignPkg bk={bk} m={pkgFor} onClose={() => setPkgFor(null)} onDone={() => { reload(); flash("ok", "Paket kaydedildi, üyeye bildirildi"); }} />}
      {fileOf && <MemberFile id={fileOf} bk={bk} onClose={() => setFileOf(null)} onChanged={reload} onEdit={(m) => { setFileOf(null); setEdit(m); }} onPkg={(m) => { setFileOf(null); setPkgFor(m); }} />}
    </div>
  );
}

function MemberEdit({ m, onClose, onDone }: { m: any; onClose: () => void; onDone: (id?: number) => void }) {
  const [f, setF] = useState({ id: m.id ?? 0, name: m.name ?? "", email: m.email ?? "", phone: m.phone ?? "", byear: m.byear ?? "", job: m.job ?? "", password: "" });
  const [msg, setMsg] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Modal title={m.id ? "Üyeyi düzenle" : "Üye ekle"} onClose={onClose}>
      <form className="n6-form" onSubmit={async (e) => { e.preventDefault(); setBusy(true); const r = await api("bkSaveMember", f); setBusy(false); if (r.ok) onDone(r.id); else setMsg({ t: "err", s: r.error }); }}>
        <label>Ad soyad<input className="n6-in" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <div className="n6-two">
          <label>E-posta (giriş adresi)<input className="n6-in" type="email" required value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></label>
          <label>Telefon<input className="n6-in" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></label>
        </div>
        <div className="n6-two">
          <label>Doğum yılı (isteğe bağlı)<input className="n6-in" type="number" min={1930} max={2015} value={f.byear} onChange={(e) => setF({ ...f, byear: e.target.value })} /></label>
          <label>Meslek (isteğe bağlı)<input className="n6-in" value={f.job} onChange={(e) => setF({ ...f, job: e.target.value })} /></label>
        </div>
        <label>{m.id ? "Yeni şifre (boşsa değişmez)" : "Geçici şifre (en az 8 karakter)"}<input className="n6-in" type="password" minLength={8} required={!m.id} autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></label>
        {!m.id && <p className="hint" style={{ margin: 0 }}>Kaydettikten sonra paket tanımlama penceresi açılır. Üyeye hoş geldin e-postası gider.</p>}
        <Msg m={msg} />
        <div className="bk-fb"><button type="button" className="n6-btn ghost" onClick={onClose}>Vazgeç</button><button className="n6-btn" disabled={busy}>Kaydet</button></div>
      </form>
    </Modal>
  );
}

function AssignPkg({ bk, m, onClose, onDone }: { bk: any; m: any; onClose: () => void; onDone: () => void }) {
  const defs = bk.packages as any[];
  const p0 = defs[1] ?? defs[0];
  const t = todayIso();
  const [f, setF] = useState({ package_id: String(p0?.id ?? ""), start: t, end: isoAdd(t, p0?.days ?? 45), total: String(p0?.lessons ?? 8), carry: false, amt: p0?.price ? String(p0.price) : "", method: "cash" });
  const [msg, setMsg] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const pick = (id: string, start = f.start) => { const p = defs.find((x) => String(x.id) === id); setF({ ...f, package_id: id, start, end: isoAdd(start, p?.days ?? 45), total: String(p?.lessons ?? f.total), amt: p?.price ? String(p.price) : f.amt }); };
  const rem = m.pkg_id ? Math.max(0, m.total - m.used) : 0;
  return (
    <Modal eyebrow={m.name} title={m.pkg_id ? "Paketi yenile" : "Paket tanımla"} onClose={onClose}>
      {m.pkg_id && <div className="n6-note">Mevcut: {m.pkg_name} · kalan {rem} ders · bitiş {fmtDate(m.end_date)}. Yeni paket eskisinin yerine geçer.</div>}
      {!defs.length ? <p className="mut">Önce Paketler ve kurallar sekmesinden paket ekleyin.</p> : (
        <form className="n6-form" style={{ marginTop: 12 }} onSubmit={async (e) => { e.preventDefault(); setBusy(true); const r = await api("bkAssignPackage", { userId: m.id, ...f }); setBusy(false); if (r.ok) { onDone(); onClose(); } else setMsg({ t: "err", s: r.error }); }}>
          <label>Paket<select className="n6-in" value={f.package_id} onChange={(e) => pick(e.target.value)}>{defs.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.lessons} ders · {p.days} gün{p.price ? ` · ${TL(p.price)}` : ""}</option>)}</select></label>
          <div className="n6-three">
            <label>Başlangıç<input className="n6-in" type="date" required value={f.start} onChange={(e) => pick(f.package_id, e.target.value)} /></label>
            <label>Bitiş<input className="n6-in" type="date" required value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} /></label>
            <label>Ders sayısı<input className="n6-in" type="number" min={1} max={200} required value={f.total} onChange={(e) => setF({ ...f, total: e.target.value })} /></label>
          </div>
          {rem > 0 && <label className="n6-chk"><input type="checkbox" checked={f.carry} onChange={(e) => setF({ ...f, carry: e.target.checked })} /><span>Kalan {rem} dersi yeni pakete ekle</span></label>}
          <div className="n6-two">
            <label>Alınan ödeme (₺)<input className="n6-in" type="number" min={0} step={1} placeholder="0" value={f.amt} onChange={(e) => setF({ ...f, amt: e.target.value })} /></label>
            <label>Ödeme yöntemi<select className="n6-in" value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })}>{Object.entries(bk.methods as Record<string, string>).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          </div>
          <p className="hint" style={{ margin: 0 }}>Ödeme yalnız yöneticinin gördüğü üye dosyasına kaydedilir. Ödeme alınmadıysa boş bırakın. Üyeye ve yöneticilere e-posta gider.</p>
          <Msg m={msg} />
          <div className="bk-fb"><button type="button" className="n6-btn ghost" onClick={onClose}>Vazgeç</button><button className="n6-btn" disabled={busy}>Kaydet ve bildir</button></div>
        </form>
      )}
    </Modal>
  );
}

function MemberFile({ id, bk, onClose, onChanged, onEdit, onPkg }: { id: number; bk: any; onClose: () => void; onChanged: () => void; onEdit: (m: any) => void; onPkg: (m: any) => void }) {
  const [d, setD] = useState<any>(null);
  const [fl, setFl] = useState({ st: "all", ins: "", from: "", to: "", pf: "" });
  const [pay, setPay] = useState({ date: todayIso(), amount: "", method: "cash", pkg: "", note: "" });
  const [note, setNote] = useState("");
  const [pe, setPe] = useState<any>(null);
  const [msg, setMsg] = useState<any>(null);
  const load = useCallback(async () => { const r = await api("bkMemberFile", { id }); if (r.ok) setD(r); }, [id]);
  useEffect(() => { void load(); }, [load]);
  const act = async (action: string, body: any) => { const r = await api(action, body); if (r.ok) { setMsg(null); await load(); onChanged(); } else setMsg({ t: "err", s: r.error }); return r.ok; };
  const rows = useMemo(() => (d?.stats.rows ?? []).filter((x: any) => (fl.st === "all" || x.st === fl.st) && (!fl.ins || x.instructor === fl.ins) && (!fl.from || x.date >= fl.from) && (!fl.to || x.date <= fl.to)), [d, fl]);
  if (!d) return <Modal title="Üye dosyası" onClose={onClose}><p>Yükleniyor</p></Modal>;
  const m = d.member, st = d.stats;
  const age = m.byear ? new Date().getFullYear() - m.byear : null;
  const stL: Record<string, string> = { came: "Katıldı", noshow: "Gelmedi", cx: "İptal", up: "Yaklaşan" };
  const stK: Record<string, string> = { came: "g", noshow: "r", cx: "", up: "w" };
  const kpi = (l: string, v: React.ReactNode, sub?: string) => <div className="bk-k"><span>{l}</span><b>{v}</b>{sub && <small>{sub}</small>}</div>;
  const total = (d.payments as any[]).reduce((n, p) => n + Number(p.amount || 0), 0);
  const pays = (d.payments as any[]).filter((p) => !fl.pf || p.method === fl.pf);
  const insNames = Array.from(new Set(st.rows.map((x: any) => x.instructor).filter(Boolean))) as string[];
  const memRow = bk.members.find((x: any) => x.id === m.id) ?? m;
  return (
    <Modal wide eyebrow="Üye dosyası · yalnız yönetici" title={m.name} onClose={onClose}>
      <p className="hint" style={{ marginTop: 0 }}>{m.email}{m.phone ? ` · ${m.phone}` : ""}{age ? ` · ${age} yaş` : ""}{m.job ? ` · ${m.job}` : ""}{st.first ? ` · İlk ders ${fmtDate(st.first)}` : ""}{m.kvkk_at ? ` · Aydınlatma onayı ${new Date(m.kvkk_at).toLocaleDateString("tr-TR")}` : ""}{m.riza_at ? ` · Açık rıza ${new Date(m.riza_at).toLocaleDateString("tr-TR")}` : " · Açık rıza yok"}</p>
      <div className="n6-row" style={{ marginBottom: 12 }}>
        <button className="n6-btn sm" onClick={() => onPkg(memRow)}>{d.current ? "Paket yenile" : "Paket tanımla"}</button>
        <button className="n6-btn sm ghost" onClick={() => onEdit(memRow)}><Icon n="edit" s={14} />Bilgileri düzenle</button>
        {m.phone && <a className="n6-btn sm ghost" href={`https://wa.me/${m.phone.replace(/\D/g, "").replace(/^0/, "90")}`} target="_blank" rel="noopener"><Icon n="wa" s={14} />WhatsApp</a>}
      </div>
      <div className="bk-kgrid">
        {kpi("Katıldığı ders", st.came, st.last ? `son: ${fmtDate(st.last)}` : "")}
        {kpi("Gelmedi", st.noshow)}
        {kpi("İptal", st.cx, st.lateCx ? `${st.lateCx} geç iptal` : "")}
        {kpi("Yaklaşan", st.up)}
        {kpi("Toplam ödeme", TL(total), `${d.payments.length} ödeme`)}
        {kpi("Haftalık ort.", st.perWeek.toFixed(1), "ders / hafta")}
        {kpi("Favori hoca", st.favIns?.name ?? "—", st.favIns ? `${st.favIns.n} ders` : "")}
        {kpi("Favori ders", st.favLesson?.name ?? "—", st.favHour ? `en sık ${st.favHour.name}` : "")}
      </div>
      <div className="bk-two">
        <section className="n6-box"><h3>Paket</h3>
          <PkgCard pkg={d.current} compact />
          {d.packages.map((p: any) => (
            <div className="bk-row" key={p.id}><div className="m"><b>{p.name} {p.current ? <Tag k="g">Güncel</Tag> : null}</b><small>{fmtDate(p.start_date)} – {fmtDate(p.end_date)} · {p.used}/{p.total} ders kullanıldı</small></div><button className="n6-btn sm ghost" onClick={() => setPe({ id: p.id, total: p.total, used: p.used, start: p.start_date, end: p.end_date })}>Düzelt</button></div>
          ))}
          {pe && (
            <form className="n6-form bk-inline" onSubmit={async (e) => { e.preventDefault(); if (await act("bkEditPackage", pe)) setPe(null); }}>
              <div className="n6-two"><label>Toplam ders<input className="n6-in" type="number" min={0} value={pe.total} onChange={(e) => setPe({ ...pe, total: e.target.value })} /></label><label>Kullanılan<input className="n6-in" type="number" min={0} value={pe.used} onChange={(e) => setPe({ ...pe, used: e.target.value })} /></label></div>
              <div className="n6-two"><label>Başlangıç<input className="n6-in" type="date" value={pe.start} onChange={(e) => setPe({ ...pe, start: e.target.value })} /></label><label>Bitiş<input className="n6-in" type="date" value={pe.end} onChange={(e) => setPe({ ...pe, end: e.target.value })} /></label></div>
              <div className="n6-row"><button className="n6-btn sm">Kaydet</button><button type="button" className="n6-btn sm ghost" onClick={() => setPe(null)}>Vazgeç</button></div>
            </form>
          )}
        </section>
        <section className="n6-box"><h3>Ödemeler</h3>
          <div className="bk-chips" style={{ margin: "4px 0 8px" }}><button aria-pressed={!fl.pf} onClick={() => setFl({ ...fl, pf: "" })}>Tümü</button>{Object.entries(d.methods as Record<string, string>).map(([k, l]) => <button key={k} aria-pressed={fl.pf === k} onClick={() => setFl({ ...fl, pf: k })}>{l}</button>)}</div>
          {pays.length ? pays.map((p) => (
            <div className="bk-row" key={p.id}><div className="m"><b>{TL(p.amount)} <span className="mut" style={{ fontWeight: 400 }}>{d.methods[p.method] ?? ""}</span></b><small>{fmtDate(p.date)}{p.pkg ? ` · ${p.pkg}` : ""}{p.note ? ` · ${p.note}` : ""}</small></div><button className="n6-btn sm red ghost" aria-label="Ödemeyi sil" onClick={() => window.confirm("Ödeme silinsin mi?") && act("bkPayment", { delete: 1, id: p.id })}><Icon n="trash" s={14} /></button></div>
          )) : <p className="mut">Kayıtlı ödeme yok.</p>}
          <form className="n6-form bk-inline" onSubmit={async (e) => { e.preventDefault(); if (await act("bkPayment", { userId: m.id, ...pay })) setPay({ ...pay, amount: "", note: "" }); }}>
            <div className="n6-three">
              <label>Tarih<input className="n6-in" type="date" required value={pay.date} onChange={(e) => setPay({ ...pay, date: e.target.value })} /></label>
              <label>Tutar (₺)<input className="n6-in" type="number" min={1} required value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} /></label>
              <label>Yöntem<select className="n6-in" value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })}>{Object.entries(d.methods as Record<string, string>).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
            </div>
            <label>Not (isteğe bağlı)<input className="n6-in" value={pay.note} onChange={(e) => setPay({ ...pay, note: e.target.value })} /></label>
            <div><button className="n6-btn sm"><Icon n="plus" s={14} />Ödeme ekle</button></div>
          </form>
        </section>
      </div>
      <section className="n6-box"><h3>Notlar <small className="mut" style={{ fontWeight: 400 }}>yalnız yönetici görür</small></h3>
        {d.notes.length ? d.notes.map((n: any) => (
          <div className="bk-row" key={n.id}><div className="m"><span style={{ whiteSpace: "pre-line" }}>{n.text}</span><small>{new Date(n.created_at + "Z").toLocaleString("tr-TR")}</small></div><button className="n6-btn sm red ghost" aria-label="Notu sil" onClick={() => window.confirm("Not silinsin mi?") && act("bkNote", { delete: 1, id: n.id })}><Icon n="trash" s={14} /></button></div>
        )) : <p className="mut">Not yok.</p>}
        <form className="bk-inline n6-row" onSubmit={async (e) => { e.preventDefault(); if (await act("bkNote", { userId: m.id, text: note })) setNote(""); }}>
          <input className="n6-in" style={{ flex: "1 1 260px", minHeight: 44 }} placeholder="Not ekle (ör. bel fıtığı geçmişi yok, sabah derslerini tercih ediyor)" value={note} onChange={(e) => setNote(e.target.value)} />
          <button className="n6-btn sm" disabled={!note.trim()}>Ekle</button>
        </form>
      </section>
      <FixedSlots userId={m.id} lessons={bk.lessons} instructors={(bk.instructors as any[]).filter((i) => i.active)} onChanged={load} />
      <section className="n6-box"><h3>Gelişim tablosu</h3><Progress userId={m.id} staff admin /></section>
      <section className="n6-box"><h3>Ders geçmişi</h3>
        <div className="n6-row" style={{ marginBottom: 10 }}>
          <div className="bk-chips">{[["all", "Tümü"], ["came", "Katıldı"], ["noshow", "Gelmedi"], ["cx", "İptal"], ["up", "Yaklaşan"]].map(([k, l]) => <button key={k} aria-pressed={fl.st === k} onClick={() => setFl({ ...fl, st: k })}>{l}</button>)}</div>
          {insNames.length > 1 && <select className="n6-in" style={{ minHeight: 38, width: "auto" }} value={fl.ins} onChange={(e) => setFl({ ...fl, ins: e.target.value })}><option value="">Tüm hocalar</option>{insNames.map((n) => <option key={n}>{n}</option>)}</select>}
          <input className="n6-in" type="date" style={{ minHeight: 38, width: "auto" }} value={fl.from} onChange={(e) => setFl({ ...fl, from: e.target.value })} aria-label="Başlangıç" />
          <input className="n6-in" type="date" style={{ minHeight: 38, width: "auto" }} value={fl.to} onChange={(e) => setFl({ ...fl, to: e.target.value })} aria-label="Bitiş" />
        </div>
        {rows.length ? rows.map((x: any) => (
          <div className="bk-row" key={x.id}><div className="t">{x.time}</div><div className="m"><b>{x.lesson ?? "Silinmiş ders"}{x.rating ? <span style={{ color: "#c9953c", fontWeight: 400 }}> {"★".repeat(x.rating)}</span> : null}</b><small>{fDL(x.date)} · {x.instructor ?? "—"}{x.rating_text ? ` · "${x.rating_text}"` : ""}{x.st === "cx" && x.cx_by ? ` · iptal eden: ${x.cx_by}${x.reason ? ` (${x.reason})` : ""}` : ""}</small></div><Tag k={stK[x.st]}>{stL[x.st]}</Tag></div>
        )) : <p className="mut">Kayıt yok.</p>}
      </section>
      <Msg m={msg} />
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Paketler ve kurallar                                                 */
/* ------------------------------------------------------------------ */
export function AdminRules({ bk, reload, flash }: { bk: any; reload: () => void; flash: Flash }) {
  const [pk, setPk] = useState<any>(null);
  const [is, setIs] = useState(0);
  const [rules, setRules] = useState<Record<string, string>>(bk.raw);
  const [meta, setMeta] = useState<Record<number, { dur: number; cap: number }>>(Object.fromEntries(bk.lessons.map((l: any) => [l.id, { dur: l.dur, cap: l.cap }])));
  const [imp, setImp] = useState({ weeks: "4", instructor_id: String(bk.instructors.find((i: any) => i.role === "instructor")?.id ?? bk.instructors[0]?.id ?? "") });
  const call = async (action: string, body: any, okS: string) => { const r = await api(action, body); if (r.ok) { flash("ok", typeof okS === "string" ? okS : "Kaydedildi"); reload(); } else flash("err", r.error ?? "Kaydedilemedi"); return r; };
  return (
    <div className="bk-mine">
      <section className="n6-box"><div className="n6-sh" style={{ margin: 0 }}><h3 style={{ margin: 0 }}>Paketler</h3><button className="n6-btn sm" onClick={() => setPk({ name: "", lessons: 8, days: 45, price: 0, sort: bk.packages.length + 1 })}><Icon n="plus" s={14} />Paket ekle</button></div>
        <p className="hint">Üyeye paket tanımlarken bu listeden seçilir. Fiyat boş bırakılabilir.</p>
        {bk.packages.map((p: any) => (
          <div className="bk-row" key={p.id}><div className="m"><b>{p.name}</b><small>{p.lessons} ders · {p.days} gün geçerli{p.price ? ` · ${TL(p.price)}` : " · fiyat girilmedi"}</small></div><div className="n6-row" style={{ gap: 6 }}><button className="n6-btn sm ghost" onClick={() => setPk(p)}>Düzenle</button><button className="n6-btn sm red ghost" onClick={() => window.confirm(`${p.name} silinsin mi? Üyelerdeki mevcut paketler etkilenmez.`) && call("bkPackageDef", { delete: 1, id: p.id }, "Paket silindi")}><Icon n="trash" s={14} /></button></div></div>
        ))}
        {pk && (
          <form className="n6-form bk-inline" onSubmit={async (e) => { e.preventDefault(); const r = await call("bkPackageDef", pk, "Paket kaydedildi"); if (r.ok) setPk(null); }}>
            <div className="n6-two"><label>Paket adı<input className="n6-in" required value={pk.name} onChange={(e) => setPk({ ...pk, name: e.target.value })} /></label><label>Fiyat (₺)<input className="n6-in" type="number" min={0} value={pk.price} onChange={(e) => setPk({ ...pk, price: e.target.value })} /></label></div>
            <div className="n6-three"><label>Ders sayısı<input className="n6-in" type="number" min={1} value={pk.lessons} onChange={(e) => setPk({ ...pk, lessons: e.target.value })} /></label><label>Geçerlilik (gün)<input className="n6-in" type="number" min={1} value={pk.days} onChange={(e) => setPk({ ...pk, days: e.target.value })} /></label><label>Sıra<input className="n6-in" type="number" value={pk.sort} onChange={(e) => setPk({ ...pk, sort: e.target.value })} /></label></div>
            <div className="n6-row"><button className="n6-btn sm">Kaydet</button><button type="button" className="n6-btn sm ghost" onClick={() => setPk(null)}>Vazgeç</button></div>
          </form>
        )}
      </section>

      <section className="n6-box"><h3>Ders türleri: süre ve kapasite</h3>
        <p className="hint">Takvime eklenen her dersin varsayılan süresi ve kişi sayısı. Ders adı, açıklaması ve görseli "Derslerimiz" sekmesinden değişir.</p>
        {bk.lessons.map((l: any) => (
          <div className="bk-row" key={l.id}>
            <div className="m"><b>{l.name}</b></div>
            <label className="bk-mini">Süre (dk)<input className="n6-in" type="number" min={10} max={240} value={meta[l.id]?.dur ?? 50} onChange={(e) => setMeta({ ...meta, [l.id]: { ...meta[l.id], dur: Number(e.target.value) } })} /></label>
            <label className="bk-mini">Kişi<input className="n6-in" type="number" min={1} max={50} value={meta[l.id]?.cap ?? 4} onChange={(e) => setMeta({ ...meta, [l.id]: { ...meta[l.id], cap: Number(e.target.value) } })} /></label>
            <button className="n6-btn sm ghost" onClick={() => call("bkLessonMeta", { id: l.id, ...meta[l.id] }, `${l.name} kaydedildi`)}>Kaydet</button>
          </div>
        ))}
      </section>

      <section className="n6-box"><h3>Eğitmenler ve takvim renkleri</h3>
        <p className="hint">Eğitmen hesapları "Hesaplar ve eğitmenler" sekmesinden eklenir ve onaylanır. Takvimde her eğitmen kendi rengiyle görünür.</p>
        {bk.instructors.map((i: any) => (
          <div className="bk-row" key={i.id}>
            <span className="av" style={{ background: insColor(i.color, i.id), width: 30, height: 30, borderRadius: "50%", display: "inline-grid", placeItems: "center", color: "#fff", fontWeight: 700 }}>{i.name?.[0]}</span>
            <div className="m"><b>{i.name}{i.rating != null ? <span style={{ color: "#c9953c", fontWeight: 400 }}> {String(i.rating).replace(".", ",")} ★ <small className="mut">({i.ratings})</small></span> : null}</b><small>{i.role === "admin" ? "Yönetici" : "Eğitmen"} · {i.email}{i.active ? "" : " · onay bekliyor"}</small></div>
            {i.ratings ? <button className="n6-btn sm ghost" onClick={() => setIs(is === i.id ? 0 : i.id)}>Yorumlar</button> : null}
            <input type="color" aria-label={`${i.name} rengi`} defaultValue={insColor(i.color, i.id)} onChange={(e) => call("bkInstructorColor", { id: i.id, color: e.target.value }, "Renk kaydedildi")} style={{ width: 44, height: 36, border: 0, background: "none" }} />
          </div>
        ))}
        {is ? <InsStats id={is} /> : null}
      </section>

      <form className="n6-box n6-form" onSubmit={async (e) => { e.preventDefault(); const r = await api("saveSetting", { key: "booking", value: rules }); if (r.ok) { flash("ok", "Kurallar kaydedildi"); reload(); } else flash("err", r.error ?? "Kaydedilemedi"); }}>
        <h3>Randevu kuralları</h3>
        <div className="n6-three">
          <label>Ücretsiz iptal sınırı (saat)<input className="n6-in" type="number" min={0} max={72} value={rules.cancel_hours} onChange={(e) => setRules({ ...rules, cancel_hours: e.target.value })} /></label>
          <label>Paket bitiş uyarısı (gün önce)<input className="n6-in" type="number" min={1} max={30} value={rules.remind_days} onChange={(e) => setRules({ ...rules, remind_days: e.target.value })} /></label>
          <label>Az ders uyarısı (kalan)<input className="n6-in" type="number" min={1} max={10} value={rules.low_lessons} onChange={(e) => setRules({ ...rules, low_lessons: e.target.value })} /></label>
        </div>
        <div className="n6-three">
          <label>Takvim başlangıç saati<input className="n6-in" type="number" min={5} max={12} value={rules.cal_start} onChange={(e) => setRules({ ...rules, cal_start: e.target.value })} /></label>
          <label>Takvim bitiş saati<input className="n6-in" type="number" min={13} max={24} value={rules.cal_end} onChange={(e) => setRules({ ...rules, cal_end: e.target.value })} /></label>
          <label>Üyeler kaç gün ilerisini görsün<input className="n6-in" type="number" min={7} max={60} value={rules.open_days} onChange={(e) => setRules({ ...rules, open_days: e.target.value })} /></label>
        </div>
        <p className="hint" style={{ margin: 0 }}>Üye, iptal sınırından önce iptal ederse ders hakkı iade edilir; sonrasında edilmez. Yönetici ve eğitmenin yaptığı iptallerde hak her zaman iade edilir.</p>
        <h3 style={{ marginBottom: 0 }}>Özellikler ve giriş bildirimleri</h3>
        <div className="n6-two">
          {([["waitlist", "Bekleme listesi (dolu derste yer açılınca haber ver)"], ["fixed", "Haftalık sabit rezervasyon"], ["rating", "Ders değerlendirme (ders sonrası puan)"], ["login_mail_self", "Her girişte kullanıcıya e-posta gönder"], ["login_mail_admin", "Üye ve eğitmen girişlerinde yöneticilere e-posta gönder"]] as [string, string][]).map(([k, l]) => (
            <label key={k} className="n6-chk"><input type="checkbox" checked={rules[k] !== "0"} onChange={(e) => setRules({ ...rules, [k]: e.target.checked ? "1" : "0" })} /><span>{l}</span></label>
          ))}
        </div>
        <p className="hint" style={{ margin: 0 }}>Giriş bildirimi e-posta kapalıyken de sitedeki bildirim kutusuna düşer.</p>
        <div><button className="n6-btn">Kuralları kaydet</button></div>
      </form>

      <form className="n6-box n6-form" onSubmit={async (e) => { e.preventDefault(); const r = await call("bkFromSchedule", imp, "Aktarım tamamlandı"); if (r.ok) flash("ok", `${r.added} ders takvime eklendi${r.skipped ? `, ${r.skipped} satır atlandı` : ""}`); }}>
        <h3>Haftalık programı takvime aktar</h3>
        <p className="hint" style={{ margin: 0 }}>"Ders programı" sekmesindeki satırlardan, seçtiğiniz hafta sayısı kadar randevu alınabilir ders oluşturur. Eğitmen adı programda yazmıyorsa aşağıdaki eğitmen kullanılır. Aynı saatte zaten ders varsa atlanır.</p>
        <div className="n6-two">
          <label>Kaç hafta<select className="n6-in" value={imp.weeks} onChange={(e) => setImp({ ...imp, weeks: e.target.value })}>{[1, 2, 4, 6, 8, 12].map((n) => <option key={n} value={n}>{n} hafta</option>)}</select></label>
          <label>Varsayılan eğitmen<select className="n6-in" value={imp.instructor_id} onChange={(e) => setImp({ ...imp, instructor_id: e.target.value })}>{bk.instructors.filter((i: any) => i.active).map((i: any) => <option key={i.id} value={i.id}>{i.name}</option>)}</select></label>
        </div>
        <div><button className="n6-btn"><Icon n="calendar" s={16} />Takvime aktar</button></div>
      </form>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Site metinleri                                                       */
/* ------------------------------------------------------------------ */
export function CopyEditor({ stored, reload, flash }: { stored: Record<string, string> | undefined; reload: () => void; flash: Flash }) {
  const has = (k: string) => !!stored && Object.prototype.hasOwnProperty.call(stored, k);
  const init = () => Object.fromEntries(COPY_GROUPS.flatMap((g) => g.fields.map((f) => [f.k, has(f.k) ? String(stored![f.k] ?? "") : f.def])));
  const [v, setV] = useState<Record<string, string>>(init);
  const [open, setOpen] = useState<string>(COPY_GROUPS[0].id);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    const r = await api("saveSetting", { key: "copy", value: v });
    setBusy(false);
    if (r.ok) { flash("ok", "Metinler kaydedildi. Siteyi yenileyince görünür."); reload(); } else flash("err", r.error ?? "Kaydedilemedi");
  };
  return (
    <div className="bk-copy">
      {COPY_GROUPS.map((g) => (
        <section key={g.id} className={`n6-box bk-acc${open === g.id ? " open" : ""}`}>
          <button type="button" className="bk-acc-h" aria-expanded={open === g.id} onClick={() => setOpen(open === g.id ? "" : g.id)}><b>{g.title}</b><small>{g.fields.length} metin</small><Icon n="chev" s={18} /></button>
          {open === g.id && (
            <div className="n6-form bk-acc-b">
              {g.fields.map((f) => (
                <label key={f.k}>
                  <span className="bk-lbl">{f.label}{f.hint && <i>{f.hint}</i>}</span>
                  {f.long ? <textarea className="n6-in" rows={3} value={v[f.k]} onChange={(e) => setV({ ...v, [f.k]: e.target.value })} placeholder={f.def ? `Varsayılan: ${f.def}` : "Boş: görünmez"} />
                    : <input className="n6-in" value={v[f.k]} onChange={(e) => setV({ ...v, [f.k]: e.target.value })} placeholder={f.def ? `Varsayılan: ${f.def}` : "Boş: görünmez"} />}
                  {v[f.k] !== f.def && f.def && <button type="button" className="n6-link bk-reset" onClick={() => setV({ ...v, [f.k]: COPY_DEFAULTS[f.k] })}>Varsayılana dön</button>}
                </label>
              ))}
            </div>
          )}
        </section>
      ))}
      <div className="bk-savebar"><button className="n6-submit" style={{ padding: "0 26px" }} disabled={busy} onClick={save}><Icon n="check" />{busy ? "Kaydediliyor" : "Tüm metinleri kaydet"}</button></div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* E-posta gönderimi                                                    */
/* ------------------------------------------------------------------ */
export function MailSetup({ flash }: { flash: Flash }) {
  const [d, setD] = useState<any>(null);
  const load = useCallback(async (renew = false) => { const r = await api("mailSetup", { renew }); if (r.ok) setD(r); }, []);
  useEffect(() => { void load(); }, [load]);
  if (!d) return null;
  const copy = async (s: string, what: string) => { try { await navigator.clipboard.writeText(s); flash("ok", `${what} kopyalandı`); } catch { flash("err", "Kopyalanamadı; elle seçip kopyalayın"); } };
  const working = d.brevo || (d.lastSent && Date.now() - Date.parse(d.lastSent) < 3 * 86400000);
  return (
    <section className="n6-box">
      <h3>E-posta gönderimi</h3>
      <div className={`n6-note${working ? " ok" : ""}`}>
        {d.brevo ? "E-postalar Brevo üzerinden anında gönderiliyor."
          : d.lastSent ? `E-postalar stüdyonun Google hesabından gönderiliyor. Son gönderim: ${new Date(d.lastSent).toLocaleString("tr-TR")}. Kuyrukta bekleyen: ${d.queued}.`
            : `E-posta gönderimi henüz bağlanmadı. Bildirimler sitede görünüyor; e-postalar kuyrukta bekliyor (${d.queued} adet) ve bağlantı kurulunca gönderilecek.`}
      </div>
      {!d.brevo && (<>
        <p className="hint">E-postaların stüdyonun kendi Gmail adresinden gitmesi için, stüdyonun Google hesabıyla bir kez şu kurulumu yapın (yaklaşık 3 dakika):</p>
        <ol className="bk-steps">
          <li><a className="n6-link" href="https://script.google.com/home/projects/create" target="_blank" rel="noopener">script.google.com</a> adresinde stüdyonun Google hesabıyla yeni proje açın.</li>
          <li>Aşağıdaki kodu kopyalayıp editördeki her şeyin yerine yapıştırın ve kaydedin.</li>
          <li>Üstteki fonksiyon listesinden <b>kur</b>'u seçip <b>Çalıştır</b>'a basın, istenen izinleri verin.</li>
          <li>Bu kadar. E-postalar dakikada bir gönderilir; şifre sıfırlama kodları da en geç 1 dakikada ulaşır (Google Workspace günde 1.500, kişisel Gmail 100 alıcıya izin verir).</li>
        </ol>
        <div className="n6-row" style={{ marginBottom: 8 }}>
          <button className="n6-btn sm" onClick={() => copy(scriptCode(d.token), "Kod")}><Icon n="doc" s={14} />Kodu kopyala</button>
          <button className="n6-btn sm ghost" onClick={() => window.confirm("Yeni anahtar oluşturulursa mevcut kurulum çalışmayı durdurur ve kodu yeniden yapıştırmanız gerekir. Devam edilsin mi?") && load(true)}>Anahtarı yenile</button>
        </div>
        <pre className="bk-code">{scriptCode(d.token)}</pre>
      </>)}
    </section>
  );
}

function scriptCode(token: string) {
  return `const API = '${(API || (typeof window !== "undefined" ? window.location.origin : "")).replace(/\/$/, "")}/api/mailq';
const ANAHTAR = '${token}';
const GONDEREN_ADI = 'Studio No:6 Pilates';

function gonder() {
  const r = UrlFetchApp.fetch(API + '?token=' + encodeURIComponent(ANAHTAR), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return;
  const mails = JSON.parse(r.getContentText()).mails || [];
  if (!mails.length) return;
  const results = [];
  mails.forEach(function (m) {
    if (MailApp.getRemainingDailyQuota() < 1) return;
    try { MailApp.sendEmail({ to: m.recipient, subject: m.subject, htmlBody: m.body, name: GONDEREN_ADI }); results.push({ id: m.id, ok: true }); }
    catch (e) { results.push({ id: m.id, ok: false, error: String(e) }); }
  });
  UrlFetchApp.fetch(API, { method: 'post', contentType: 'application/json', payload: JSON.stringify({ token: ANAHTAR, results: results }), muteHttpExceptions: true });
}

function kur() {
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('gonder').timeBased().everyMinutes(1).create();
  gonder();
}`;
}
