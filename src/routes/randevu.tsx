import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { getSiteData } from "../lib/studio/site.functions";
import { api, Chrome, Consents, Icon, Msg, siteHead, useMe, type SiteData } from "../components/no6/ui";
import { DAYS } from "../components/no6/blocks";

export const Route = createFileRoute("/randevu")({
  loader: () => getSiteData(),
  head: () => siteHead("Randevu Al", "/randevu"),
  component: Booking,
});

const JS_DAY = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];
const HOURS = Array.from({ length: 15 }, (_, i) => `${String(8 + i).padStart(2, "0")}:00`);

function Booking() {
  const site = Route.useLoaderData() as SiteData;
  const s = site.settings as Record<string, any>;
  const { me, loaded } = useMe();
  const options = useMemo(() => (site.lessonCategories as any[]).flatMap((c) => {
    const subs = (site.lessons as any[]).filter((l) => l.category_id === c.id);
    return subs.length ? subs.map((l) => `${c.name} · ${l.name}`) : [c.name];
  }), [site]);
  const [lesson, setLesson] = useState(options[0] ?? "");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [note, setNote] = useState("");
  const [kvkk, setKvkk] = useState(false);
  const [ayd, setAyd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: "ok" | "err"; s: string } | null>(null);
  const dayName = date ? JS_DAY[new Date(`${date}T12:00:00`).getDay()] : "";
  const planned = (site.schedule as any[]).filter((r) => r.day === dayName);
  const today = new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg(null);
    const r = await api("book", { lesson, date, time, note, kvkk, aydinlatma: ayd });
    setBusy(false);
    if (r.ok) { setMsg({ t: "ok", s: "Randevu talebiniz alındı ve e-posta ile stüdyoya iletildi. Onaylandığında bildirim alacaksınız." }); setNote(""); setTime(""); setDate(""); setKvkk(false); setAyd(false); }
    else setMsg({ t: "err", s: r.error ?? "Gönderilemedi" });
  };

  return (
    <Chrome site={site} solid active="/randevu">
      <section className="n6-phero" style={{ paddingBottom: 40 }}>
        <div className="wrap"><span className="mono" style={{ color: "#efd2c2" }}>Randevu</span><h1 className="disp">Randevu oluştur</h1><p>Bilgilerini doldur, talebin e-posta ile stüdyomuza iletilsin. Onay ve iptallerden e-posta ve hesabındaki bildirimlerle haberdar olursun.</p></div>
      </section>
      <section className="n6-sec" style={{ paddingTop: 40 }}>
        <div className="wrap" style={{ maxWidth: 820 }}>
          {!loaded ? <div className="n6-panelbox">Yükleniyor</div> : !me ? (
            <div className="n6-panelbox" style={{ textAlign: "center", display: "grid", gap: 14, justifyItems: "center" }}>
              <Icon n="lock" s={34} />
              <h2 className="disp" style={{ margin: 0 }}>Randevu için üye girişi gerekli</h2>
              <p style={{ color: "var(--muted)", margin: 0 }}>E-posta adresinle birkaç saniyede üye olabilir ya da giriş yapabilirsin.</p>
              <Link className="n6-submit" style={{ padding: "0 28px" }} to="/giris" search={{ r: "/randevu" }}>Giriş Yap / Üye Ol</Link>
            </div>
          ) : (
            <form className="n6-panelbox n6-form" onSubmit={submit}>
              <div className="n6-row" style={{ justifyContent: "space-between" }}>
                <b>Merhaba {me.name}</b>
                <span className="n6-pill" style={{ fontSize: 13, padding: "6px 12px" }}>Kalan kullanım hakkı: {me.credits}</span>
              </div>
              <label>Ad Soyad<input className="n6-in" value={me.name} disabled /></label>
              <div className="n6-two">
                <label>E-posta<input className="n6-in" value={me.email} disabled /></label>
                <label>Telefon<input className="n6-in" value={me.phone ?? ""} disabled /></label>
              </div>
              <label>Ders<select className="n6-in" value={lesson} onChange={(e) => setLesson(e.target.value)}>{options.map((o) => (<option key={o}>{o}</option>))}</select></label>
              <div className="n6-two">
                <label>Tarih<input className="n6-in" type="date" min={today} required value={date} onChange={(e) => { setDate(e.target.value); setTime(""); }} /></label>
                <label>Saat<select className="n6-in" required value={time} onChange={(e) => setTime(e.target.value)}>
                  <option value="">Saat seçin</option>
                  {planned.length > 0 && <optgroup label={`${dayName} programı`}>{planned.map((p) => (<option key={p.id} value={p.time}>{p.time} · {p.lesson}</option>))}</optgroup>}
                  <optgroup label="Diğer saatler">{HOURS.map((h) => (<option key={h} value={h}>{h}</option>))}</optgroup>
                </select></label>
              </div>
              <label>Not (isteğe bağlı)<textarea className="n6-in" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Seviyeniz, sağlık durumunuzla ilgili bilmemiz gerekenler" /></label>
              <Consents texts={s.texts} kvkk={kvkk} setKvkk={setKvkk} ayd={ayd} setAyd={setAyd} />
              <Msg m={msg} />
              <button className="n6-submit" disabled={busy}><Icon n="calendar" />{busy ? "Gönderiliyor" : "Randevu Talebi Gönder"}</button>
              <p style={{ margin: 0, fontSize: 13, color: "var(--muted)", textAlign: "center" }}>Program günleri: {DAYS.join(", ")}. Randevularını <Link to="/hesabim" className="n6-link">Hesabım</Link> sayfasından takip edebilirsin.</p>
            </form>
          )}
        </div>
      </section>
    </Chrome>
  );
}
