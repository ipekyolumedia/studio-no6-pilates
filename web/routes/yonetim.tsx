import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { authHeader, API, path, media, api, Icon, Logo, Msg, type IconName } from "@/components/no6/ui";
import { DAYS } from "@/components/no6/blocks";
import { ApptCalendar, WeekSchedule } from "@/components/no6/studio";
import { AdminCalendar, AdminDash, AdminMembers, AdminRules, CopyEditor, MailSetup, useBk } from "@/components/no6/booking-admin";
import { AdminRequests, NotifBox, ProgressPicker } from "@/components/no6/extras";

export const Route = createFileRoute("/yonetim")({
  head: () => ({ meta: [{ title: "Yönetim Paneli | Studio No:6 Pilates" }, { name: "robots", content: "noindex" }] }),
  component: Admin,
});

type F = { f: string; label: string; type?: "text" | "textarea" | "color" | "image" | "number" | "select" | "certs" | "time"; options?: { v: string | number; l: string }[]; hint?: string };
type Flash = (t: "ok" | "err", s: string) => void;
const ST: Record<string, string> = { pending: "Onay bekliyor", approved: "Onaylandı", cancelled: "İptal" };
const ROLE: Record<string, string> = { member: "Üye", instructor: "Eğitmen", admin: "Yönetici" };
const fmt = (d: string) => d.split("-").reverse().join(".");

const TAB_GROUPS: [string, [string, string, IconName][]][] = [
  ["Randevu sistemi", [["rz_ozet", "Özet", "settings"], ["rz_takvim", "Takvim", "calendar"], ["rz_uyeler", "Üyeler", "users"], ["rz_kural", "Paketler ve kurallar", "layers"], ["rz_talep", "Eğitmen talepleri", "doc"], ["rz_gelisim", "Gelişim tabloları", "heart"]]],
  ["Site içeriği", [["genel", "Genel, açılış ve kayan yazı", "image"], ["sitemetin", "Site metinleri", "edit"], ["hakkimizda", "Hakkımızda", "info"], ["kadro", "Kadromuz", "users"], ["dersler", "Derslerimiz", "layers"], ["online", "Online dersler", "video"], ["program", "Ders programı", "clock"], ["galeri", "Stüdyo görselleri", "image"], ["yorumlar", "Yorumlar", "star"]]],
  ["Hesaplar ve iletişim", [["kullanicilar", "Hesaplar ve eğitmenler", "user"], ["bildirimlerim", "Bildirimlerim", "bell"], ["bildirim", "Bildirim gönder", "bell"], ["giris", "Giriş ayarları", "lock"], ["talepler", "Online ders talepleri", "mail"], ["politika", "Politika sayfaları", "doc"], ["metinler", "Eğitmen sözleşmesi", "doc"], ["eposta", "E-posta", "mail"]]],
];

