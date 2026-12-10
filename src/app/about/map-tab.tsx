"use client";

import { useEffect, useState } from "react";
import s from "./about.module.css";

// Barrio Logan, San Diego. Swap for the studio's exact location once the address is public.
const MAP_SRC =
  "https://www.openstreetmap.org/export/embed.html?bbox=-117.1560%2C32.6905%2C-117.1330%2C32.7045&layer=mapnik";
const DIRECTIONS = "https://www.google.com/maps/search/?api=1&query=Barrio+Logan+San+Diego";

/** The pink "view map" tab on the About hero. Opens a map panel over the photo (Figma comment). */
export function MapTab() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        type="button"
        className={`${s.mapTab} ${open ? s.mapTabOpen : ""}`}
        aria-expanded={open}
        aria-controls="about-map"
        onClick={() => setOpen(!open)}
      >
        <span>{open ? "close map" : "view map"}</span>
        <span aria-hidden className={s.mapChevron}>›</span>
      </button>
      <div id="about-map" className={`${s.mapPanel} ${open ? s.mapPanelOpen : ""}`} aria-hidden={!open}>
        <div className={s.mapPanelInner}>
          {open && <iframe title="Map of Barrio Logan, San Diego" src={MAP_SRC} loading="lazy" className={s.mapFrame} />}
          <div className={s.mapCaption}>
            <p className="display-s">Barrio Logan, San Diego</p>
            <p className="small">Exact address — TBD. Arrival details are emailed the day before your booking.</p>
            <a className="action pink" href={DIRECTIONS} target="_blank" rel="noreferrer" tabIndex={open ? 0 : -1}>
              <span>Get directions</span>
              <span className="arrow" aria-hidden>↗</span>
            </a>
          </div>
        </div>
      </div>
    </>
  );
}
