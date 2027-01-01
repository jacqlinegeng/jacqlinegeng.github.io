import { useEffect } from "react";
import { initPortfolio } from "../portfolio/app";
import signature from "../portfolio/jacqline-signature.svg?raw";
import "@fontsource/cormorant-garamond/latin-400.css";
import "@fontsource/cormorant-garamond/latin-500.css";
import "@fontsource/cormorant-garamond/latin-400-italic.css";
import "@fontsource/cormorant-garamond/latin-500-italic.css";
import "@fontsource/figtree/latin-400.css";
import "@fontsource/figtree/latin-500.css";
import "../portfolio/portfolio.css";

/**
 * Terminal + diary portfolio.
 * The static shell is rendered here; all page content, the boot
 * sequence, routing (#about, #projects, …) and interactions are
 * driven by src/portfolio/app.ts against this DOM.
 */
const Portfolio = () => {
  useEffect(() => {
    initPortfolio();
  }, []);

  return (
    <>
      {/* ============ TERMINAL (home) ============ */}
      <div id="terminal-screen" className="screen active">
        <div className="terminal">
          <div className="term-bar">
            <div className="term-dots">
              <i></i>
              <i></i>
              <i></i>
            </div>
            <div className="term-title">
              <b>jacqline&apos;s terminal</b>
            </div>
            <button type="button" id="term-motion">Skip animation</button>
          </div>
          <div className="term-body" id="term-body"></div>
          <div className="hint" id="term-hint">
            type freely · click an option to enter
          </div>
        </div>
      </div>

      {/* ============ SITE (diary + notion nav) ============ */}
      <div id="site-screen" className="screen">
        <aside className="sidebar">
          {/* The signature is a trusted local file that carries its own label. */}
          <button
            type="button"
            className="brand"
            id="brand"
            title="back to terminal"
            dangerouslySetInnerHTML={{ __html: signature }}
          />

          <nav className="side-nav" id="side-nav" aria-label="Pages" />

          <div className="side-foot">
            <div className="settings">
              <button type="button" id="mode">
                <svg viewBox="0 0 24 24" aria-hidden="true" />
                <span className="label" />
              </button>
              <button type="button" id="falling">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 19Q1 6 16 3l-1 4 5-2Q22 19 5 19ZM3 22l10-11" />
                </svg>
                <span className="label" />
              </button>
              <button type="button" id="back-term">
                <span className="glyph" aria-hidden="true">↩</span>
                <span className="label">back to terminal</span>
              </button>
            </div>
            <div className="side-socials" id="side-socials"></div>
          </div>
        </aside>

        <main className="content">
          <div id="page-content"></div>
        </main>
      </div>
      <div id="petals" aria-hidden="true" />
    </>
  );
};

export default Portfolio;
