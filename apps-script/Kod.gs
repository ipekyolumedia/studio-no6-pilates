/**
 * Studio No:6 Pilates — e-posta gönderici (yönetim paneli > E-posta sekmesindeki kodun aynısı).
 * Stüdyonun Google hesabında script.google.com'da yeni proje açıp bu kodu yapıştırın,
 * ANAHTAR değerini panelden kopyalayın, "kur" fonksiyonunu bir kez çalıştırın.
 */
const API = 'https://studio-no6-api.berkakoglu.com/api/mailq';
const ANAHTAR = 'BURAYA_PANELDEKI_ANAHTARI_YAPISTIRIN';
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
  ScriptApp.newTrigger('gonder').timeBased().everyMinutes(5).create();
  gonder();
}
