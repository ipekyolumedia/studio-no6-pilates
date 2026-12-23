# Studio No:6 Pilates · web sitesi ve yönetim paneli

İncek / Çankaya'daki Studio No:6 Pilates için üyelik, randevu, eğitmen ve yönetim paneli içeren web sitesi.
Hazırlayan: İpekyolu Media.

## Mimari
- **Site (ziyaretçinin gördüğü adres):** https://ipekyolumedia.github.io/studio-no6-pilates/
  GitHub Pages'te yayınlanan tek sayfalık uygulama (`web/`). `main`'e her gönderimde `.github/workflows/pages.yml` derleyip yayınlar.
- **API (arka plan):** https://studio-no6-api.berkakoglu.com — Cloudflare Worker (`src/`), üyelik, randevu, yönetim paneli, e-posta ve görseller. Ziyaretçi bu adresi görmez.
  Neden: Türkiye'den `*.workers.dev` adreslerine erişilemiyor; Worker bu yüzden kendi alan adı üzerinden çalışır.
- **Veritabanı:** Cloudflare D1 (`studio-no6-db`), şema `migrations/` klasöründe. Görseller de D1'de (`media` tablosu).
- **E-posta:** Brevo API, gönderen `MAIL_FROM_EMAIL` (wrangler.jsonc).
- **Oturum:** Giriş sonrası verilen anahtar tarayıcıda saklanır ve API'ye `Authorization: Bearer` ile gönderilir. CORS yalnızca `https://ipekyolumedia.github.io`'ya açıktır.

## Sayfalar
| Yol | İçerik |
|---|---|
| `/` (site) | Kayan yazı, slogan, Biz Kimiz ve Online Ders butonları, Google yorumları, ders programı, derslerimiz (açılır alt başlıklar), stüdyo görselleri (9:16), iletişim |
| `/biz-kimiz` | Hakkımızda, misyon, vizyon, kadromuz (kategori, profil fotoğrafı, sertifikalar), derslerimiz |
| `/online-dersler` | Kaydırmalı kartlar, açıklamalar, bilgi formu (bildirim e-postasına gider) |
| `/giris` | Üye girişi / üye ol; altta yönetici ve eğitmen girişi, eğitmen başvurusu (sözleşme onaylı) |
| `/randevu` | Üye girişi gerekir; KVKK ve aydınlatma kutucukları; talep e-postayla stüdyoya gider |
| `/hesabim` | Üye: randevular, iptal, bildirimler. Eğitmen: derslerim, ders içerikleri, program, online içerik, sözleşmem |
| `/yonetim` | Yönetim paneli (tüm içerik, randevular, kullanıcılar, kullanım hakları, bildirimler, metinler) |
| `/sozlesme?id=` | Eğitmen sözleşmesi, PDF olarak indirilebilir |

## İlk kurulum (Cloudflare)
1. **D1:** Cloudflare → Storage & Databases → D1 → *Create* → ad: `studio-no6-db`. (Kurulu: ID `wrangler.jsonc` içinde.)
2. **Worker:** Workers & Pages → *Create* → *Import a repository* → bu depo.
   - Build command: `npm run build`
   - Deploy command: `npx wrangler d1 migrations apply studio-no6-db --remote && npx wrangler deploy`
3. **Gizli anahtarlar** (Worker → Settings → Variables and Secrets → *Secret*):
   - `BREVO_API_KEY` – Brevo API anahtarı (zorunlu; yoksa e-postalar yalnızca panelde kayıt olarak görünür)
   - `GOOGLE_PLACES_API_KEY` – isteğe bağlı; gerçek Google yorumlarını otomatik çeker (panelde Place ID girilir)
4. Site açılınca `/giris` → **Yönetici ve eğitmen girişi** → **İlk yönetici hesabını oluştur**. Bu seçenek yalnızca hiç yönetici yokken görünür.
5. Yönetim → Genel → **Randevu ve form e-postaları** alanına stüdyonun e-postasını yazın.

## Güncelleme
`main`'e gönderilen her değişiklik Cloudflare tarafından derlenip yayına alınır; yeni migration dosyaları otomatik uygulanır. Migration'lar yalnızca ekleme yapmalı (`CREATE TABLE IF NOT EXISTS`, `ADD COLUMN`).

## Geri alma ve yedek
- Kod: Cloudflare → Worker → Deployments → önceki sürüm → *Rollback*.
- Veri: D1 Time Travel ile son 30 güne dönülebilir.

## Derleme
```bash
npm install
npm run build        # Worker (API) -> dist/
npm run build:web    # Site -> web-dist/ (VITE_API_BASE ile API adresi değiştirilebilir)
```

## Güvenlik notları
- Şifreler PBKDF2-SHA256 (100.000 tur, kullanıcı başına tuz) ile saklanır; oturum çerezi HttpOnly + Secure.
- Yönetim işlemleri sunucuda rol kontrolünden geçer; görsel yükleme yalnızca yöneticiye açıktır.
- KVKK, aydınlatma ve eğitmen sözleşmesi metinleri panelden düzenlenir; yayına almadan önce bir hukukçuya kontrol ettirilmesi önerilir.
