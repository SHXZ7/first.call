import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  Check,
  Copy,
  Eye,
  FilePlus2,
  Link2,
  Plus,
  Printer,
  PencilLine,
  X,
} from "lucide-react";
import CallSheet from "./CallSheet";
import Editor from "./Editor";
import {
  STORAGE_KEY,
  blankSheet,
  decodeSheet,
  encodeSheet,
  exampleSheet,
  validateSheet,
  type Sheet,
} from "./sheet";

type InitialState = {
  sheet: Sheet;
  shared: boolean;
  error: string;
  saved: boolean;
};

function loadInitial(): InitialState {
  const fragment = window.location.hash;
  if (fragment.startsWith("#sheet=")) {
    const shared = decodeSheet(fragment.slice(7));
    if (shared) return { sheet: shared, shared: true, error: "", saved: false };
    return {
      sheet: blankSheet(),
      shared: true,
      error:
        "This shared link is incomplete or invalid. Ask the sender for a new link.",
      saved: false,
    };
  }
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed: unknown = JSON.parse(saved);
      if (validateSheet(parsed))
        return { sheet: parsed, shared: false, error: "", saved: true };
      return {
        sheet: blankSheet(),
        shared: false,
        error: "The saved draft could not be read. You can start a new sheet.",
        saved: false,
      };
    }
  } catch {
    return {
      sheet: blankSheet(),
      shared: false,
      error:
        "Browser storage is unavailable. You can still create, share and print this sheet.",
      saved: false,
    };
  }
  return { sheet: blankSheet(), shared: false, error: "", saved: false };
}

function Field({
  label,
  children,
  className = "",
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`field ${className}`}>
      <span>{label}</span>
      {children}
    </label>
  );
}