function Admin() {
  const [d, setD] = useState<any>(null);
  const [tab, setTab] = useState("rz_ozet");
  const { bk, load: loadBk } = useBk();
  const [msg, setMsg] = useState<{ t: "ok" | "err"; s: string } | null>(null);
  const load = useCallback(async () => {
    const r = await api("adminData");
    if (!r.ok) { window.location.href = path("/giris?r=/yonetim"); return; }
    setD(r);
  }, []);
  useEffect(() => { void load(); }, [load]);
  const flash: Flash = (t, s) => { setMsg({ t, s }); window.setTimeout(() => setMsg(null), 3500); };
  if (!d) return <div className="n6" style={{ padding: 40 }}>Yükleniyor</div>;
  const pending = (d.appointments as any[]).filter((a) => a.status === "pending").length;
  const pendingUsers = (d.users as any[]).filter((u) => !u.active).length;
  const catOpts = (rows: any[]) => rows.map((c) => ({ v: c.id, l: c.name }));
  const P = { reload: load, flash };

  return (
    <div className="n6">
      <header className="n6-head solid"><div className="wrap">
        <Link to="/"><Logo /></Link>
        <div className="n6-hr">
          <Link className="n6-login" to="/"><Icon n="arrowl" s={16} /><span className="t">Siteye dön</span></Link>
          <button className="n6-login" style={{ background: "none", cursor: "pointer" }} onClick={async () => { await api("logout"); window.location.href = path("/"); }}><Icon n="logout" s={16} /><span className="t">Çıkış</span></button>
        </div>
      </div></header>
      <div className="n6-dash">
        <aside className="n6-side">
          <div style={{ padding: "6px 12px 14px", color: "#fff" }}><b>Yönetim paneli</b></div>
          {TAB_GROUPS.map(([g, items]) => (
            <div key={g} className="n6-sideg"><span>{g}</span>
              {[...items, ...(g === "Randevu sistemi" && d.appointments.length ? [["randevular", "Eski randevu talepleri", "doc"] as [string, string, IconName]] : [])].map(([k, l, ic]) => (
                <button key={k} aria-selected={tab === k} onClick={() => { setTab(k); window.scrollTo({ top: 0 }); }}><Icon n={ic} s={18} />{l}
                  {k === "randevular" && pending ? <span className="badge">{pending}</span> : null}
                  {k === "kullanicilar" && pendingUsers ? <span className="badge">{pendingUsers}</span> : null}
                  {k === "rz_talep" && bk?.reqWait ? <span className="badge">{bk.reqWait}</span> : null}
                  {k === "rz_uyeler" && bk ? (() => { const n = (bk.members as any[]).filter((m) => m.status.k === "soon" || m.status.k === "late" || m.status.k === "done").length; return n ? <span className="badge">{n}</span> : null; })() : null}
                </button>
              ))}
            </div>
          ))}
        </aside>
        <main className="n6-main">
          <div style={{ position: "sticky", top: 8, zIndex: 95 }}><Msg m={msg} /></div>

          {tab.startsWith("rz_") && !bk && <div className="n6-panelbox">Randevu verileri yükleniyor</div>}
          {tab === "rz_ozet" && bk && (<><h2 className="disp">Özet</h2><p className="hint">Bu haftanın durumu, bugünün dersleri, bitmek üzere olan paketler ve boş yerler.</p><AdminDash bk={bk} reload={loadBk} go={setTab} /></>)}
          {tab === "rz_takvim" && bk && (<><h2 className="disp">Takvim</h2><p className="hint">Bir derse tıklayınca katılımcıları görür, üye ekler, yoklama alır ya da dersi kaldırırsınız. Boş saate tıklayarak ders eklersiniz. Kaldırılan derslerde kayıtlı üyelere ve hocaya e-posta gider.</p><AdminCalendar bk={bk} meId={d.me?.id ?? 0} /></>)}
          {tab === "rz_uyeler" && bk && (<><h2 className="disp">Üyeler</h2><p className="hint">Üye bilgileri, paketler, ödemeler, notlar ve ders geçmişi. "Dosya" ile üyenin tüm bilgilerini açar, güncellersiniz.</p><AdminMembers bk={bk} reload={() => { void loadBk(); void load(); }} flash={flash} /></>)}
          {tab === "rz_kural" && bk && (<><h2 className="disp">Paketler ve kurallar</h2><AdminRules bk={bk} reload={loadBk} flash={flash} /></>)}
          {tab === "rz_talep" && (<><h2 className="disp">Eğitmen talepleri</h2><p className="hint">Eğitmenlerin izin ve yerine hoca talepleri. "Yerine hoca" onaylanınca ders seçilen hocaya geçer; hocaya ve derse kayıtlı üyelere e-posta gider.</p><AdminRequests onChanged={loadBk} /></>)}
          {tab === "rz_gelisim" && (<>
            <h2 className="disp">Gelişim tabloları</h2>
            <p className="hint">Üyelerin ölçümleri. Üye sitede "Gelişimim" sekmesinde kendi grafiklerini görür. Ölçüm verileri sağlık verisi sayılabildiği için yalnızca açık rıza veren üyelere girilebilir; rızayı stüdyoda yazılı aldıysanız üyenin tablosundan işaretleyebilirsiniz.</p>
            <SettingCard {...P} title="Ölçüm alanları" k="progress" data={d.settings.progress} fields={[{ f: "fields", label: "Ölçümler (her satıra bir ölçüm, birim parantez içinde)", type: "textarea", hint: "Örnek: Kilo (kg). Bir satırı silmek eski kayıtları silmez, yalnızca gizler." }, { f: "member_add", label: "Üye kendi ölçümünü girebilsin", type: "select", options: [{ v: "0", l: "Hayır, yalnız eğitmen ve yönetici" }, { v: "1", l: "Evet" }] }, { f: "intro", label: "Üyenin göreceği açıklama", type: "textarea" }]} />
            <div className="n6-box"><h3>Üye seç</h3><ProgressPicker admin /></div>
          </>)}
          {tab === "bildirimlerim" && (<><h2 className="disp">Bildirimlerim</h2><p className="hint">Randevular, iptaller, girişler, talepler ve paket uyarıları.</p><NotifBox /></>)}
          {tab === "giris" && (<>
            <h2 className="disp">Giriş ayarları</h2>
            <p className="hint">Üyeler ve eğitmenler e-posta ve şifreyle ya da Google hesaplarıyla girebilir. Google ile giriş için stüdyonun Google hesabında oluşturulan "OAuth istemci kimliği" buraya yazılır. Boş bırakılırsa Google düğmesi görünmez. Şifre sıfırlama kodları e-postayla gider (E-posta sekmesindeki kurulum gerekir).</p>
            <SettingCard {...P} title="Google ile giriş" k="auth" data={d.settings.auth} fields={[{ f: "google_client_id", label: "Google OAuth istemci kimliği (…apps.googleusercontent.com)" }]} />
          </>)}
          {tab === "sitemetin" && (<><h2 className="disp">Site metinleri</h2><p className="hint">Sitedeki başlıklar, alt başlıklar, açıklamalar, buton ve uyarı yazıları. Bir bölümü açıp metni değiştirin, en alttaki butonla kaydedin. Uyarı ve açıklama alanlarını boş bırakırsanız sitede görünmez. Slogan, Hakkımızda, kayan yazı ve iletişim bilgileri kendi sekmelerindedir.</p><CopyEditor stored={d.settings.copy} reload={load} flash={flash} /></>)}

          {tab === "genel" && (<>
            <h2 className="disp">Genel ayarlar</h2>
            <p className="hint">Sitenin en üstündeki kayan yazı, açılış sloganı, iletişim bilgileri ve bildirim e-postası.</p>
            <SettingCard {...P} title="Kayan yazı" k="marquee" data={d.settings.marquee} fields={[{ f: "text", label: "Kayan yazı metni", type: "textarea" }, { f: "bg", label: "Arka plan rengi", type: "color" }, { f: "color", label: "Yazı rengi", type: "color" }]} preview={(v) => (<div style={{ background: v.bg, color: v.color, padding: "10px 14px", borderRadius: 10, fontSize: 13, overflow: "hidden", whiteSpace: "nowrap" }}>{v.text}</div>)} />
            <SettingCard {...P} title="Açılış: arka plan görseli, slogan ve online ders kutusu" k="hero" data={d.settings.hero} fields={[{ f: "slogan", label: "Slogan" }, { f: "sub", label: "Slogan altı açıklama", type: "textarea" }, { f: "bg", label: "Açılış arka plan görseli (ana sayfanın en üstündeki büyük fotoğraf; yatay ve en az 1600 px genişlik önerilir)", type: "image" }, { f: "online_title", label: "Online ders kutusu başlığı" }, { f: "online_text", label: "Online ders kutusu açıklaması", type: "textarea" }]} />
            <SettingCard {...P} title="İletişim" k="contact" data={d.settings.contact} fields={[{ f: "phone", label: "Telefon (görünen)" }, { f: "whatsapp", label: "WhatsApp numarası (90 ile, boşluksuz)" }, { f: "instagram", label: "Instagram adresi" }, { f: "maps", label: "Konum / Google Haritalar linki" }, { f: "address", label: "Adres" }, { f: "hours", label: "Çalışma saatleri" }, { f: "google_reviews_url", label: "Google yorumları linki" }, { f: "google_rating", label: "Google puanı (ör. 4,9)" }, { f: "google_count", label: "Google yorum sayısı" }]} />
            <SettingCard {...P} title="Randevu ve form e-postaları" k="notify_email" data={d.settings.notify_email} fields={[{ f: "email", label: "Randevu ve online ders formlarının gideceği e-posta" }]} />
            <SettingCard {...P} title="Gerçek Google yorumları (isteğe bağlı)" k="google" data={d.settings.google} fields={[{ f: "place_id", label: "Google Place ID", hint: "GOOGLE_PLACES_API_KEY tanımlıysa yorumlar Google'dan otomatik çekilir (en fazla 5 yorum, 6 saatte bir yenilenir)." }]} />
          </>)}

          {tab === "hakkimizda" && (<>
            <h2 className="disp">Biz kimiz</h2>
            <p className="hint">Biz Kimiz sayfasındaki hakkımızda, misyon ve vizyon yazıları.</p>
            <SettingCard {...P} title="Hakkımızda, misyon, vizyon" k="about" data={d.settings.about} fields={[{ f: "about", label: "Hakkımızda", type: "textarea" }, { f: "mission", label: "Misyon", type: "textarea" }, { f: "vision", label: "Vizyon", type: "textarea" }, { f: "image", label: "Hakkımızda görseli", type: "image" }]} />
          </>)}

          {tab === "kadro" && (<>
            <h2 className="disp">Kadromuz</h2>
            <p className="hint">Önce kategorileri (Eğitmenlerimiz, Diyetisyenlerimiz gibi) düzenleyin, sonra kişileri ekleyin. Her kişiye profil fotoğrafı ve sertifika görselleri eklenebilir.</p>
            <TableEditor {...P} title="Kadro kategorileri" table="staff_categories" rows={d.staffCategories} fields={[{ f: "name", label: "Kategori adı" }, { f: "sort", label: "Sıra", type: "number" }]} />
            <TableEditor {...P} title="Kişiler" table="staff" rows={d.staff} thumb="photo" fields={[{ f: "category_id", label: "Kategori", type: "select", options: catOpts(d.staffCategories) }, { f: "name", label: "Ad Soyad" }, { f: "title", label: "Unvan (ör. Reformer Eğitmeni, Diyetisyen)" }, { f: "bio", label: "Kısa bilgi", type: "textarea" }, { f: "photo", label: "Profil fotoğrafı", type: "image" }, { f: "certificates", label: "Sertifikalar", type: "certs" }, { f: "sort", label: "Sıra", type: "number" }]} />
          </>)}

          {tab === "dersler" && (<>
            <h2 className="disp">Derslerimiz</h2>
            <p className="hint">Ders paketleri. Sitede her paketin üzerine gelindiğinde açıklaması açılır. Adında "Online" geçen paket ana sayfada öne çıkar ve online ders formunda varsayılan seçilir.</p>
            <TableEditor {...P} title="Ders paketleri" table="lesson_categories" rows={d.lessonCategories} thumb="image" fields={[{ f: "name", label: "Paket adı" }, { f: "description", label: "Açıklama (üzerine gelince görünür)", type: "textarea" }, { f: "image", label: "Görsel", type: "image" }, { f: "sort", label: "Sıra", type: "number" }]} />
            {d.lessons.length > 0 && <TableEditor {...P} title="Alt başlıklar (eski)" table="lessons" rows={d.lessons} thumb="image" group={(r) => d.lessonCategories.find((c: any) => c.id === r.category_id)?.name ?? "Kategorisiz"} fields={[{ f: "category_id", label: "Ana ders", type: "select", options: catOpts(d.lessonCategories) }, { f: "name", label: "Alt başlık" }, { f: "description", label: "Açıklama", type: "textarea" }, { f: "image", label: "Görsel", type: "image" }, { f: "sort", label: "Sıra", type: "number" }]} />}
          </>)}

          {tab === "online" && (<>
            <h2 className="disp">Online dersler</h2>
            <SettingCard {...P} title="Online ders sayfası yazıları" k="online" data={d.settings.online} fields={[{ f: "title", label: "Başlık" }, { f: "intro", label: "Giriş yazısı", type: "textarea" }, { f: "details", label: "Açıklamalar (her satır bir madde)", type: "textarea" }]} />
            <TableEditor {...P} title="Kaydırmalı kartlar" table="online_cards" rows={d.onlineCards} thumb="image" fields={[{ f: "title", label: "Başlık" }, { f: "text", label: "Kısa açıklama", type: "textarea" }, { f: "image", label: "Görsel", type: "image" }, { f: "sort", label: "Sıra", type: "number" }]} />
          </>)}

          {tab === "program" && (<>
            <h2 className="disp">Ders programı</h2>
            <div className="n6-box"><h3>Önizleme</h3><WeekSchedule rows={d.schedule} book={false} dark={false} /></div>
            <SettingCard {...P} title="Program başlığı ve arka plan" k="schedule" data={d.settings.schedule} fields={[{ f: "title", label: "Başlık" }, { f: "note", label: "Not", type: "textarea" }, { f: "bg", label: "Arka plan görseli", type: "image" }]} />
            <TableEditor {...P} title="Program satırları" table="schedule" rows={[...d.schedule].sort((a: any, b: any) => DAYS.indexOf(a.day) - DAYS.indexOf(b.day) || String(a.time).localeCompare(String(b.time)))} label={(r) => `${r.day} ${r.time} · ${r.lesson}`} defaults={{ day: "Pazartesi", time: "09:00" }} fields={[{ f: "day", label: "Gün", type: "select", options: DAYS.map((x) => ({ v: x, l: x })) }, { f: "time", label: "Saat", type: "time" }, { f: "lesson", label: "Ders" }, { f: "instructor", label: "Eğitmen (isteğe bağlı)" }, { f: "sort", label: "Sıra", type: "number" }]} />
          </>)}

          {tab === "galeri" && (<>
            <h2 className="disp">Stüdyomuzdan kareler</h2>
            <p className="hint">Görseller ana sayfada açılışın hemen altında, kendi oranlarıyla (dikey ya da yatay) oval bir şerit içinde akar. Tıklanınca büyür.</p>
            <TableEditor {...P} title="Görseller" table="gallery" rows={d.gallery} thumb="image" label={(r) => r.caption || "Görsel"} fields={[{ f: "image", label: "Görsel", type: "image" }, { f: "caption", label: "Açıklama (isteğe bağlı)" }, { f: "sort", label: "Sıra", type: "number" }]} />
          </>)}

          {tab === "yorumlar" && (<>
            <h2 className="disp">Google yorumları</h2>
            <p className="hint">Google Places API anahtarı tanımlıysa gerçek yorumlar otomatik gelir (Genel sekmesinde Place ID girin). Burada Google'daki yorumları elle de ekleyebilirsiniz; lütfen yalnızca gerçek yorumları birebir girin.</p>
            {d.google?.reviews?.length ? <div className="n6-box">Google'dan {d.google.reviews.length} yorum otomatik çekiliyor · Puan {d.google.rating}</div> : null}
            <TableEditor {...P} title="Sitedeki yorumlar" table="reviews" rows={d.reviews} label={(r) => `${r.author} · ${"★".repeat(r.rating || 5)}`} defaults={{ rating: 5 }} fields={[{ f: "author", label: "Yorum sahibi" }, { f: "rating", label: "Puan (1-5)", type: "number" }, { f: "text", label: "Yorum", type: "textarea" }, { f: "date", label: "Tarih (ör. 2 ay önce)" }, { f: "photo", label: "Profil fotoğrafı", type: "image" }, { f: "sort", label: "Sıra", type: "number" }]} />
          </>)}

          {tab === "randevular" && <Appointments {...P} d={d} />}
          {tab === "kullanicilar" && <Users {...P} d={d} />}
          {tab === "bildirim" && <Broadcast {...P} d={d} />}

          {tab === "talepler" && (<>
            <h2 className="disp">Online ders talepleri</h2>
            <p className="hint">Online ders sayfasındaki formdan gelenler. Her talep ayrıca bildirim e-postasına gönderilir.</p>
            <div className="n6-box n6-scroll"><table className="n6-tbl"><thead><tr><th>Tarih</th><th>Ad Soyad</th><th>E-posta</th><th>Telefon</th><th>Mesaj</th><th>Açık rıza</th></tr></thead>
              <tbody>{d.requests.map((r: any) => (<tr key={r.id}><td>{new Date(r.created_at + "Z").toLocaleString("tr-TR")}</td><td>{r.name}</td><td>{r.email}</td><td>{r.phone}</td><td style={{ whiteSpace: "pre-line" }}>{r.message}</td><td>{r.riza ? "Var" : "Yok"}</td></tr>))}</tbody></table>
              {!d.requests.length && <p style={{ color: "var(--muted)" }}>Henüz talep yok.</p>}</div>
          </>)}

          {tab === "politika" && (<>
            <h2 className="disp">Politika sayfaları</h2>
            <p className="hint">Çerez Politikası, Aydınlatma Metni, KVKK Açık Rıza Metni, Online Ders Sözleşmesi gibi sayfalar. Her sayfa sitede kendi adresinde yayınlanır (ipekyolumedia.github.io/studio-no6-pilates/politika/bağlantı-adı) ve istenirse alt bilgide listelenir. Üye olurken ve formlarda gösterilen metinler "aydinlatma-metni" ve "acik-riza-metni" bağlantı adlı sayfalardır; bu iki sayfanın bağlantı adını değiştirmeyin. Metinleri yayına almadan önce bir hukukçuya kontrol ettirmenizi öneririz.</p>
            <TableEditor {...P} title="Sayfalar" table="policies" rows={d.policies ?? []} label={(r) => `${r.title} · /politika/${r.slug}${String(r.footer) === "0" ? " · alt bilgide gizli" : ""}`} defaults={{ footer: 1, sort: (d.policies?.length ?? 0) + 1 }}
              fields={[{ f: "title", label: "Başlık" }, { f: "slug", label: "Bağlantı adı (boş bırakılırsa başlıktan oluşturulur)", hint: "Örnek: online-ders-sozlesmesi" }, { f: "body", label: "Metin", type: "textarea" }, { f: "footer", label: "Alt bilgide göster", type: "select", options: [{ v: 1, l: "Evet" }, { v: 0, l: "Hayır" }] }, { f: "sort", label: "Sıra", type: "number" }]} />
          </>)}

          {tab === "metinler" && (<>
            <h2 className="disp">Eğitmen sözleşmesi</h2>
            <p className="hint">Eğitmenlerin kutucukla onayladığı sözleşme. Değiştirmek önceden onaylanmış sözleşmeleri değiştirmez; her eğitmenin onayladığı metin ayrıca saklanır. Aydınlatma Metni ve KVKK Açık Rıza Metni artık "Politika sayfaları" sekmesinde düzenlenir.</p>
            <SettingCard {...P} title="Sözleşme" k="texts" data={d.settings.texts} fields={[{ f: "contract", label: "Eğitmen hizmet ve gizlilik sözleşmesi", type: "textarea" }]} />
          </>)}

          {tab === "eposta" && (<>
            <h2 className="disp">E-posta</h2>
            <p className="hint">Randevu, iptal, paket ve hesap e-postaları üyelere, eğitmenlere ve yöneticilere otomatik gider. Aşağıda gönderim ayarı ve son 60 e-posta var.</p>
            <MailSetup flash={flash} />
            <div className="n6-box n6-scroll"><table className="n6-tbl"><thead><tr><th>Tarih</th><th>Alıcı</th><th>Konu</th><th>Durum</th></tr></thead>
              <tbody>{d.mails.map((m: any) => (<tr key={m.id}><td>{new Date(m.created_at + "Z").toLocaleString("tr-TR")}</td><td>{m.recipient}</td><td>{m.subject}</td><td>{m.status}</td></tr>))}</tbody></table></div>
          </>)}
        </main>
      </div>
    </div>
  );
}

// Büyük görselleri yüklemeden önce tarayıcıda küçültür (en uzun kenar 2000 px, JPEG).
async function shrink(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 2000 / Math.max(bmp.width, bmp.height));
    if (scale === 1 && file.size < 900_000) return file;
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    for (const q of [0.85, 0.75, 0.65]) {
      const blob: Blob | null = await new Promise((r) => c.toBlob(r, "image/jpeg", q));
      if (blob && blob.size < 1_700_000) return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
    }
  } catch { /* fall back to original */ }
  return file;
}

