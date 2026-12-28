-- v5: politika sayfaları (yönetim panelinden eklenip düzenlenir)
CREATE TABLE IF NOT EXISTS policies (id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT NOT NULL UNIQUE, title TEXT NOT NULL, body TEXT, footer INTEGER NOT NULL DEFAULT 1, sort INTEGER NOT NULL DEFAULT 0, updated_at TEXT NOT NULL DEFAULT (datetime('now')));
INSERT OR IGNORE INTO policies (slug, title, body, footer, sort) SELECT 'aydinlatma-metni', 'Aydınlatma Metni', json_extract(value, '$.aydinlatma'), 1, 1 FROM settings WHERE key = 'texts' AND json_extract(value, '$.aydinlatma') IS NOT NULL;
INSERT OR IGNORE INTO policies (slug, title, body, footer, sort) SELECT 'acik-riza-metni', 'KVKK Açık Rıza Metni', json_extract(value, '$.kvkk'), 1, 2 FROM settings WHERE key = 'texts' AND json_extract(value, '$.kvkk') IS NOT NULL;
INSERT OR IGNORE INTO policies (slug, title, body, footer, sort) VALUES ('cerez-politikasi', 'Çerez Politikası', 'ÇEREZ POLİTİKASI

Bu politika, ipekyolumedia.github.io/studio-no6-pilates adresindeki web sitemizde ("Site") hangi çerezlerin ve benzeri teknolojilerin kullanıldığını, ne amaçla kullanıldığını ve tercihlerinizi nasıl yönetebileceğinizi açıklar. Veri sorumlusu: Studio No:6 Pilates, İncek Sitesi 60/14, 3346. Cadde, Alacaatlı, Çankaya / Ankara.

1. ÇEREZ NEDİR?
Çerezler ve benzeri teknolojiler (tarayıcı depolama alanı / localStorage, oturum depolama alanı / sessionStorage), siteyi ziyaret ettiğinizde tarayıcınıza kaydedilen küçük bilgilerdir.

2. KULLANDIĞIMIZ ÇEREZLER

a) Zorunlu çerezler (her zaman açık)
Sitenin çalışması için gereklidir; onayınıza bağlı değildir ve kapatılamaz.
• n6_token (tarayıcı depolama alanı): Üye, eğitmen veya yönetici girişi yaptığınızda oturumunuzu açık tutar. Çıkış yaptığınızda silinir, en fazla 30 gün saklanır.
• n6_session (çerez, randevu sistemi sunucusunda): Aynı oturum bilgisinin güvenli kopyasıdır (HttpOnly). En fazla 30 gün saklanır.
• n6_consent (tarayıcı depolama alanı): Çerez tercihinizi hatırlar. 12 ay saklanır.
• n6_redirect, n6_fresh_reload (oturum depolama alanı): Sayfa bağlantılarının doğru açılmasını sağlar. Tarayıcı kapatıldığında silinir.

b) Harici içerik çerezleri (isteğe bağlı, onayınıza bağlı)
• Google Haritalar: Ana sayfadaki konum haritası Google LLC tarafından sağlanır. Bu içeriğe izin verirseniz harita yüklenir; Google kendi çerezlerini kurabilir ve IP adresiniz, tarayıcı bilgileriniz Google''ın yurt dışındaki (ABD dahil) sunucularına iletilebilir. İzin vermezseniz harita yüklenmez; konuma "Yol tarifi al" bağlantısıyla ulaşabilirsiniz.

c) Analitik ve pazarlama çerezleri
Sitemizde ziyaretçi analizi, reklam veya pazarlama amaçlı çerez kullanılmamaktadır.

3. YURT DIŞINA AKTARILAN BİLGİLER
Sitenin ve randevu sisteminin çalışabilmesi için aşağıdaki hizmet sağlayıcılar kullanılmaktadır. Bu sağlayıcıların sunucuları yurt dışında bulunduğundan, siteyi kullandığınızda bazı bilgileriniz yurt dışına aktarılır:
• GitHub Inc. (ABD) – Sitenin barındırılması: Sayfaları açtığınızda IP adresiniz ve tarayıcı bilgileriniz sunucu kayıtlarında işlenir.
• Cloudflare Inc. (ABD) – Randevu sistemi ve veritabanı: Üyelik, randevu, paket ve bildirim bilgileriniz Cloudflare altyapısında saklanır ve işlenir.
• Google LLC (ABD) – E-posta gönderimi (Gmail) ve isteğe bağlı olarak Google Haritalar: Size gönderilen bildirim e-postalarında ad, e-posta adresi ve randevu bilgileriniz işlenir; haritaya izin verirseniz bağlantı bilgileriniz Google''a iletilir.
Bu aktarımlar 6698 sayılı Kişisel Verilerin Korunması Kanunu''nun 9. maddesi kapsamında gerçekleştirilir. Ayrıntılı bilgi için Aydınlatma Metni ve Açık Rıza Metni''ni inceleyebilirsiniz.

