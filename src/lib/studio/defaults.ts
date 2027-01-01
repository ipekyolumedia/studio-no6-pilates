// Default content seeded on first run. Every value is editable from /yonetim.
export const DEFAULT_SETTINGS: Record<string, unknown> = {
  marquee: {
    text: "Yeni dönem kayıtlarımız başladı  ·  Online derslerimiz için bilgi alın  ·  MultiSport ve WellnessPass geçerlidir  ·  Her gün 08:00 - 22:00",
    bg: "#b5715e",
    color: "#ffffff",
  },
  hero: {
    slogan: "Bedenini merkezden yeniden kur.",
    sub: "Studio No:6 Pilates; reformer, cadillac, mat ve fonksiyonel derslerle güç, esneklik ve postürünü eğitmen takibinde geliştirdiğin 250 m² butik bir stüdyo.",
    image: "/assets/reformer.jpg",
    bg: "/assets/studio/hero-bg.jpg",
    online_title: "Online ders",
    online_text: "Uzman eğitmenlerimizle canlı, birebir ya da küçük grup online dersler. Formu doldur, WhatsApp'tan hemen dönüş yapalım.",
  },
  about: {
    about:
      "Studio No:6 Pilates, İncek'te 250 m² ferah ve aydınlık bir alanda pilates grup dersleri ve bireysel özel derslerle katılımcılarına güvenli, kontrollü ve hedef odaklı bir antrenman deneyimi sunar. Grup derslerimiz birlikte çalışmanın motivasyonunu artıran akıcı hareketlerle güç, esneklik ve postür gelişimini desteklerken; özel derslerimiz kişisel ihtiyaçlara göre planlanarak daha yakın eğitmen takibi sağlar.",
    mission:
      "Her yaştan ve her seviyeden katılımcının bedenini tanımasına, doğru hareket etmesine ve bunu günlük hayatına taşımasına yardımcı olmak. Bunu güvenli ekipman, uzman kadro ve kişiye özel takip ile yapmak.",
    vision:
      "Ankara'da pilatesin güvenilir adresi olmak; stüdyoda ve online derslerde aynı kaliteyi sunan, topluluğu büyüyen butik bir hareket merkezi olmak.",
    image: "/assets/chair.jpg",
  },
  online: {
    title: "Online derslerimiz",
    intro:
      "Evinden çıkmadan, eğitmenlerimizin canlı takibinde pilates. Mat ve küçük ekipmanla yapılan online derslerimiz; seviyene göre planlanır, kamerada formun takip edilir.",
    details:
      "Online dersler canlı yayınla yapılır ve kayıt öncesinde kısa bir ön görüşmeyle seviyen belirlenir.\nGerekli ekipman: pilates matı; isteğe bağlı küçük top, direnç bandı.\nDers süresi 45 - 50 dakikadır. Grup ve birebir seçenekleri vardır.\nFormu doldur, ekibimiz program ve ücret bilgisiyle sana dönüş yapsın.",
  },
  schedule: {
    title: "Ders programı",
    note: "Program dönemsel olarak güncellenir. Yerini ayırtmak için randevu oluştur.",
    bg: "/assets/studio/g07.jpg",
  },
  contact: {
    phone: "0538 443 57 06",
    whatsapp: "905384435706",
    instagram: "https://www.instagram.com/studiono6pilates/",
    maps: "https://share.google/FejR9YqRlJUGAAKV5",
    address: "İncek Sitesi 60/14, 3346. Cadde, Alacaatlı, Çankaya / Ankara",
    hours: "Her gün 08:00 - 22:00",
    google_reviews_url: "https://www.google.com/maps/place/Studio+No+6+Pilates/@39.832099,32.698612,17z/data=!4m8!3m7!1s0x14d33fe7271f5d45:0x10277ce00749069d!8m2!3d39.832098!4d32.6986122!9m1!1b1!16s%2Fg%2F11r_n4lc5y?hl=tr",
    google_rating: "4,9",
    google_count: "48",
  },
  google: { place_id: "" },
  notify_email: { email: "" },
  auth: { google_client_id: "" },
  progress: { fields: "Kilo (kg)\nBel (cm)\nKalça (cm)\nGöğüs (cm)\nKol (cm)\nBacak (cm)\nYağ oranı (%)\nEsneklik – otur-uzan (cm)\nPlank (sn)", member_add: "0", intro: "Ölçümlerin eğitmenin tarafından düzenli olarak girilir; burada zaman içindeki değişimini görürsün." },
  texts: {
    kvkk:
      "6698 SAYILI KİŞİSEL VERİLERİN KORUNMASI KANUNU KAPSAMINDA AÇIK RIZA METNİ\n\nStudio No:6 Pilates (\"Stüdyo\") tarafından; ad soyad, e-posta, telefon, randevu ve ders bilgilerimin, üyelik ve randevu süreçlerinin yürütülmesi, tarafıma bilgilendirme ve bildirim gönderilmesi amacıyla işlenmesine ve bu amaçla sınırlı olarak e-posta altyapı hizmet sağlayıcılarına aktarılmasına açık rızam ile onay veriyorum. Rızamı dilediğim zaman Stüdyo'ya yazılı olarak başvurarak geri alabileceğimi biliyorum.",
    aydinlatma:
      "KİŞİSEL VERİLERİN İŞLENMESİNE İLİŞKİN AYDINLATMA METNİ\n\nVeri sorumlusu: Studio No:6 Pilates, İncek Sitesi 60/14, 3346. Cadde, Çankaya / Ankara.\n\nİşlenen veriler: Kimlik (ad soyad), iletişim (e-posta, telefon), randevu ve ders kayıtları, işlem güvenliği kayıtları.\n\nİşleme amaçları: Üyelik oluşturulması, randevuların planlanması ve iptal bildirimlerinin yapılması, online ders taleplerinin yanıtlanması, yasal yükümlülüklerin yerine getirilmesi.\n\nHukuki sebepler: KVKK m.5/2-c (sözleşmenin kurulması ve ifası), m.5/2-ç (hukuki yükümlülük), m.5/2-f (meşru menfaat) ve gerektiğinde açık rıza.\n\nAktarım: Veriler yalnızca hizmetin sunulması için gerekli olduğu ölçüde barındırma ve e-posta hizmet sağlayıcılarına ve yetkili kamu kurumlarına aktarılabilir.\n\nHaklarınız: KVKK m.11 kapsamında verilerinize ilişkin bilgi talep etme, düzeltme, silme ve itiraz haklarınızı Stüdyo'ya yazılı başvuru ile kullanabilirsiniz.",
    contract:
      "EĞİTMEN HİZMET VE GİZLİLİK SÖZLEŞMESİ\n\n1. TARAFLAR\nBu sözleşme, Studio No:6 Pilates (\"Stüdyo\") ile aşağıda bilgileri yer alan eğitmen (\"Eğitmen\") arasında, Eğitmen'in Stüdyo bünyesinde ders vermesine ilişkin şartları belirlemek amacıyla elektronik ortamda kurulmuştur.\n\n2. KONU\nEğitmen, Stüdyo'nun belirlediği program dahilinde stüdyo içi ve online dersleri vermeyi kabul eder.\n\n3. EĞİTMEN'İN YÜKÜMLÜLÜKLERİ\n3.1. Eğitmen, ders saatlerine uyar; iptal ve değişiklikleri en az 24 saat önceden Stüdyo'ya bildirir.\n3.2. Eğitmen, mesleki yeterlilik belgelerinin geçerli olduğunu ve beyan ettiği bilgilerin doğru olduğunu taahhüt eder.\n3.3. Eğitmen, ekipmanı özenle kullanır; kusuruyla verdiği zararlardan sorumludur.\n3.4. Eğitmen, katılımcıların sağlık beyanlarını dikkate alır ve güvenlik kurallarına uyar.\n\n4. GİZLİLİK VE KİŞİSEL VERİLER\n4.1. Eğitmen, görevi sırasında öğrendiği üye bilgilerini, fiyatlandırmayı, ders içeriklerini ve Stüdyo'ya ait her türlü ticari bilgiyi sözleşme süresince ve sona ermesinden sonra gizli tutar.\n4.2. Eğitmen, üye kişisel verilerini yalnızca ders hizmeti için ve 6698 sayılı KVKK'ya uygun şekilde kullanır; kopyalamaz, paylaşmaz.\n\n5. ÜYE YÖNLENDİRMEME\nEğitmen, sözleşme süresince ve sona ermesinden itibaren 12 ay boyunca Stüdyo üyelerini doğrudan veya dolaylı olarak başka bir stüdyoya veya kendi özel derslerine yönlendirmeyeceğini kabul eder.\n\n6. FİKRİ HAKLAR\nStüdyo adına hazırlanan ders içerikleri, programlar, fotoğraf ve videolar Stüdyo'ya aittir; Stüdyo'nun yazılı izni olmadan kullanılamaz.\n\n7. SÜRE VE FESİH\nSözleşme onay tarihinde yürürlüğe girer. Taraflar 30 gün önceden yazılı bildirimle sözleşmeyi sona erdirebilir. Gizlilik ve yönlendirmeme hükümleri fesihten sonra da geçerlidir.\n\n8. UYUŞMAZLIK\nBu sözleşmeden doğan uyuşmazlıklarda Ankara Mahkemeleri ve İcra Daireleri yetkilidir.\n\nEğitmen, bu sözleşmeyi okuduğunu ve elektronik ortamda kutucuğu işaretleyerek kabul ettiğini beyan eder.",
  },
};

