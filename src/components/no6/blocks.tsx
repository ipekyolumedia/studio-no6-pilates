import { useState } from "react";
import { Icon, media, type IconName, type SiteData } from "./ui";

export const DAYS = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
const CAT_ICONS: IconName[] = ["reformer", "layers", "heart", "mat", "bolt", "user"];

export function LessonsAccordion({ site }: { site: SiteData }) {
  const cats = site.lessonCategories as any[];
  const [open, setOpen] = useState<number | null>(cats[0]?.id ?? null);
  const firstSub = (cid: number | null) => (site.lessons as any[]).find((l) => l.category_id === cid)?.id ?? null;
  const [sel, setSel] = useState<number | null>(firstSub(cats[0]?.id ?? null));
  const cat = cats.find((x) => x.id === open);
  const sub = (site.lessons as any[]).find((l) => l.id === sel && l.category_id === open);
  const shown = sub ?? cat;
  return (
    <div className="n6-acc">
      <div className="n6-accl">
        {cats.map((x, i) => {
          const subs = (site.lessons as any[]).filter((l) => l.category_id === x.id);
          const isOpen = open === x.id;
          return (
            <div className={`n6-cat${isOpen ? " open" : ""}`} key={x.id}>
              <button aria-expanded={isOpen} onClick={() => { setOpen(isOpen ? null : x.id); setSel(isOpen ? null : firstSub(x.id)); }}>
                <span className="ix"><Icon n={CAT_ICONS[i % CAT_ICONS.length]} /></span><b>{x.name}</b><span className="chev"><Icon n="chev" s={18} /></span>
              </button>
              {isOpen && subs.length > 0 && (
                <div className="n6-subs">
                  {subs.map((l) => (
                    <button key={l.id} className={`n6-sub${sel === l.id ? " on" : ""}`} onClick={() => setSel(l.id)}>{l.name}<Icon n="chev" s={16} /></button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {shown ? (
        <div className="n6-detail">
          <figure>{shown.image ? <img src={media(shown.image)} alt={shown.name} /> : null}</figure>
          <div className="t">
            <span className="mono k">{sub ? cat?.name : "Ders"}</span>
            <h3 className="disp">{shown.name}</h3>
            <p>{shown.description}</p>
          </div>
        </div>
      ) : (
        <div className="n6-detail" style={{ display: "grid", placeItems: "center", color: "var(--muted)", gridTemplateColumns: "1fr" }}>Bir ders seçin</div>
      )}
    </div>
  );
}