4. TERCİHLERİNİZİ NASIL YÖNETEBİLİRSİNİZ?
Sitenin altındaki "Çerez ayarları" bağlantısından tercihinizi istediğiniz zaman değiştirebilirsiniz. Ayrıca tarayıcınızın ayarlarından çerezleri ve site verilerini silebilirsiniz; bu durumda oturumunuz kapanır.

5. İLETİŞİM
Sorularınız ve KVKK kapsamındaki başvurularınız için stüdyomuzla iletişime geçebilirsiniz: 0538 443 57 06.', 1, 3);
INSERT OR IGNORE INTO policies (slug, title, body, footer, sort) VALUES ('online-ders-sozlesmesi', 'Online Ders Sözleşmesi', 'ONLİNE DERS HİZMET SÖZLEŞMESİ

1. TARAFLAR
Bu sözleşme, Studio No:6 Pilates (İncek Sitesi 60/14, 3346. Cadde, Alacaatlı, Çankaya / Ankara) ("Stüdyo") ile online ders hizmeti alan kişi ("Üye") arasında, Üye''nin online derse kaydolmasıyla elektronik ortamda kurulmuştur.

2. KONU
Stüdyo''nun uzman eğitmenleri tarafından canlı ve interaktif olarak verilen birebir veya küçük grup online pilates ve egzersiz derslerinin koşullarını düzenler.

3. DERSLERİN YAPILIŞI
• Dersler, Stüdyo''nun bildirdiği görüntülü görüşme uygulaması üzerinden, kararlaştırılan gün ve saatte canlı olarak yapılır.
• Üye; yeterli internet bağlantısı, kamera, uygun bir egzersiz alanı ve gerekli ekipmanı (mat vb.) kendisi sağlar.
• Dersler Stüdyo tarafından kaydedilmez; Üye de eğitmenin onayı olmadan kayıt alamaz ve paylaşamaz.

4. SAĞLIK BEYANI
• Üye, egzersiz yapmasına engel bir sağlık durumu bulunmadığını; varsa (hamilelik, ameliyat, kronik rahatsızlık, sakatlık vb.) dersten önce eğitmene bildireceğini kabul eder.
• Gerekli durumlarda hekim onayı almak Üye''nin sorumluluğundadır. Üye, egzersizi kendi ortamında ve eğitmenin yönlendirmelerine uygun şekilde yapar.

5. RANDEVU, İPTAL VE ERTELEME
• Dersler paket kapsamında web sitesindeki randevu sistemi veya Stüdyo ile iletişim yoluyla planlanır.
• Dersten en az 12 saat önce yapılan iptallerde ders hakkı pakete iade edilir; daha geç yapılan iptallerde ve derse katılmama durumunda ders hakkı kullanılmış sayılır.
• Eğitmen kaynaklı iptallerde ders hakkı iade edilir veya ders ertelenir.
• Bağlantı sorunları nedeniyle tamamlanamayan dersler, sorunun kaynağına göre karşılıklı mutabakatla telafi edilir.

6. ÜCRET VE ÖDEME
Paket ücreti ve ödeme koşulları Stüdyo tarafından bildirilir. Paketler belirtilen geçerlilik süresi içinde kullanılır; süresi dolan paketteki kullanılmayan dersler, Stüdyo aksini kabul etmedikçe iade edilmez.

7. CAYMA HAKKI
Mesafeli Sözleşmeler Yönetmeliği uyarınca Üye, hizmet ifasına başlanmadan önce 14 gün içinde cayma hakkını kullanabilir. Üye''nin onayıyla ifasına başlanan hizmetlerde, kullanılan dersler için cayma hakkı kullanılamaz.

8. KİŞİSEL VERİLER
Üye''nin kişisel verileri Aydınlatma Metni ve Açık Rıza Metni kapsamında işlenir.

9. YÜRÜRLÜK
Üye, online derse kaydolarak bu sözleşmeyi okuduğunu ve kabul ettiğini beyan eder. Uyuşmazlıklarda Ankara mahkemeleri ve icra daireleri yetkilidir.', 1, 4);
ALTER TABLE users ADD COLUMN riza_at TEXT;
ALTER TABLE online_requests ADD COLUMN riza INTEGER NOT NULL DEFAULT 0;
