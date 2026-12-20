# Studio No:6 Pilates · web sitesi ve yönetim paneli

İncek / Çankaya'daki Studio No:6 Pilates için üyelik, randevu, eğitmen ve yönetim paneli içeren web sitesi.
Hazırlayan: İpekyolu Media.

## Mimari
- **Kod:** bu GitHub deposu (`main` = canlı).
- **Barındırma:** Cloudflare Workers (React 19 + TanStack Start, sunucu tarafında render).
- **Veritabanı:** Cloudflare D1 (`studio-no6-db`), şema `migrations/` klasöründe.
- **Görseller:** yönetim panelinden yüklenen görseller Cloudflare R2'de (`studio-no6-media`).
- **E-posta:** Brevo API, gönderen `bilgi@ipekyolumedia.com` (wrangler.jsonc `MAIL_FROM_EMAIL`).

## Sayfalar
| Yol | İçerik |
|---|---|
| `/` | Kayan yazı, slogan, Biz Kimiz ve Online Ders butonları, Google yorumları, ders programı, derslerimiz (açılır alt başlıklar), stüdyo görselleri (9:16), iletişim |
| `/biz-kimiz` | Hakkımızda, misyon, vizyon, kadromuz (kategori, profil fotoğrafı, sertifikalar), derslerimiz |
| `/online-dersler` | Kaydırmalı kartlar, açıklamalar, bilgi formu (bildirim e-postasına gider) |
| `/giris` | Üye girişi / üye ol; altta yönetici ve eğitmen girişi, eğitmen başvurusu (sözleşme onaylı) |
| `/randevu` | Üye girişi gerekir; KVKK ve aydınlatma kutucukları; talep e-postayla stüdyoya gider |
| `/hesabim` | Üye: randevular, iptal, bildirimler. Eğitmen: derslerim, ders içerikleri, program, online içerik, sözleşmem |
| `/yonetim` | Yönetim paneli (tüm içerik, randevular, kullanıcılar, kullanım hakları, bildirimler, metinler) |
| `/sozlesme?id=` | Eğitmen sözleşmesi, PDF olarak indirilebilir |

## İlk kurulum (Cloudflare)
1. **D1:** Cloudflare → Storage & Databases → D1 → *Create* → ad: `studio-no6-db`. Oluşan **Database ID**'yi `wrangler.jsonc` içindeki `BURAYA_D1_DATABASE_ID` yerine yazın.
2. **R2:** R2 → *Create bucket* → ad: `studio-no6-media`.
3. **Worker:** Workers & Pages → *Create* → *Import a repository* → bu depo.
   - Build command: `npm run build`
   - Deploy command: `npx wrangler d1 migrations apply studio-no6-db --remote && npx wrangler deploy`
4. **Gizli anahtarlar** (Worker → Settings → Variables and Secrets → *Secret*):
   - `BREVO_API_KEY` – Brevo API anahtarı (zorunlu; yoksa e-postalar yalnızca panelde kayıt olarak görünür)
   - `GOOGLE_PLACES_API_KEY` – isteğe bağlı; gerçek Google yorumlarını otomatik çeker (panelde Place ID girilir)
5. Site açılınca `/giris` → **Yönetici ve eğitmen girişi** → **İlk yönetici hesabını oluştur**. Bu seçenek yalnızca hiç yönetici yokken görünür.
6. Yönetim → Genel → **Randevu ve form e-postaları** alanına stüdyonun e-postasını yazın.

## Güncelleme
`main`'e gönderilen her değişiklik Cloudflare tarafından derlenip yayına alınır; yeni migration dosyaları otomatik uygulanır. Migration'lar yalnızca ekleme yapmalı (`CREATE TABLE IF NOT EXISTS`, `ADD COLUMN`).

## Geri alma ve yedek
- Kod: Cloudflare → Worker → Deployments → önceki sürüm → *Rollback*.
- Veri: D1 Time Travel ile son 30 güne dönülebilir.

## Yerel geliştirme
```bash
npm install
npx wrangler d1 migrations apply studio-no6-db --local
npm run build && npx wrangler dev
```

## Güvenlik notları
- Şifreler PBKDF2-SHA256 (100.000 tur, kullanıcı başına tuz) ile saklanır; oturum çerezi HttpOnly + Secure.
- Yönetim işlemleri sunucuda rol kontrolünden geçer; görsel yükleme yalnızca yöneticiye açıktır.
- KVKK, aydınlatma ve eğitmen sözleşmesi metinleri panelden düzenlenir; yayına almadan önce bir hukukçuya kontrol ettirilmesi önerilir.