export const PUBLIC_KEYS = ["marquee", "hero", "about", "online", "schedule", "contact", "texts", "copy", "auth"];

const esc = (v: string) => v.replace(/'/g, "''");
export const SEED_SQL: string[] = [
  // Yeni kurulumda aydınlatma ve açık rıza metinleri politika sayfası olarak da eklenir (migration 0005 mevcut kurulumlara ekler).
  `INSERT OR IGNORE INTO policies (slug, title, body, footer, sort) VALUES ('aydinlatma-metni', 'Aydınlatma Metni', '${esc((DEFAULT_SETTINGS.texts as any).aydinlatma)}', 1, 1)`,
  `INSERT OR IGNORE INTO policies (slug, title, body, footer, sort) VALUES ('acik-riza-metni', 'KVKK Açık Rıza Metni', '${esc((DEFAULT_SETTINGS.texts as any).kvkk)}', 1, 2)`,
  `INSERT INTO staff_categories (name, sort) VALUES ('Eğitmenlerimiz', 1), ('Diyetisyenlerimiz', 2)`,
  // Ders paketleri, stüdyo görselleri ve yorumlar migrations/0003_v3_icerik.sql ile gelir.
  `INSERT INTO online_cards (title, text, image, sort) VALUES
   ('Canlı online grup', 'Küçük gruplarla canlı yayında mat pilates.', '/assets/chair.jpg', 1),
   ('Birebir online seans', 'Kamerada form takibiyle kişiye özel ders.', '/assets/reformer.jpg', 2),
   ('Haftalık program', 'Seviyene göre hazırlanan haftalık akış ve takip.', '/assets/gece.jpg', 3),
   ('Ekipmanla ev antrenmanı', 'Top ve direnç bandıyla evde fonksiyonel çalışma.', '/assets/fonksiyonel.jpg', 4)`,
  `INSERT INTO schedule (day, time, lesson, instructor, sort) VALUES
   ('Pazartesi', '09:00', 'Reformer Pilates', '', 1), ('Pazartesi', '19:00', 'Mat Pilates', '', 2),
   ('Salı', '10:00', 'Cadillac Pilates', '', 3), ('Salı', '20:00', 'Reformer Pilates', '', 4),
   ('Çarşamba', '09:00', 'Fonksiyonel Antrenman', '', 5), ('Çarşamba', '19:00', 'Reformer Pilates', '', 6),
   ('Perşembe', '10:00', 'Chair Pilates', '', 7), ('Perşembe', '20:00', 'Mat Pilates', '', 8),
   ('Cuma', '09:00', 'Reformer Pilates', '', 9), ('Cuma', '18:00', 'Fonksiyonel Antrenman', '', 10),
   ('Cumartesi', '11:00', 'Reformer Pilates', '', 11), ('Pazar', '11:00', 'Mat Pilates', '', 12),
   ('Salı', '18:00', 'Pilates Sculpt', '', 13), ('Perşembe', '11:00', 'Hamile Pilatesi', '', 14), ('Cumartesi', '10:00', 'Online Ders', '', 15)`,
];