function ImageField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const upload = async (file: File) => {
    setBusy(true); setErr("");
    const form = new FormData();
    form.append("file", await shrink(file));
    try {
      const r = await fetch(API + "/api/upload", { method: "POST", body: form, headers: authHeader() });
      const j = (await r.json()) as { ok: boolean; url?: string; error?: string };
      if (j.ok && j.url) onChange(j.url); else setErr(j.error ?? "Yüklenemedi");
    } catch { setErr("Yüklenemedi"); }
    setBusy(false);
  };
  return (
    <div className="n6-imgf">
      {value ? <img src={media(value)} alt="" /> : <img alt="" />}
      <div style={{ display: "grid", gap: 6, flex: 1 }}>
        <div className="n6-row">
          <label className="n6-btn ghost" style={{ cursor: "pointer" }}><Icon n="upload" s={16} />{busy ? "Yükleniyor" : "Görsel yükle"}
            <input type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); e.target.value = ""; }} /></label>
          {value && <button type="button" className="n6-btn red" onClick={() => onChange("")}>Kaldır</button>}
        </div>
        {err && <small style={{ color: "#8d3a2b" }}>{err}</small>}
      </div>
    </div>
  );
}

function CertsField({ value, onChange }: { value: { title: string; image: string }[]; onChange: (v: { title: string; image: string }[]) => void }) {
  const list = Array.isArray(value) ? value : [];
  return (
    <div style={{ display: "grid", gap: 10 }}>
      {list.map((c, i) => (
        <div key={i} className="n6-box" style={{ margin: 0, padding: 14, display: "grid", gap: 8 }}>
          <input className="n6-in" placeholder="Sertifika adı" value={c.title} onChange={(e) => onChange(list.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))} />
          <ImageField value={c.image} onChange={(v) => onChange(list.map((x, j) => (j === i ? { ...x, image: v } : x)))} />
          <button type="button" className="n6-btn red" style={{ justifySelf: "start" }} onClick={() => onChange(list.filter((_, j) => j !== i))}><Icon n="trash" s={14} />Sertifikayı sil</button>
        </div>
      ))}
      <button type="button" className="n6-btn ghost" style={{ justifySelf: "start" }} onClick={() => onChange([...list, { title: "", image: "" }])}><Icon n="plus" s={16} />Sertifika ekle</button>
    </div>
  );
}

