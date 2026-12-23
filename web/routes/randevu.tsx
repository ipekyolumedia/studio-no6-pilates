import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { fetchSite, api, Chrome, Consents, Icon, Msg, siteHead, useMe, type SiteData } from "@/components/no6/ui";
import { DAY_SHORT, DAYS, dayNameOf, fmtDate, isoAdd, lessonIcon, shortDate, todayIso } from "@/components/no6/studio";

type Search = { ders?: string; gun?: string; saat?: string };

export const Route = createFileRoute("/randevu")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    ders: typeof s.ders === "string" ? s.ders : undefined,
    gun: typeof s.gun === "string" ? s.gun : undefined,
    saat: typeof s.saat === "string" ? s.saat : undefined,
  }),
  loader: () => fetchSite(),
  head: () => siteHead("Randevu Al", "/randevu"),
  component: Booking,
});

const HOURS = Array.from({ length: 15 }, (_, i) => `${String(8 + i).padStart(2, "0")}:00`);
const RANGE = 21;

function Booking() {
  const site = Route.useLoaderData() as SiteData;
  const q = Route.useSearch();
  const s = site.settings as Record<string, any>;
  const { me, loaded } = useMe();
  const today = todayIso();
  const lessons = (site.lessonCategories as any[]).map((c) => c.name as string);
  const schedule = site.schedule as { id: number; day: string; time: string; lesson: string; instructor?: string }[];
  const firstDateFor = (gun?: string) => {
    if (!gun) return "";
    for (let i = 0; i < RANGE; i++) { const d = isoAdd(today, i); if (dayNameOf(d) === gun) return d; }
    return "";
  };
  const [lesson, setLesson] = useState(q.ders && lessons.some((l) => l === q.ders) ? q.ders : q.ders ?? lessons[0] ?? "");
  const [date, setDate] = useState(firstDateFor(q.gun));
  const [time, setTime] = useState(q.saat ?? "");
  const [more, setMore] = useState(false);
  const [note, setNote] = useState("");
  const [kvkk, setKvkk] = useState(false);
  const [ayd, setAyd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ t: "ok" | "err"; s: string } | null>(null);
  const days = useMemo(() => Array.from({ length: RANGE }, (_, i) => isoAdd(today, i)), [today]);
  const dayName = date ? dayNameOf(date) : "";
  const planned = schedule.filter((r) => r.day === dayName).sort((a, b) => a.time.localeCompare(b.time));
  const countFor = (d: string) => schedule.filter((r) => r.day === dayNameOf(d) && (!lesson || r.lesson === lesson)).length;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || !time) { setMsg({ t: "err", s: "Lütfen gün ve saat seçin" }); return; }
    setBusy(true); setMsg(null);
    const r = await api("book", { lesson, date, time, note, kvkk, aydinlatma: ayd });
    setBusy(false);
    if (r.ok) { setMsg({ t: "ok", s: "Randevu talebiniz alındı ve stüdyoya iletildi. Onaylandığında bildirim alacaksınız." }); setNote(""); setTime(""); setDate(""); setKvkk(false); setAyd(false); }
    else setMsg({ t: "err", s: r.error ?? "Gönderilemedi" });
  };

  return (
    <Chrome site={site} solid active="/randevu">
      <section className="n6-phero" style={{ paddingBottom: 40 }}>
        <div className="wrap"><span className="mono" style={{ color: "#efd2c2" }}>Randevu</span><h1 className="disp">Randevu oluştur</h1><p>Dersini, gününü ve saatini seç; talebin stüdyomuza iletilsin. Onay ve iptallerden e-posta ve hesabındaki bildirimlerle haberdar olursun.</p></div>
      </section>
      <section className="n6-sec" style={{ paddingTop: 40 }}>
        <div className="wrap" style={{ maxWidth: 980 }}>
          {!loaded ? <div className="n6-panelbox">Yükleniyor</div> : !me ? (
            <div className="n6-panelbox" style={{ textAlign: "center", display: "grid", gap: 14, justifyItems: "center" }}>
              <Icon n="lock" s={34} />
              <h2 className="disp" style={{ margin: 0 }}>Randevu için üye girişi gerekli</h2>
              <p style={{ color: "var(--muted)", margin: 0 }}>E-posta adresinle birkaç saniyede üye olabilir ya da giriş yapabilirsin.</p>
              <Link className="n6-submit" style={{ padding: "0 28px" }} to="/giris" search={{ r: "/randevu" }}>Giriş Yap / Üye Ol</Link>
            </div>
          ) : (
            <form className="n6-book" onSubmit={submit}>
              <div className="n6-book-main">
                <div className="n6-step"><span className="no">1</span><h3>Ders</h3></div>
                <div className="n6-lchips">
                  {lessons.map((l) => (
                    <button type="button" key={l} aria-pressed={lesson === l} onClick={() => setLesson(l)}><Icon n={lessonIcon(l)} s={18} />{l}</button>
                  ))}
                </div>

                <div className="n6-step"><span className="no">2</span><h3>Gün</h3><small>Rakamlar o gün programdaki {lesson ? `${lesson} ` : ""}ders sayısı</small></div>
                <div className="n6-dates">
                  {days.map((d) => {
                    const n = countFor(d);
                    const wd = (new Date(`${d}T12:00:00Z`).getUTCDay() + 6) % 7;
                    return (
                      <button type="button" key={d} aria-pressed={date === d} className={d === today ? "today" : ""} onClick={() => { setDate(d); setTime(""); }}>
                        <small>{d === today ? "Bugün" : DAY_SHORT[wd]}</small><b>{Number(d.slice(8, 10))}</b><i>{shortDate(d).split(" ")[1]}</i>{n ? <em>{n}</em> : null}
                      </button>
                    );
                  })}
                </div>

                <div className="n6-step"><span className="no">3</span><h3>Saat</h3>{date && <small>{dayName} programı</small>}</div>
                {!date ? <div className="n6-wk-empty light">Önce bir gün seç.</div> : (<>
                  {planned.length > 0 ? (
                    <div className="n6-tslots">
                      {planned.map((p) => (
                        <button type="button" key={p.id} aria-pressed={time === p.time && lesson === p.lesson} className={lesson && p.lesson !== lesson ? "other" : ""} onClick={() => { setTime(p.time); setLesson(p.lesson); }}>
                          <b>{p.time}</b><span><Icon n={lessonIcon(p.lesson)} s={15} />{p.lesson}</span>{p.instructor ? <small>{p.instructor}</small> : null}
                        </button>
                      ))}
                    </div>
                  ) : <div className="n6-wk-empty light">{dayName} günü planlı ders yok; aşağıdan uygun bir saat seçebilirsin.</div>}
                  <button type="button" className="n6-more" onClick={() => setMore(!more)}>{more ? "Diğer saatleri gizle" : "Programda olmayan bir saat seç"}<Icon n="chev" s={16} /></button>
                  {more && (
                    <div className="n6-hours">
                      {HOURS.map((h) => (<button type="button" key={h} aria-pressed={time === h} onClick={() => setTime(h)}>{h}</button>))}
                    </div>
                  )}
                </>)}

                <div className="n6-step"><span className="no">4</span><h3>Not</h3><small>isteğe bağlı</small></div>
                <textarea className="n6-in" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Seviyeniz, sağlık durumunuzla ilgili bilmemiz gerekenler" />
              </div>

              <aside className="n6-book-sum">
                <div className="n6-sumcard">
                  <div className="who"><b>{me.name}</b><small>{me.email}</small></div>
                  <span className="n6-pill" style={{ fontSize: 13, padding: "6px 12px", alignSelf: "flex-start" }}>Kalan kullanım hakkı: {me.credits}</span>
                  <dl>
                    <div><dt>Ders</dt><dd>{lesson || "—"}</dd></div>
                    <div><dt>Gün</dt><dd>{date ? `${fmtDate(date)} · ${dayName}` : "—"}</dd></div>
                    <div><dt>Saat</dt><dd>{time || "—"}</dd></div>
                  </dl>
                  <div className="n6-form" style={{ gap: 10 }}>
                    <Consents texts={s.texts} kvkk={kvkk} setKvkk={setKvkk} ayd={ayd} setAyd={setAyd} />
                  </div>
                  <Msg m={msg} />
                  <button className="n6-submit" disabled={busy}><Icon n="calendar" />{busy ? "Gönderiliyor" : "Randevu Talebi Gönder"}</button>
                  <p className="foot">Program günleri: {DAYS.join(", ")}. Randevularını <Link to="/hesabim" className="n6-link">Hesabım</Link> sayfasından takip edebilirsin.</p>
                </div>
              </aside>
            </form>
          )}
        </div>
      </section>
    </Chrome>
  );
}
