import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { BookOpen, Home, SlidersHorizontal, X, FileText } from "lucide-react";
import "./GlobalQuickSettings.css";

/**
 * The Home screen already owns its full drag-up Quick Settings sheet.
 * This compact, app-level entry point exposes the same core navigation
 * everywhere else without duplicating Home's existing sheet and actions.
 */
export default function GlobalQuickSettings() {
  const location = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  // Home keeps its original Quick Settings interaction and actions.
  if (location.pathname === "/") return null;

  return (
    <div className="global-quick-settings">
      {open && (
        <>
          <button
            type="button"
            className="global-quick-settings-backdrop"
            aria-label="Close quick settings"
            onClick={() => setOpen(false)}
          />
          <section
            className="global-quick-settings-panel"
            id="global-quick-settings-panel"
            aria-label="Quick settings"
            aria-modal="false"
          >
            <div className="global-quick-settings-heading">
              <div>
                <span><span className="sheng-wordmark" aria-label="Sheng"><span>S</span><span>H</span><span>E</span><span>N</span><span>G</span></span> MENU</span>
                <h2>Quick settings</h2>
              </div>
              <button
                type="button"
                className="global-quick-settings-close"
                onClick={() => setOpen(false)}
                aria-label="Close quick settings"
              >
                <X size={18} />
              </button>
            </div>

            <Link to="/" className="global-quick-settings-item">
              <span className="global-quick-settings-icon"><Home size={18} /></span>
              <span><strong>Main screen</strong><small>Back to Sheng search</small></span>
              <span className="global-quick-settings-arrow">↗</span>
            </Link>

            <Link to="/catalogue" className="global-quick-settings-item">
              <span className="global-quick-settings-icon"><BookOpen size={18} /></span>
              <span><strong>Explore dictionary</strong><small>Browse words and meanings</small></span>
              <span className="global-quick-settings-arrow">↗</span>
            </Link>

            <Link to="/terms" className="global-quick-settings-item">
              <span className="global-quick-settings-icon"><FileText size={18} /></span>
              <span><strong>Terms of use</strong><small>Read Sheng's terms</small></span>
              <span className="global-quick-settings-arrow">↗</span>
            </Link>

            <p className="global-quick-settings-foot">✦ READING THE STREETS</p>
          </section>
        </>
      )}

      <button
        type="button"
        className={`global-quick-settings-trigger ${open ? "is-open" : ""}`}
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="global-quick-settings-panel"
        aria-label={open ? "Close quick settings" : "Open quick settings"}
      >
        {open ? <X size={19} /> : <SlidersHorizontal size={19} />}
        <span>Quick settings</span>
      </button>
    </div>
  );
}
