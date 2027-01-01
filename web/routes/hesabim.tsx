import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { path, media, fetchSite, api, Header, Icon, Marquee, Modal, Msg, siteHead, type IconName, type SiteData } from "@/components/no6/ui";
import { Packages, WeekSchedule } from "@/components/no6/studio";
import { InsLessons, MemberBookings, ProfileForm, WeekGrid } from "@/components/no6/booking";
import { InsRequests, InsStats, NotifBox, PasswordForm, Progress, ProgressPicker } from "@/components/no6/extras";

export const Route = createFileRoute("/hesabim")({
  loader: () => fetchSite(),
  head: () => siteHead("Hesabım", "/hesabim"),
  component: Account,
});


function Account() {
  const site = Route.useLoaderData() as SiteData;
  const s = site.settings as Record<string, any>;
  const [data, setData] = useState<any>(null);
  const [tab, setTab] = useState("randevu");
  const [msg, setMsg] = useState<{ t: "ok" | "err"; s: string } | null>(null);
  const [agree, setAgree] = useState(false);
  const [showC, setShowC] = useState(false);
  const [unreadN, setUnreadN] = useState<number | null>(null);
  const load = useCallback(async () => {
    const r = await api("myData");
    if (!r.ok) { window.location.href = path("/giris?r=/hesabim"); return; }
    setData(r);
    if (r.user.role === "admin") window.location.href = path("/yonetim");
    if (r.user.role === "instructor") setTab((t) => (t === "randevu" ? "takvim" : t));
  }, []);
  useEffect(() => { void load(); }, [load]);
  if (!data) return (<div className="n6"><Marquee m={s.marquee} /><Header solid /><div className="wrap" style={{ padding: 60 }}>Yükleniyor</div></div>);
  const u = data.user;
  const isIns = u.role === "instructor";
  const unread = unreadN ?? (data.notifications as any[]).filter((n) => !n.read).length;
  const tabs: [string, string, IconName, number?][] = isIns
    ? [["takvim", "Takvim", "calendar"], ["dersler", "Derslerim", "check"], ["talep", "İzin ve talepler", "doc"], ["puan", "Değerlendirmelerim", "star"], ["gelisim", "Üye gelişimi", "heart"], ["icerik", "Ders içerikleri", "layers"], ["program", "Ders programı", "clock"], ["online", "Online içerik", "video"], ["bildirim", "Bildirimler", "bell", unread], ["sozlesme", "Sözleşmem", "doc"], ["profil", "Profil", "user"]]
    : [["randevu", "Randevularım", "calendar"], ["gelisim", "Gelişimim", "heart"], ["program", "Ders programı", "clock"], ["bildirim", "Bildirimler", "bell", unread], ...(data.online ? [["online", "Online içerik", "video"] as [string, string, IconName]] : []), ["profil", "Profil", "user"]];

  const logout = async () => { await api("logout"); window.location.href = path("/"); };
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
          {tabs.map(([k, l, ic, b]) => (<button key={k} aria-selected={tab === k} onClick={() => { setTab(k); setMsg(null); }}><Icon n={ic} s={18} />{l}{b ? <span className="badge">{b}</span> : null}</button>))}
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
            <div className="n6-sh" style={{ marginBottom: 14 }}><h2 className="disp" style={{ margin: 0 }}>Randevularım</h2><Link className="n6-btn" to="/randevu"><Icon n="plus" s={16} />Yer ayır</Link></div>
            <MemberBookings />
          </>)}

          {tab === "takvim" && (<>
            <h2 className="disp">Takvim</h2>
            <p className="hint">Derslerini takvime ekle; bir derse tıklayınca katılımcıları görür, ders geçtikten sonra yoklama alırsın. Boş bir saate tıklayarak da ders ekleyebilirsin.</p>
            <WeekGrid role="instructor" meId={u.id} lessons={site.lessonCategories as any[]} instructors={[{ id: u.id, name: u.name, role: "instructor", active: 1 }]} />
          </>)}

          {tab === "dersler" && (<>
            <h2 className="disp">Derslerim</h2>
            <p className="hint">Bu haftaki derslerin, yoklama bekleyenler ve önümüzdeki iki hafta. Yeni randevu ve iptallerde e-posta ve bildirim alırsın.</p>
            <InsLessons role="instructor" />
          </>)}

          {tab === "profil" && (<><h2 className="disp">Profil</h2><ProfileForm user={u} onSaved={load} /><div style={{ height: 16 }} /><PasswordForm user={u} /></>)}

          {tab === "gelisim" && !isIns && (<><h2 className="disp">Gelişimim</h2><Progress /></>)}
          {tab === "gelisim" && isIns && (<><h2 className="disp">Üye gelişimi</h2><p className="hint">Derslerine kayıtlı üyelerin ölçümlerini buradan girersin. Ölçüm girilebilmesi için üyenin açık rıza vermiş olması gerekir.</p><ProgressPicker /></>)}
          {tab === "talep" && (<><h2 className="disp">İzin ve talepler</h2><p className="hint">İzin günlerini ya da bir dersine yerine hoca talebini yöneticiye iletirsin; sonuç e-posta ve bildirimle gelir.</p><InsRequests /></>)}
          {tab === "puan" && (<><h2 className="disp">Değerlendirmelerim</h2><p className="hint">Üyelerin ders sonrası verdiği puanlar ve yorumlar.</p><InsStats /></>)}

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
            <p className="hint">Randevular, iptaller, girişler ve stüdyo duyuruları. Okunmamış bildirime dokununca okundu sayılır.</p>
            <NotifBox onCount={setUnreadN} />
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