function Field({ def, value, set }: { def: F; value: any; set: (v: any) => void }) {
  const t = def.type ?? "text";
  let input;
  if (t === "textarea") input = <textarea className="n6-in" rows={5} value={value ?? ""} onChange={(e) => set(e.target.value)} />;
  else if (t === "color") input = (<div className="n6-row"><input type="color" value={value || "#000000"} onChange={(e) => set(e.target.value)} style={{ width: 52, height: 44, border: 0, background: "none" }} /><input className="n6-in" style={{ maxWidth: 160 }} value={value ?? ""} onChange={(e) => set(e.target.value)} /></div>);
  else if (t === "image") input = <ImageField value={value ?? ""} onChange={set} />;
  else if (t === "certs") input = <CertsField value={value} onChange={set} />;
  else if (t === "select") input = (<select className="n6-in" value={value ?? ""} onChange={(e) => set(e.target.value)}><option value="">Seçin</option>{def.options?.map((o) => (<option key={o.v} value={o.v}>{o.l}</option>))}</select>);
  else input = <input className="n6-in" type={t === "number" ? "number" : t === "time" ? "time" : "text"} value={value ?? ""} onChange={(e) => set(e.target.value)} />;
  return (<label style={{ display: "grid", gap: 7, fontSize: 13, fontWeight: 600 }}>{def.label}{input}{def.hint && <small style={{ fontWeight: 400, color: "var(--muted)" }}>{def.hint}</small>}</label>);
}

