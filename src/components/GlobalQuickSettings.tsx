import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { BookPlus, Crown, History, Info, MessageSquarePlus, ScrollText, SlidersHorizontal, X } from "lucide-react";
import "./GlobalQuickSettings.css";

/**
 * The Home screen already owns its full drag-up Quick Settings sheet.
 * This compact, app-level entry point exposes the same core navigation
 * everywhere else without duplicating Home's existing sheet and actions.
 */
export default function GlobalQuickSettings() {
  const location = useLocation();
  const navigate = useNavigate();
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

  // Home retains its original drag-up sheet, which already exposes these six actions.
  if (location.pathname === "/") return null;

  const openHomeAction = (quickAction: string) => {
    setOpen(false);
    navigate("/", { state: { quickAction } });
  };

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

            <button type="button" className="global-quick-settings-item global-quick-settings-new" onClick={() => openHomeAction("new-chat")}>
              <span className="global-quick-settings-icon"><MessageSquarePlus size={18} /></span>
              <span><strong>New Chat</strong><small>Start a fresh Sheng search</small></span>
              <span className="global-quick-settings-arrow">↗</span>
            </button>

            <button type="button" className="global-quick-settings-item global-quick-settings-rada" onClick={() => openHomeAction("subscribe")}>
              <span className="global-quick-settings-icon"><Crown size={18} /></span>
              <span><strong>Kaa Rada</strong><small>Get updates when Sheng drops</small></span>
              <span className="global-quick-settings-arrow">↗</span>
            </button>

            <button type="button" className="global-quick-settings-item global-quick-settings-history" onClick={() => openHomeAction("history")}>
              <span className="global-quick-settings-icon"><History size={18} /></span>
              <span><strong>History</strong><small>Return to previous conversations</small></span>
              <span className="global-quick-settings-arrow">↗</span>
            </button>

            <button type="button" className="global-quick-settings-item global-quick-settings-about" onClick={() => openHomeAction("about")}>
              <span className="global-quick-settings-icon"><Info size={18} /></span>
              <span><strong>About</strong><small>Learn about Sheng</small></span>
              <span className="global-quick-settings-arrow">↗</span>
            </button>

            <button type="button" className="global-quick-settings-item global-quick-settings-suggest" onClick={() => openHomeAction("suggest")}>
              <span className="global-quick-settings-icon"><BookPlus size={18} /></span>
              <span><strong>Suggest New Sheng</strong><small>Add a word to the streets' dictionary</small></span>
              <span className="global-quick-settings-arrow">↗</span>
            </button>

            <button type="button" className="global-quick-settings-item global-quick-settings-terms" onClick={() => { setOpen(false); navigate("/terms"); }}>
              <span className="global-quick-settings-icon"><ScrollText size={18} /></span>
              <span><strong>Terms Of Use</strong><small>Read the terms and conditions</small></span>
              <span className="global-quick-settings-arrow">↗</span>
            </button>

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
