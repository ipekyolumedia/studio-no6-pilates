import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { path, media, fetchSite, api, Header, Icon, Marquee, Modal, Msg, siteHead, type IconName, type SiteData } from "@/components/no6/ui";
import { ApptCalendar, Packages, WeekSchedule } from "@/components/no6/studio";

export const Route = createFileRoute("/hesabim")({
  loader: () => fetchSite(),
  head: () => siteHead("Hesabım", "/hesabim"),
  component: Account,
});

const ST: Record<string, string> = { pending: "Onay bekliyor", approved: "Onaylandı", cancelled: "İptal" };
const fmt = (d: string) => d.split("-").reverse().join(".");

function Account() {
  const site = Route.useLoaderData() as SiteData;
  const s = site.settings as Record<string, any>;
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState("randevu");
  const [msg, setMsg] = useState<{ t: "ok" | "err"; s: string } | null>(null);
  const [agree, setAgree] = useState(false);
  const [showC, setShowC] = useState(false);
  const load = useCallback(async () => {
    const r = await api("myData");
    if (!r.ok) { window.location.href = path("/giris?r=/hesabim"); return; }
    setData(r);
    if (r.user.role === "admin") window.location.href = path("/yonetim");
    if (r.user.role === "instructor") setTab((t) => (t === "randevu" ? "dersler" : t));
  }, []);
  useEffect(() => { void load(); }, [load]);
  if (!data) return (<div className="n6"><Marquee m={s.marquee} /><Header solid /><div className="wrap" style={{ padding: 60 }}>Yükleniyor</div></div>);
  const u = data.user;
  const isIns = u.role === "instructor";
  const unread = (data.notifications as any[]).filter((n) => !n.read).length;
  const tabs: [string, string, IconName, number?][] = isIns
    ? [["dersler", "Derslerim", "calendar"], ["icerik", "Ders içerikleri", "layers"], ["program", "Ders programı", "clock"], ["online", "Online içerik", "video"], ["bildirim", "Bildirimler", "bell", unread], ["sozlesme", "Sözleşmem", "doc"]]
    : [["randevu", "Randevularım", "calendar"], ["program", "Ders programı", "clock"], ["bildirim", "Bildirimler", "bell", unread], ...(data.online ? [["online", "Online içerik", "video"] as [string, string, IconName]] : [])];

  const logout = async () => { await api("logout"); window.location.href = path("/"); };
  const cancel = async (id: number) => {
    if (!window.confirm("Randevuyu iptal etmek istiyor musunuz?")) return;
    const r = await api("cancelMine", { id });
    setMsg(r.ok ? { t: "ok", s: "Randevu iptal edildi, stüdyoya bildirim gönderildi." } : { t: "err", s: r.error ?? "İptal edilemedi" });
    void load();
  };
  const readAll = async () => { await api("markRead"); void load(); };
  const accept = async () => {
    const r = await api("acceptContract", { contract: agree });
    setMsg(r.ok ? { t: "ok", s: "Sözleşme onaylandı." } : { t: "err", s: r.error ?? "Onaylanamadı" });
    void load();
  };

  return (
    <div className="n6">
      <Marquee m={s.marquee} />
      <Header solid />
      <div className="n6-dash">
        <aside className="n6-side">
          <div style={{ padding: "6px 12px 14px", color: "#fff" }}><b>{u.name}</b><br /><small style={{ color: "rgba(255,255,255,.55)" }}>{isIns ? "Eğitmen" : "Üye"} · {u.email}</small></div>
          {tabs.map(([k, l, ic, b]) => (<button key={k} aria-selected={tab === k} onClick={() => { setTab(k); setMsg(null); if (k === "bildirim") void readAll(); }}><Icon n={ic} s={18} />{l}{b ? <span className="badge">{b}</span> : null}</button>))}
          <button onClick={logout}><Icon n="logout" s={18} />Çıkış yap</button>
        </aside>
        <main className="n6-main">
          <Msg m={msg} />
          {isIns && !u.contract_at && (
            <div className="n6-box" style={{ borderColor: "var(--terra)" }}>
              <h3>Eğitmen sözleşmesini onaylayın</h3>
              <label className="n6-chk"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /><span><button type="button" className="n6-link" onClick={() => setShowC(true)}>Eğitmen Hizmet ve Gizlilik Sözleşmesi</button>'ni okudum, kabul ediyorum.</span></label>
              <div style={{ marginTop: 12 }}><button className="n6-btn" onClick={accept}>Onayla</button></div>
            </div>
          )}

          {tab === "randevu" && (<>
            <h2 className="disp">Randevularım</h2>
            <p className="hint">Kalan kullanım hakkınız: <b>{u.credits} ders</b>. Onaylanan her randevu bir hak kullanır; iptal edilen randevunun hakkı iade edilir.</p>
            <div className="n6-row" style={{ marginBottom: 16 }}><Link className="n6-btn" to="/randevu"><Icon n="plus" s={16} />Yeni randevu</Link></div>
            <ApptCalendar
              appts={data.appointments}
              actions={(a, close) => (a.status !== "cancelled" && a.date >= new Date().toISOString().slice(0, 10) ? <button className="n6-btn red" onClick={() => { close(); void cancel(a.id); }}>Randevuyu iptal et</button> : <span className="hint" style={{ margin: 0 }}>Bu randevu için işlem yok.</span>)}
              list={
                <div className="n6-box n6-scroll">
                  {data.appointments.length ? (
                    <table className="n6-tbl"><thead><tr><th>Tarih</th><th>Saat</th><th>Ders</th><th>Eğitmen</th><th>Durum</th><th /></tr></thead>
                      <tbody>{data.appointments.map((a: any) => (
                        <tr key={a.id}><td>{fmt(a.date)}</td><td>{a.time}</td><td>{a.lesson}</td><td>{a.instructor_name ?? "-"}</td><td><span className={`n6-st ${a.status}`}>{ST[a.status]}</span></td>
                          <td>{a.status !== "cancelled" && a.date >= new Date().toISOString().slice(0, 10) ? <button className="n6-btn red" onClick={() => cancel(a.id)}>İptal et</button> : null}</td></tr>
                      ))}</tbody></table>
                  ) : <p style={{ margin: 0, color: "var(--muted)" }}>Henüz randevunuz yok.</p>}
                </div>
              }
            />
          </>)}

          {tab === "dersler" && (<>
            <h2 className="disp">Derslerim</h2>
            <p className="hint">Size atanan dersler. İptal ve değişikliklerde e-posta ve bildirim alırsınız.</p>
            <ApptCalendar
              appts={data.teaching ?? []}
              who={(a) => `${a.member_name}${a.member_phone ? " · " + a.member_phone : ""}`}
              list={
                <div className="n6-box n6-scroll">
                  {data.teaching?.length ? (
                    <table className="n6-tbl"><thead><tr><th>Tarih</th><th>Saat</th><th>Ders</th><th>Üye</th><th>Durum</th></tr></thead>
                      <tbody>{data.teaching.map((a: any) => (<tr key={a.id}><td>{fmt(a.date)}</td><td>{a.time}</td><td>{a.lesson}</td><td>{a.member_name}</td><td><span className={`n6-st ${a.status}`}>{ST[a.status]}</span></td></tr>))}</tbody></table>
                  ) : <p style={{ margin: 0, color: "var(--muted)" }}>Size atanmış ders yok.</p>}
                </div>
              }
            />
          </>)}

          {tab === "icerik" && (<><h2 className="disp">Ders içerikleri</h2><p className="hint">Stüdyonun ders paketleri ve açıklamaları.</p><Packages site={site} title={false} /></>)}

          {tab === "program" && (<>
            <h2 className="disp">Ders programı</h2>
            <WeekSchedule rows={site.schedule as any[]} book={!isIns} dark={false} />
          </>)}

          {tab === "online" && data.online && (<>
            <h2 className="disp">{data.online.settings?.title ?? "Online içerik"}</h2>
            <p className="hint">{data.online.settings?.intro}</p>
            <div className="n6-lcards">{data.online.cards.map((c: any) => (<article className="n6-lcard" key={c.id}>{c.image && <img src={media(c.image)} alt={c.title} />}<div><h3 className="disp">{c.title}</h3><p>{c.text}</p></div></article>))}</div>
            <div className="n6-box" style={{ marginTop: 16, whiteSpace: "pre-line", lineHeight: 1.7 }}>{data.online.settings?.details}</div>
          </>)}

          {tab === "bildirim" && (<>
            <h2 className="disp">Bildirimler</h2>
            <p className="hint">Ders iptalleri, onaylar ve stüdyo duyuruları.</p>
            {data.notifications.length ? data.notifications.map((n: any) => (
              <div key={n.id} className={`n6-notif${n.read ? "" : " unread"}`}><b>{n.title}</b><div style={{ lineHeight: 1.55 }}>{n.body}</div><small>{new Date(n.created_at + "Z").toLocaleString("tr-TR")}</small></div>
            )) : <p style={{ color: "var(--muted)" }}>Bildiriminiz yok.</p>}
          </>)}

          {tab === "sozlesme" && (<>
            <h2 className="disp">Sözleşmem</h2>
            {u.contract_at ? (<div className="n6-box"><p style={{ marginTop: 0 }}>Sözleşmeyi {new Date(u.contract_at).toLocaleString("tr-TR")} tarihinde elektronik ortamda onayladınız.</p><a className="n6-btn" href={path(`/sozlesme?id=${u.id}`)} target="_blank" rel="noopener"><Icon n="doc" s={16} />Görüntüle / PDF indir</a></div>)
              : <p className="hint">Sözleşme henüz onaylanmadı.</p>}
          </>)}
        </main>
      </div>
      {showC && <Modal title="Eğitmen Hizmet ve Gizlilik Sözleşmesi" onClose={() => setShowC(false)}>{s.texts?.contract}</Modal>}
    </div>
  );
}