function SettingCard({ title, k, data, fields, reload, flash, preview }: { title: string; k: string; data: any; fields: F[]; reload: () => Promise<void>; flash: Flash; preview?: (v: any) => React.ReactNode }) {
  const [v, setV] = useState<any>({ ...(data ?? {}) });
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true);
    const r = await api("saveSetting", { key: k, value: v });
    setBusy(false);
    if (r.ok) { flash("ok", `${title} kaydedildi`); void reload(); } else flash("err", r.error ?? "Kaydedilemedi");
  };
  return (
    <div className="n6-box">
      <h3>{title}</h3>
      <div className="n6-form">
        {fields.map((def) => (<Field key={def.f} def={def} value={v[def.f]} set={(x) => setV({ ...v, [def.f]: x })} />))}
        {preview && preview(v)}
        <div><button className="n6-btn" disabled={busy} onClick={save}><Icon n="check" s={16} />{busy ? "Kaydediliyor" : "Kaydet"}</button></div>
      </div>
    </div>
  );
}

function TableEditor({ title, table, rows, fields, reload, flash, thumb, label, defaults, group }: { title: string; table: string; rows: any[]; fields: F[]; reload: () => Promise<void>; flash: Flash; thumb?: string; label?: (r: any) => string; defaults?: Record<string, unknown>; group?: (r: any) => string }) {
  const [open, setOpen] = useState<number | "new" | null>(null);
  const [draft, setDraft] = useState<any>({});
  const [busy, setBusy] = useState(false);
  const start = (r: any | null) => {
    if (r) { setOpen(r.id); setDraft({ ...r }); }
    else { setOpen("new"); setDraft({ ...(defaults ?? {}), sort: rows.length + 1, certificates: [] }); }
  };
  const save = async () => {
    setBusy(true);
    const r = await api("saveRow", { table, row: draft });
    setBusy(false);
    if (r.ok) { flash("ok", "Kaydedildi"); setOpen(null); await reload(); } else flash("err", r.error ?? "Kaydedilemedi");
  };
  const del = async (id: number) => {
    if (!window.confirm("Bu kaydı silmek istediğinize emin misiniz?")) return;
    const r = await api("deleteRow", { table, id });
    if (r.ok) { flash("ok", "Silindi"); setOpen(null); await reload(); } else flash("err", r.error ?? "Silinemedi");
  };
  const form = (
    <div className="n6-form" style={{ marginTop: 14 }}>
      {fields.map((def) => (<Field key={def.f} def={def} value={draft[def.f]} set={(x) => setDraft({ ...draft, [def.f]: x })} />))}
      <div className="n6-row">
        <button className="n6-btn" disabled={busy} onClick={save}><Icon n="check" s={16} />{busy ? "Kaydediliyor" : "Kaydet"}</button>
        <button className="n6-btn ghost" onClick={() => setOpen(null)}>Vazgeç</button>
        {open !== "new" && <button className="n6-btn red" onClick={() => del(draft.id)}><Icon n="trash" s={14} />Sil</button>}
      </div>
    </div>
  );
  let lastGroup = "";
  return (
    <div className="n6-box">
      <div className="n6-row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
        <h3 style={{ margin: 0 }}>{title} <span style={{ color: "var(--muted)", fontWeight: 400 }}>({rows.length})</span></h3>
        <button className="n6-btn" onClick={() => start(null)}><Icon n="plus" s={16} />Yeni ekle</button>
      </div>
      {open === "new" && <div className="n6-item">{form}</div>}
      {rows.map((r) => {
        const g = group ? group(r) : "";
        const head = group && g !== lastGroup ? <div className="mono k" style={{ margin: "14px 0 8px" }}>{g}</div> : null;
        lastGroup = g;
        return (
          <div key={r.id}>
            {head}
            <div className="n6-item">
              <div className="top" onClick={() => (open === r.id ? setOpen(null) : start(r))}>
                <div className="n6-row" style={{ flexWrap: "nowrap", minWidth: 0 }}>
                  {thumb && (r[thumb] ? <img className="n6-thumb" src={media(r[thumb])} alt="" /> : <span className="n6-thumb" />)}
                  <b style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label ? label(r) : r.name ?? r.title ?? `#${r.id}`}</b>
                </div>
                <span className="n6-btn ghost">{open === r.id ? "Kapat" : "Düzenle"}</span>
              </div>
              {open === r.id && form}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Appointments({ d, reload, flash }: { d: any; reload: () => Promise<void>; flash: Flash }) {
  const [filter, setFilter] = useState("pending");
  const instructors = (d.users as any[]).filter((u) => u.role === "instructor" && u.active);
  const rows = (d.appointments as any[]).filter((a) => filter === "all" || a.status === filter);
  const upd = async (a: any, patch: Record<string, unknown>) => {
    let reason = "";
    if (patch.status === "cancelled") {
      const x = window.prompt("İptal nedeni (üyeye ve eğitmene bildirilecek, boş bırakılabilir):", "");
      if (x === null) return;
      reason = x;
    }
    const r = await api("updateAppt", { id: a.id, status: a.status, instructor_id: a.instructor_id, ...patch, reason });
    if (r.ok) { flash("ok", "Randevu güncellendi, ilgili kişilere bildirim gönderildi"); await reload(); } else flash("err", r.error ?? "Güncellenemedi");
  };
  return (<>
    <h2 className="disp">Randevular</h2>
    <p className="hint">Onaylanan randevu üyenin kullanım hakkından 1 ders düşer; iptal edilirse hak iade edilir. Onay ve iptallerde üyeye, eğitmene ve yöneticilere bildirim ve e-posta gider.</p>
    <ApptCalendar
      appts={d.appointments}
      who={(a) => `${a.member_name}${a.member_phone ? " · " + a.member_phone : ""}`}
      actions={(a, close) => (<>
        <select className="n6-in" style={{ minHeight: 40, flex: "1 1 180px" }} value={a.instructor_id ?? ""} onChange={(e) => void upd(a, { instructor_id: e.target.value ? Number(e.target.value) : null })}><option value="">Eğitmen atanmadı</option>{instructors.map((i) => (<option key={i.id} value={i.id}>{i.name}</option>))}</select>
        {a.status !== "approved" && <button className="n6-btn green" onClick={() => { close(); void upd(a, { status: "approved" }); }}>Onayla</button>}
        {a.status !== "cancelled" && <button className="n6-btn red" onClick={() => { close(); void upd(a, { status: "cancelled" }); }}>İptal et</button>}
        <span style={{ flexBasis: "100%", fontSize: 13, color: "var(--muted)" }}>{a.member_email} · Kalan hak: {a.member_credits}</span>
      </>)}
      list={<>
    <div className="n6-tabsh">{[["pending", "Onay bekleyen"], ["approved", "Onaylı"], ["cancelled", "İptal"], ["all", "Tümü"]].map(([k, l]) => (<button key={k} aria-selected={filter === k} onClick={() => setFilter(k)}>{l}</button>))}</div>
      <div className="n6-box n6-scroll">
        <table className="n6-tbl"><thead><tr><th>Tarih</th><th>Üye</th><th>Ders</th><th>Not</th><th>Hak</th><th>Eğitmen</th><th>Durum</th><th>İşlem</th></tr></thead>
          <tbody>{rows.map((a) => (
            <tr key={a.id}>
              <td style={{ whiteSpace: "nowrap" }}>{fmt(a.date)}<br />{a.time}</td>
              <td>{a.member_name}<br /><small style={{ color: "var(--muted)" }}>{a.member_email}<br />{a.member_phone}</small></td>
              <td>{a.lesson}</td>
              <td style={{ maxWidth: 220, whiteSpace: "pre-line" }}>{a.note}</td>
              <td>{a.member_credits}</td>
              <td><select className="n6-in" style={{ minHeight: 38, minWidth: 140 }} value={a.instructor_id ?? ""} onChange={(e) => void upd(a, { instructor_id: e.target.value ? Number(e.target.value) : null })}><option value="">Atanmadı</option>{instructors.map((i) => (<option key={i.id} value={i.id}>{i.name}</option>))}</select></td>
              <td><span className={`n6-st ${a.status}`}>{ST[a.status]}</span></td>
              <td><div className="n6-row" style={{ flexWrap: "nowrap" }}>
                {a.status !== "approved" && <button className="n6-btn green" onClick={() => void upd(a, { status: "approved" })}>Onayla</button>}
                {a.status !== "cancelled" && <button className="n6-btn red" onClick={() => void upd(a, { status: "cancelled" })}>İptal</button>}
              </div></td>
            </tr>
          ))}</tbody></table>
        {!rows.length && <p style={{ color: "var(--muted)" }}>Bu listede randevu yok.</p>}
      </div>
      </>}
    />
  </>);
}

function Users({ d, reload, flash }: { d: any; reload: () => Promise<void>; flash: Flash }) {
  const [filter, setFilter] = useState("all");
  const [edit, setEdit] = useState<Record<number, any>>({});
  const [nu, setNu] = useState({ name: "", email: "", phone: "", password: "", role: "instructor", credits: "0" });
  const rows = (d.users as any[]).filter((u) => filter === "all" || (filter === "pending" ? !u.active : u.role === filter));
  const val = (u: any) => edit[u.id] ?? u;
  const set = (u: any, patch: any) => setEdit({ ...edit, [u.id]: { ...val(u), ...patch } });
  const save = async (u: any) => {
    const r = await api("updateUser", val(u));
    if (r.ok) { flash("ok", `${u.name} güncellendi`); const n = { ...edit }; delete n[u.id]; setEdit(n); await reload(); } else flash("err", r.error ?? "Kaydedilemedi");
  };
  const remove = async (u: any) => {
    if (!window.confirm(`${u.name} hesabı ve randevuları kalıcı olarak silinsin mi?`)) return;
    const r = await api("deleteUser", { id: u.id });
    if (r.ok) { flash("ok", "Hesap silindi"); await reload(); } else flash("err", r.error ?? "Silinemedi");
  };
  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await api("createUser", { ...nu, credits: Number(nu.credits) });
    if (r.ok) { flash("ok", "Hesap oluşturuldu, kişiye e-posta gönderildi"); setNu({ name: "", email: "", phone: "", password: "", role: "instructor", credits: "0" }); await reload(); } else flash("err", r.error ?? "Oluşturulamadı");
  };
  return (<>
    <h2 className="disp">Üyeler ve eğitmenler</h2>
    <p className="hint">Kullanım hakkı (ders sayısı) ve online içerik erişimi tanımlayın, eğitmen başvurularını aktif edin, eğitmen sözleşmelerini PDF olarak indirin.</p>
    <div className="n6-tabsh">{[["all", "Tümü"], ["member", "Üyeler"], ["instructor", "Eğitmenler"], ["admin", "Yöneticiler"], ["pending", "Onay bekleyen"]].map(([k, l]) => (<button key={k} aria-selected={filter === k} onClick={() => setFilter(k)}>{l}</button>))}</div>
    <div className="n6-box n6-scroll">
      <table className="n6-tbl"><thead><tr><th>Kişi</th><th>Rol</th><th>Durum</th><th>Kullanım hakkı</th><th>Online erişim</th><th>Sözleşme</th><th /></tr></thead>
        <tbody>{rows.map((u) => { const v = val(u); return (
          <tr key={u.id}>
            <td><b>{u.name}</b><br /><small style={{ color: "var(--muted)" }}>{u.email}<br />{u.phone}</small></td>
            <td><select className="n6-in" style={{ minHeight: 38 }} value={v.role} onChange={(e) => set(u, { role: e.target.value })}>{Object.entries(ROLE).map(([k, l]) => (<option key={k} value={k}>{l}</option>))}</select></td>
            <td><label className="n6-chk"><input type="checkbox" checked={!!v.active} onChange={(e) => set(u, { active: e.target.checked ? 1 : 0 })} />{v.active ? "Aktif" : "Pasif"}</label></td>
            <td><input className="n6-in" style={{ minHeight: 38, width: 90 }} type="number" min={0} value={v.credits} onChange={(e) => set(u, { credits: Number(e.target.value) })} /></td>
            <td><label className="n6-chk"><input type="checkbox" checked={!!v.online_access} onChange={(e) => set(u, { online_access: e.target.checked ? 1 : 0 })} />Var</label></td>
            <td>{u.contract_at ? <a className="n6-btn ghost" href={path(`/sozlesme?id=${u.id}`)} target="_blank" rel="noopener"><Icon n="doc" s={14} />PDF</a> : u.role === "instructor" ? <small style={{ color: "#8a5b00" }}>Onay bekliyor</small> : "-"}</td>
            <td><div className="n6-row" style={{ flexWrap: "nowrap" }}><button className="n6-btn" disabled={!edit[u.id]} onClick={() => void save(u)}>Kaydet</button><button className="n6-btn red" onClick={() => void remove(u)}><Icon n="trash" s={14} /></button></div></td>
          </tr>
        ); })}</tbody></table>
      {!rows.length && <p style={{ color: "var(--muted)" }}>Kayıt yok.</p>}
    </div>
    <form className="n6-box n6-form" onSubmit={create}>
      <h3>Yeni hesap oluştur (eğitmen veya üye)</h3>
      <div className="n6-two">
        <label>Ad Soyad<input className="n6-in" required value={nu.name} onChange={(e) => setNu({ ...nu, name: e.target.value })} /></label>
        <label>E-posta<input className="n6-in" type="email" required value={nu.email} onChange={(e) => setNu({ ...nu, email: e.target.value })} /></label>
        <label>Telefon<input className="n6-in" value={nu.phone} onChange={(e) => setNu({ ...nu, phone: e.target.value })} /></label>
        <label>Geçici şifre (en az 8 karakter)<input className="n6-in" required minLength={8} value={nu.password} onChange={(e) => setNu({ ...nu, password: e.target.value })} /></label>
        <label>Rol<select className="n6-in" value={nu.role} onChange={(e) => setNu({ ...nu, role: e.target.value })}><option value="instructor">Eğitmen</option><option value="member">Üye</option><option value="admin">Yönetici</option></select></label>
        <label>Kullanım hakkı (ders)<input className="n6-in" type="number" min={0} value={nu.credits} onChange={(e) => setNu({ ...nu, credits: e.target.value })} /></label>
      </div>
      <p style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}>Eğitmen ilk girişinde sözleşmeyi kutucukla onaylar; onay kaydı ve PDF buradan indirilebilir.</p>
      <div><button className="n6-btn"><Icon n="plus" s={16} />Hesap oluştur</button></div>
    </form>
  </>);
}

function Broadcast({ d, flash }: { d: any; reload: () => Promise<void>; flash: Flash }) {
  const [f, setF] = useState({ target: "members", date: "", title: "", body: "", email: true });
  const [busy, setBusy] = useState(false);
  const send = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    const r = await api<{ count: number }>("broadcast", f);
    setBusy(false);
    if (r.ok) { flash("ok", `${r.count} kişiye bildirim gönderildi`); setF({ ...f, title: "", body: "" }); } else flash("err", r.error ?? "Gönderilemedi");
  };
  return (<>
    <h2 className="disp">Bildirim gönder</h2>
    <p className="hint">Ders iptali, saat değişikliği veya duyuru. Bildirim kişinin hesabına düşer, istenirse e-posta olarak da gider.</p>
    <form className="n6-box n6-form" onSubmit={send}>
      <label>Kime<select className="n6-in" value={f.target} onChange={(e) => setF({ ...f, target: e.target.value })}>
        <option value="members">Tüm üyeler</option><option value="instructors">Tüm eğitmenler</option><option value="all">Herkes</option>
        <option value="date">Belirli bir günün randevusu olanlar (ders iptali)</option>
        <optgroup label="Tek kişi">{(d.users as any[]).map((u) => (<option key={u.id} value={u.id}>{u.name} · {ROLE[u.role]}</option>))}</optgroup>
      </select></label>
      {f.target === "date" && <label>Gün<input className="n6-in" type="date" required value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></label>}
      <label>Başlık<input className="n6-in" required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="ör. 24 Aralık akşam dersleri iptal" /></label>
      <label>Mesaj<textarea className="n6-in" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></label>
      <label className="n6-chk"><input type="checkbox" checked={f.email} onChange={(e) => setF({ ...f, email: e.target.checked })} />E-posta olarak da gönder</label>
      <div><button className="n6-btn" disabled={busy}><Icon n="bell" s={16} />{busy ? "Gönderiliyor" : "Gönder"}</button></div>
    </form>
  </>);
}
