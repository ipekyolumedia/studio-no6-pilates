import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { api, Logo } from "../components/no6/ui";

export const Route = createFileRoute("/sozlesme")({
  validateSearch: (s: Record<string, unknown>): { id?: number } => ({ id: Number(s.id) || 0 }),
  head: () => ({ meta: [{ title: "Eğitmen Sözleşmesi | Studio No:6 Pilates" }, { name: "robots", content: "noindex" }] }),
  component: Contract,
});

function Contract() {
  const { id } = Route.useSearch();
  const [c, setC] = useState<any>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    void api("contract", { id }).then((r) => (r.ok ? setC(r.contract) : setErr(r.error ?? "Sözleşme açılamadı")));
  }, [id]);
  const pdf = () => {
    const prev = document.title;
    document.title = `Egitmen-Sozlesmesi-${(c?.name ?? "").replace(/\s+/g, "-")}`;
    window.print();
    document.title = prev;
  };
  return (
    <div className="n6" style={{ background: "#fff", padding: "30px 16px" }}>
      <div style={{ maxWidth: 780, margin: "0 auto" }}>
        <div className="n6-row n6-noprint" style={{ justifyContent: "space-between", marginBottom: 20 }}>
          <a className="n6-btn ghost" href="javascript:history.back()">Geri</a>
          {c && <button className="n6-btn" onClick={pdf}>PDF olarak indir</button>}
        </div>
        {err && <div className="n6-msg err">{err}</div>}
        {c && (
          <article style={{ border: "1px solid #eadfd8", borderRadius: 16, padding: "34px 38px", lineHeight: 1.7, fontSize: 14 }}>
            <div style={{ background: "#1f1a18", borderRadius: 12, padding: 14, display: "inline-block", marginBottom: 18 }}><Logo w={180} /></div>
            <div style={{ whiteSpace: "pre-line" }}>{c.contract_text}</div>
            <hr style={{ border: 0, borderTop: "1px solid #eadfd8", margin: "26px 0" }} />
            <h3 style={{ margin: "0 0 10px" }}>Eğitmen bilgileri ve elektronik onay kaydı</h3>
            <table className="n6-tbl"><tbody>
              <tr><td>Ad Soyad</td><td><b>{c.name}</b></td></tr>
              <tr><td>E-posta</td><td>{c.email}</td></tr>
              <tr><td>Telefon</td><td>{c.phone || "-"}</td></tr>
              <tr><td>Onay tarihi</td><td>{new Date(c.contract_at).toLocaleString("tr-TR")}</td></tr>
              <tr><td>Onay yöntemi</td><td>Web sitesi üzerinden kutucuk işaretlenerek elektronik onay</td></tr>
              <tr><td>Kayıt no</td><td>N6-E-{String(c.id).padStart(5, "0")}</td></tr>
            </tbody></table>
            <div style={{ display: "flex", justifyContent: "space-between", marginTop: 40, gap: 30 }}>
              <div>Studio No:6 Pilates<br /><br />İmza / Kaşe</div>
              <div style={{ textAlign: "right" }}>Eğitmen<br />{c.name}<br />İmza</div>
            </div>
          </article>
        )}
      </div>
    </div>
  );
}