export default function App() {
  const [initial] = useState(loadInitial);
  const [sheet, setSheet] = useState(initial.sheet);
  const [shared, setShared] = useState(initial.shared);
  const [error, setError] = useState(initial.error);
  const [preview, setPreview] = useState(false);
  const [mobileSheet, setMobileSheet] = useState(false);
  const [mobileSection, setMobileSection] = useState<'shoot' | 'scenes' | 'cast' | 'notes'>('shoot');
  const mobileSections = useRef<HTMLElement>(null);
  const [modal, setModal] = useState<"share" | "new" | null>(null);
  const [shareUrl, setShareUrl] = useState("");
  const [notice, setNotice] = useState("");
  const shareInput = useRef<HTMLInputElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const dirty = useRef(initial.saved);

  useEffect(() => {
    if (shared) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sheet));
    } catch {
      setError(
        "This browser could not save your draft. Keep a share link or print a copy before closing.",
      );
    }
  }, [sheet, shared]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 4500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!modal) return;
    previousFocus.current = document.activeElement as HTMLElement;
    modalRef.current?.querySelector<HTMLElement>("button, input")?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setModal(null);
      if (event.key !== "Tab") return;
      const focusable = modalRef.current?.querySelectorAll<HTMLElement>(
        "button, input, a[href]",
      );
      if (!focusable?.length) return;
      const first = focusable[0],
        last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      }
      if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("keydown", handleKey);
      previousFocus.current?.focus();
    };
  }, [modal]);

  function update(next: Sheet) {
    dirty.current = true;
    setSheet(next);
  }
  function openShare() {
    const url = `${window.location.origin}${window.location.pathname}#sheet=${encodeSheet(sheet)}`;
    if (url.length > 100_000) {
      setError(
        "This sheet is too large for a share link. Use Print to save a PDF instead.",
      );
      return;
    }
    setShareUrl(url);
    setModal("share");
  }
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setNotice("Link copied. Ready for the crew.");
      setModal(null);
    } catch {
      shareInput.current?.focus();
      shareInput.current?.select();
      setNotice("Select and copy the link below.");
    }
  }
  function startNew() {
    update(blankSheet());
    setPreview(false);
    setMobileSheet(false);
    setMobileSection('shoot');
    setModal(null);
    setNotice("A fresh sheet, ready for your next shoot.");
  }
  function useExample() {
    if (
      dirty.current &&
      !window.confirm("Replace the current draft with the example sheet?")
    )
      return;
    update(exampleSheet());
    setNotice("Example loaded. Make it your own.");
  }
  function editCopy() {
    try {
      if (
        localStorage.getItem(STORAGE_KEY) &&
        !window.confirm(
          "Replace the draft saved in this browser with a copy of this sheet?",
        )
      )
        return;
    } catch {
      setError(
        "Browser storage is unavailable. This copy will be available for this session.",
      );
    }
    history.replaceState(
      null,
      "",
      window.location.pathname + window.location.search,
    );
    setShared(false);
    setPreview(false);
    setError("");
    dirty.current = true;
  }

  const hasContent = Boolean(
    sheet.title ||
      sheet.location ||
      sheet.address ||
      sheet.date ||
      sheet.callTime ||
      sheet.notes ||
      sheet.scenes.length ||
      sheet.cast.length,
  );

  function selectMobileSection(section: typeof mobileSection) {
    setMobileSection(section);
    if (mobileSections.current && mobileSections.current.getBoundingClientRect().top < 0) {
      mobileSections.current.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }

  function selectMobileView(showSheet: boolean) {
    setMobileSheet(showSheet);
    setPreview(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  return (
    <>
      <header className="app-header">
        <a
          className="brand"
          href={window.location.pathname}
          aria-label="First call home"
        >
          first call<span className="brand-period">.</span>
        </a>
        <span className="brand-caption">A little order. A great shoot.</span>
        <div className="header-actions">
          {shared ? (
            <button className="button secondary" onClick={editCopy}>
              <Copy size={15} /> Edit a copy
            </button>
          ) : (
            <button
              className="button new-button"
              onClick={() => (hasContent ? setModal("new") : startNew())}
            >
              <Plus size={16} /> New sheet
            </button>
          )}
        </div>
      </header>

      {error && (
        <div className="error-banner" role="alert">
          {error}
          <button onClick={() => setError("")} aria-label="Dismiss message">
            <X size={16} />
          </button>
        </div>
      )}
      <main className={`workspace ${preview || shared ? "preview-mode" : ""} ${!shared ? 'mobile-workspace' : ''} ${mobileSheet ? 'mobile-sheet-view' : ''}`}>
        <div className="page-heading">
          <div>
            <div className="eyebrow">
              <span />{" "}
              {shared ? "READY FOR THE CREW" : "LESS CHAOS. MORE ACTION."}
            </div>
            <h1>
              {shared ? (
                "See you on set."
              ) : (
                <>
                  Your shoot, on one page<span className="brand-period">.</span>
                </>
              )}
            </h1>
            <h1 className="mobile-sheet-title">Your call sheet.</h1>
            <p>
              {shared
                ? "One place for where to be and when."
                : "Bring the day together. Keep everyone in the loop."}
            </p>
          </div>
          <div className="page-actions">
            {!shared && (
              <button
                className="button secondary"
                onClick={() => setPreview(!preview)}
              >
                {preview ? <ArrowLeft size={15} /> : <Eye size={16} />}
                {preview ? "Back to editor" : "View call sheet"}
              </button>
            )}
            <button
              className="button secondary print-button"
              onClick={() => window.print()}
            >
              <Printer size={16} />
              <span>Print</span>
            </button>
            <button className="button primary" onClick={openShare}>
              <Link2 size={16} />
              Share call sheet
            </button>
          </div>
        </div>

        {shared && (
          <div className="shared-banner">
            <Link2 size={15} />
            <span>
              You’re viewing a shared snapshot. Changes to the original won’t
              update this link.
            </span>
          </div>
        )}

        {!shared && !preview && (
          <nav className="progress-bar" aria-label="Call sheet sections">
            <a href="#shoot-details">
              <b>1</b> Shoot details
            </a>
            <i />
            <a href="#scenes-cast">
              <b>2</b> Scenes & cast
            </a>
            <i />
            <button onClick={() => setPreview(true)}>
              <b>3</b> Ready to roll
            </button>
          </nav>
        )}
        {!shared && !preview && <nav className="mobile-section-nav" aria-label="Edit sections" ref={mobileSections}>
          {([
            ['shoot', 'Shoot', 'shoot-details', null],
            ['scenes', 'Scenes', 'scenes-cast', sheet.scenes.length],
            ['cast', 'Cast', 'cast-calls', sheet.cast.length],
            ['notes', 'Notes', 'crew-notes', null],
          ] as const).map(([section, label, target, count]) => <button
            key={section}
            aria-pressed={mobileSection === section}
            aria-controls={target}
            onClick={() => selectMobileSection(section)}
          >{label}{count !== null && <span>{count}</span>}</button>)}
        </nav>}
        <div className="work-grid">
          {!preview && !shared && (
            <Editor sheet={sheet} update={update} useExample={useExample} activeSection={mobileSection} />
          )}

          <section className="preview-panel" aria-label="Call sheet preview">
            <div className="preview-toolbar">
              <span>
                <span className="live-dot" />
                {shared
                  ? "SHARED CALL SHEET"
                  : preview || mobileSheet
                    ? "YOUR CALL SHEET"
                    : "LIVE PREVIEW"}
              </span>
            </div>
            <CallSheet sheet={sheet} />
            {!shared && !preview && (
              <p className="preview-caption">
                <Check size={15} /> Everything in time order{" "}
                <span>Good on any screen.</span>
              </p>
            )}
            {!shared && !preview && (
              <div className="preview-bottom">
                <span className="sun-mark">✳</span>
                <div>
                  <strong>One page. Everyone on the same page.</strong>
                  <p>Your call sheet updates as you go. No extra steps.</p>
                </div>
              </div>
            )}
          </section>
        </div>
        <footer className="app-footer">
          <span>Made for the people behind the camera.</span>
          <span>FIRST CALL · A BETTER SHOOT DAY</span>
        </footer>
      </main>

      {!shared && <nav className="mobile-view-nav" aria-label="Call sheet views">
        <button aria-pressed={!mobileSheet && !preview} onClick={() => selectMobileView(false)}><PencilLine size={19} /><span>Edit details</span></button>
        <button aria-pressed={mobileSheet || preview} onClick={() => selectMobileView(true)}><Eye size={20} /><span>Call sheet</span></button>
        <button className="mobile-share" onClick={openShare}><Link2 size={19} /><span>Share</span></button>
      </nav>}

      {notice && (
        <div className="toast" role="status">
          <Check size={16} />
          {notice}
        </div>
      )}
      {modal && (
        <div
          className="modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModal(null);
          }}
        >
          <div
            className="modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            ref={modalRef}
          >
            <button
              className="modal-close icon-button"
              onClick={() => setModal(null)}
              aria-label="Close dialog"
            >
              <X size={19} />
            </button>
            <div className="modal-icon">
              {modal === "share" ? (
                <Link2 size={24} />
              ) : (
                <FilePlus2 size={24} />
              )}
            </div>
            <h2 id="modal-title">
              {modal === "share"
                ? "Get everyone on the same page."
                : "Start a new shoot?"}
            </h2>
            {modal === "share" ? (
              <>
                <p>
                  Anyone with this link can view this version of your call
                  sheet. Send a new link after making changes.
                </p>
                <Field label="Share link">
                  <input
                    ref={shareInput}
                    value={shareUrl}
                    readOnly
                    onFocus={(e) => e.target.select()}
                  />
                </Field>
                {shareUrl.length > 8000 && (
                  <p className="share-warning">
                    This sheet creates a long link that some messaging apps may
                    shorten. Printing a PDF is another way to share it.
                  </p>
                )}
                <button
                  className="button primary full-width"
                  onClick={copyLink}
                >
                  <Copy size={16} />
                  Copy share link
                </button>
                <p className="modal-note">
                  Only include details you’re comfortable sharing.
                </p>
              </>
            ) : (
              <>
                <p>
                  This replaces your current browser draft. Share or print it
                  first if you’d like to keep a copy.
                </p>
                <div className="modal-actions">
                  <button
                    className="button secondary"
                    onClick={() => setModal(null)}
                  >
                    Keep editing
                  </button>
                  <button className="button primary" onClick={startNew}>
                    Start new sheet
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
