/**
 * Sitedeki sabit metinler. Yönetim panelindeki "Site metinleri" sekmesinden değiştirilir.
 * Panelde boş bırakılan bir metin sitede gizlenir (uyarı ve açıklama yazıları için).
 */
export type CopyField = { k: string; label: string; def: string; long?: boolean; hint?: string };
export type CopyGroup = { id: string; title: string; fields: CopyField[] };

export const COPY_GROUPS: CopyGroup[] = [
  {
    id: "menu", title: "Üst menü ve alt bilgi", fields: [
      { k: "nav_home", label: "Menü: ana sayfa", def: "Ana Sayfa" },
      { k: "nav_about", label: "Menü: biz kimiz", def: "Biz Kimiz" },
      { k: "nav_online", label: "Menü: online dersler", def: "Online Dersler" },
      { k: "nav_booking", label: "Menü: randevu", def: "Randevu" },
      { k: "btn_book", label: "Randevu butonu", def: "Randevu Al" },
      { k: "btn_login", label: "Giriş butonu", def: "Giriş" },
      { k: "btn_account", label: "Hesap butonu (giriş yapılmışken)", def: "Hesabım" },
      { k: "foot_login", label: "Alt bilgi: üye girişi bağlantısı", def: "Üye Girişi" },
      { k: "wa_default", label: "WhatsApp hazır mesajı", def: "Merhaba Studio No:6 Pilates, bilgi almak istiyorum." },
    ],
  },
  {
    id: "home", title: "Ana sayfa: açılış", fields: [
      { k: "home_tag", label: "Saat etiketinin yanındaki yazı", def: "İncek, Çankaya" },
      { k: "home_cta1", label: "1. buton", def: "Biz Kimiz" },
      { k: "home_cta2", label: "2. buton", def: "Ders paketlerimiz" },
      { k: "home_social", label: "Sosyal medya etiketi", def: "Bize ulaş" },
    ],
  },
  {
    id: "online", title: "Ana sayfa: online ders kutusu", fields: [
      { k: "oq_k", label: "Bölüm etiketi", def: "Online ders" },
      { k: "oq_live", label: "Canlı etiketi", def: "Canlı · İnteraktif" },
      { k: "oq_name", label: "Ad alanı", def: "Adınız Soyadınız" },
      { k: "oq_lesson", label: "Ders alanı", def: "Hangi ders?" },
      { k: "oq_btn", label: "Gönder butonu", def: "WhatsApp'tan gönder" },
      { k: "oq_mail", label: "E-posta bağlantısı", def: "E-posta ile bilgi al" },
      { k: "oq_member", label: "Üye bağlantısı", def: "Üye girişiyle randevu" },
      { k: "oq_msg", label: "WhatsApp mesajının girişi", def: "Merhaba Studio No:6 Pilates, online ders hakkında bilgi almak istiyorum.", long: true },
      { k: "oq_note", label: "Kutunun altındaki uyarı", def: "", long: true, hint: "Boş bırakılırsa görünmez" },
    ],
  },
  {
    id: "reviews", title: "Ana sayfa: Google yorumları", fields: [
      { k: "rv_k", label: "Bölüm etiketi", def: "Google yorumları" },
      { k: "rv_title", label: "Başlık", def: "Üyelerimiz ne diyor?" },
      { k: "rv_more", label: "Tüm yorumlar butonu", def: "Google'da daha fazla yorum gör" },
    ],
  },
  {
    id: "gallery", title: "Ana sayfa: stüdyo görselleri", fields: [
      { k: "gal_k", label: "Bölüm etiketi", def: "Stüdyomuzdan kareler" },
      { k: "gal_title", label: "Başlık", def: "Aydınlık, sakin ve tam donanımlı." },
      { k: "gal_note", label: "Açıklama", def: "İmleci şeridin sağına ya da soluna götür, kareler o yöne aksın. Büyütmek için dokun.", long: true, hint: "Boş bırakılırsa görünmez" },
    ],
  },
  {
    id: "packages", title: "Ders paketleri (Sana uygun dersi seç)", fields: [
      { k: "pk_k", label: "Bölüm etiketi", def: "Ders paketlerimiz" },
      { k: "pk_title", label: "Başlık", def: "Sana uygun dersi seç." },
      { k: "pk_note", label: "Başlığın altındaki uyarı / açıklama", def: "", long: true, hint: "Boş bırakılırsa görünmez" },
      { k: "pk_hover", label: "Görselin üzerine gelince çıkan yazı", def: "Dersi incele" },
      { k: "pk_featured", label: "Öne çıkan etiketi", def: "Öne çıkan" },
      { k: "pk_book", label: "Ders detayındaki buton", def: "Randevu al" },
      { k: "pk_detail_note", label: "Ders detayındaki uyarı", def: "", long: true, hint: "Boş bırakılırsa görünmez" },
      { k: "pk_btn_top", label: "Başlığın yanındaki buton", def: "Randevu al" },
    ],
  },
  {
    id: "program", title: "Ana sayfa: haftalık program ve iletişim", fields: [
      { k: "pr_k", label: "Program etiketi", def: "Haftalık program" },
      { k: "pr_btn", label: "Program butonu", def: "Randevu Al" },
      { k: "pr_slot_btn", label: "Ders satırındaki buton", def: "Randevu al" },
      { k: "ct_address", label: "İletişim: adres etiketi", def: "Adres" },
      { k: "ct_wa", label: "İletişim: WhatsApp etiketi", def: "WhatsApp ve telefon" },
      { k: "ct_ig", label: "İletişim: Instagram etiketi", def: "Instagram" },
      { k: "ct_hours", label: "İletişim: saat etiketi", def: "Çalışma saatleri" },
      { k: "ct_dir", label: "Harita butonu", def: "Yol tarifi al" },
    ],
  },
  {
    id: "about", title: "Biz Kimiz sayfası", fields: [
      { k: "ab_k", label: "Sayfa etiketi", def: "Biz kimiz" },
      { k: "ab_lead", label: "Sayfa açıklaması", def: "Hakkımızda, misyonumuz ve vizyonumuz, kadromuz ve derslerimiz.", long: true },
      { k: "ab_tab1", label: "Sekme 1", def: "Hakkımızda" },
      { k: "ab_tab2", label: "Sekme 2", def: "Misyon ve Vizyon" },
      { k: "ab_tab3", label: "Sekme 3", def: "Kadromuz" },
      { k: "ab_tab4", label: "Sekme 4", def: "Derslerimiz" },
      { k: "ab_about_k", label: "Hakkımızda etiketi", def: "Hakkımızda" },
      { k: "ab_about_title", label: "Hakkımızda başlığı", def: "Merkezden başlayan hareket." },
      { k: "ab_mis_k", label: "Misyon etiketi", def: "Misyonumuz" },
      { k: "ab_mis_title", label: "Misyon başlığı", def: "Doğru hareket, güvenli ilerleme." },
      { k: "ab_vis_k", label: "Vizyon etiketi", def: "Vizyonumuz" },
      { k: "ab_vis_title", label: "Vizyon başlığı", def: "Pilatesin güvenilir adresi." },
      { k: "ab_team_k", label: "Kadro etiketi", def: "Kadromuz" },
      { k: "ab_team_title", label: "Kadro başlığı", def: "Uzman ekibimizle tanışın." },
      { k: "ab_team_empty", label: "Kadro boşken görünen yazı", def: "Bu kategoride kadro bilgisi yakında eklenecek." },
      { k: "ab_les_k", label: "Dersler etiketi", def: "Ders paketlerimiz" },
      { k: "ab_les_title", label: "Dersler başlığı", def: "Reformer, Cadillac, Chair ve daha fazlası." },
      { k: "ab_les_note", label: "Dersler açıklaması", def: "", long: true, hint: "Boş bırakılırsa görünmez" },
    ],
  },
  {
    id: "onlinepage", title: "Online Dersler sayfası", fields: [
      { k: "on_k", label: "Sayfa etiketi", def: "Online dersler" },
      { k: "on_swipe", label: "Kartların üstündeki yazı", def: "Kaydırarak keşfet" },
      { k: "on_how_k", label: "Detay etiketi", def: "Nasıl işliyor" },
      { k: "on_how_title", label: "Detay başlığı", def: "Online derslerimiz hakkında" },
      { k: "on_form_title", label: "Form başlığı", def: "Bilgi al" },
      { k: "on_form_ph", label: "Mesaj alanı ipucu", def: "Seviyeniz, hedefiniz, uygun olduğunuz saatler" },
      { k: "on_form_btn", label: "Form butonu", def: "Talebimi Gönder" },
      { k: "on_form_ok", label: "Gönderim sonrası mesaj", def: "Talebiniz alındı. Ekibimiz en kısa sürede size dönüş yapacak.", long: true },
    ],
  },
  {
    id: "login", title: "Giriş / üye ol sayfası", fields: [
      { k: "gi_k", label: "Etiket", def: "Üyelik" },
      { k: "gi_title", label: "Başlık", def: "Yerini ayırt, ilerlemeni takip et." },
      { k: "gi_text", label: "Açıklama", def: "Üye olduktan sonra web sitemizden randevu oluşturabilir, ders iptali ve değişikliklerinden anında haberdar olabilirsin.", long: true },
      { k: "gi_loc", label: "Alt yazı", def: "İncek · Çankaya / Ankara" },
      { k: "gi_tab_login", label: "Giriş sekmesi", def: "Üye Girişi" },
      { k: "gi_tab_reg", label: "Kayıt sekmesi", def: "Üye Ol" },
      { k: "gi_staff", label: "Yönetici/eğitmen bağlantısı", def: "Yönetici ve eğitmen girişi" },
    ],
  },
  {
    id: "booking", title: "Randevu sayfası", fields: [
      { k: "bk_k", label: "Etiket", def: "Randevu" },
      { k: "bk_title", label: "Başlık", def: "Takvimden yerini ayır" },
      { k: "bk_lead", label: "Açıklama", def: "Günü seç, uygun dersi bul, yerini ayır. Randevun hocana ve stüdyoya anında bildirilir; iptal ve değişikliklerden e-posta ile haberdar olursun.", long: true },
      { k: "bk_rules", label: "İptal kuralı uyarısı", def: "Dersten en az {saat} saat önce iptal edersen ders hakkın paketine geri yüklenir.", long: true, hint: "{saat} yerine ayarlardaki saat yazılır. Boş bırakılırsa görünmez." },
      { k: "bk_guest", label: "Giriş yapmamış ziyaretçi uyarısı", def: "Yer ayırmak için üye girişi yap. Hesabın yoksa birkaç saniyede üye olabilirsin.", long: true },
      { k: "bk_nopkg", label: "Paketi olmayan üye uyarısı", def: "Henüz paketin tanımlanmadı. Stüdyomuz paketini tanımlayınca takvimden yer ayırabilirsin.", long: true },
      { k: "bk_empty", label: "Ders olmayan gün yazısı", def: "Bu gün için planlı ders yok." },
      { k: "bk_btn", label: "Yer ayırma butonu", def: "Yerimi ayır" },
      { k: "bk_ok", label: "Yer ayrıldı mesajı", def: "Yerin ayrıldı. Hocana ve stüdyoya bildirildi." },
    ],
  },
  {
    id: "member", title: "Üye paneli: sabit rezervasyon ve gelişim tablosu", fields: [
      { k: "fx_intro", label: "Sabit rezervasyon açıklaması", def: "Her hafta aynı gün ve saatteki derse otomatik yer ayrılsın. Takvimde uygun ders açıldığında paketinden 1 ders düşülerek yerin ayrılır; dolu derslerde bekleme listesine alınırsın. İstemediğin haftayı Randevularım'dan iptal edebilirsin.", long: true },
      { k: "pg_consent_intro", label: "Gelişim tablosu: rıza açıklaması", def: "Gelişim tablosunda kilo, vücut ölçüleri, yağ oranı ve esneklik gibi ölçümlerin saklanır ve zaman içindeki değişimini görürsün. Bu veriler sağlık verisi sayılabildiği için yalnızca açık rızanla kaydedilir. Rıza vermek isteğe bağlıdır; vermesen de derslere katılabilirsin. Rızanı istediğin zaman geri alabilirsin; bu durumda ölçümlerin silinir.", long: true },
      { k: "pg_consent", label: "Gelişim tablosu: rıza kutusu", def: "Vücut ölçümlerimin (kilo, ölçüler, yağ oranı, esneklik vb.) gelişimimi takip etmek amacıyla Studio No:6 Pilates tarafından kaydedilmesine ve eğitmenlerimin görmesine açık rıza veriyorum.", long: true },
    ],
  },
  {
    id: "cookie", title: "Çerez bildirimi ve onay kutuları", fields: [
      { k: "ck_title", label: "Çerez bildirimi başlığı", def: "Çerezler ve gizliliğin" },
      { k: "ck_text", label: "Çerez bildirimi metni", def: "Yalnızca gerekli çerezleri kullanıyoruz. Harita için izin verirsen Google çerez kurabilir ve verilerin yurt dışına (ABD) aktarılabilir.", long: true },
      { k: "ck_abroad", label: "Yurt dışı aktarım bilgisi (tercihler penceresinde)", def: "Site GitHub (ABD), randevu sistemi Cloudflare (ABD), e-postalar Google (ABD) altyapısında çalışır; bu nedenle bazı bilgilerin yurt dışına aktarılır. Ayrıntılar Çerez Politikası'nda.", long: true },
      { k: "ck_accept", label: "Kabul et butonu", def: "Tümünü kabul et" },
      { k: "ck_reject", label: "Reddet butonu", def: "Reddet" },
      { k: "ck_edit", label: "Düzenle butonu", def: "Tercihleri düzenle" },
      { k: "ck_save", label: "Kaydet butonu", def: "Seçimimi kaydet" },
      { k: "ck_policy", label: "Politika bağlantısı", def: "Çerez Politikası" },
      { k: "ck_nec_t", label: "Zorunlu çerezler başlığı", def: "Zorunlu çerezler" },
      { k: "ck_nec_d", label: "Zorunlu çerezler açıklaması", def: "Giriş oturumunu açık tutar, çerez tercihini hatırlar ve sayfaların doğru açılmasını sağlar. Kapatılamaz.", long: true },
      { k: "ck_ext_t", label: "Harici içerik başlığı", def: "Harici içerik (Google Haritalar)" },
      { k: "ck_ext_d", label: "Harici içerik açıklaması", def: "Ana sayfadaki konum haritasını yükler. Google LLC çerez kurabilir; IP adresin ve tarayıcı bilgilerin Google'ın ABD dahil yurt dışındaki sunucularına iletilebilir.", long: true },
      { k: "ck_ana_t", label: "Analitik / pazarlama başlığı", def: "Analitik ve pazarlama" },
      { k: "ck_ana_d", label: "Analitik / pazarlama açıklaması", def: "Kullanılmıyor. Sitemizde ziyaretçi takibi veya reklam çerezi yok.", long: true },
      { k: "foot_staff", label: "Alt bilgi: yönetici / eğitmen girişi bağlantısı", def: "Yönetici / Eğitmen girişi" },
      { k: "ck_foot", label: "Alt bilgideki çerez ayarları bağlantısı", def: "Çerez ayarları" },
      { k: "map_off", label: "Harita kapalıyken görünen yazı", def: "Harita, harici içeriğe izin verdiğinde yüklenir. Haritayı açarsan Google'a bağlantı bilgilerin iletilir.", long: true },
      { k: "map_btn", label: "Haritayı göster butonu", def: "Haritayı göster" },
      { k: "cs_read", label: "Onay kutusu 1 (zorunlu: okudum)", def: "{aydinlatma}'ni okudum.", hint: "{aydinlatma} metin bağlantısına dönüşür" },
      { k: "cs_ok", label: "Onay kutusu 2 (zorunlu: onaylıyorum)", def: "Aydınlatma Metni'ni onaylıyorum." },
      { k: "cs_riza", label: "Onay kutusu 3 (isteğe bağlı açık rıza)", def: "{acikriza} kapsamında kişisel verilerimin işlenmesine açık rıza veriyorum. (İsteğe bağlı; vermesen de üye olabilirsin.)", hint: "{acikriza} metin bağlantısına dönüşür", long: true },
    ],
  },
];

export const COPY_DEFAULTS: Record<string, string> = Object.fromEntries(COPY_GROUPS.flatMap((g) => g.fields.map((f) => [f.k, f.def])));

let current: Record<string, string> = {};
/** Site verisi yüklendiğinde panelde kaydedilmiş metinler buraya yazılır. */
export function setCopy(c: Record<string, string> | null | undefined) {
  current = c && typeof c === "object" ? c : {};
}
/** Metni getirir: panelde kaydedildiyse o (boş da olabilir), yoksa varsayılan. */
export function t(k: string): string {
  return Object.prototype.hasOwnProperty.call(current, k) ? String(current[k] ?? "") : COPY_DEFAULTS[k] ?? "";
}
