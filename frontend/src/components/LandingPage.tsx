import { useEffect, useState } from "react";
import HowItWorksPlayer from "./HowItWorksPlayer";
import SilkWave from "./SilkWave";

interface LandingPageProps {
  onLaunch: () => void;
}

type LandingTab = "home" | "preview" | "steps" | "results" | "about";

const NAV_TABS: Array<{ id: LandingTab; label: string }> = [
  { id: "home", label: "Home" },
  { id: "preview", label: "Preview" },
  { id: "steps", label: "Steps" },
  { id: "results", label: "Results" },
  { id: "about", label: "About" },
];

const SARVAM_ENGINES = [
  { name: "Saaras v4", role: "Speech to text" },
  { name: "Dictate", role: "Memory dictation" },
  { name: "Document AI", role: "PDF & table reading" },
  { name: "Sarvam 105B", role: "Claim extraction" },
  { name: "Sarvam Prism", role: "Verdict scoring" },
  { name: "Bulbul", role: "11 voice read aloud" },
  { name: "Translate", role: "All 23 languages" },
];

const FLOW_STEPS = [
  {
    num: "01",
    tag: "23 langs",
    title: "Pick language",
    detail: "Tap your state · 11 with native voice.",
    icon: "globe",
  },
  {
    num: "02",
    tag: "Saaras + Dictate",
    title: "Add the pitch",
    detail: "Record up to 1 min, upload, or dictate.",
    icon: "mic",
  },
  {
    num: "03",
    tag: "Doc AI",
    title: "Add the paper",
    detail: "PDF or photos, up to 150 pages.",
    icon: "doc",
  },
  {
    num: "04",
    tag: "Review",
    title: "Confirm claims",
    detail: "Edit, delete, or add any promise.",
    icon: "check",
  },
  {
    num: "05",
    tag: "Python + Prism",
    title: "Check the facts",
    detail: "Numbers & wording checked together.",
    icon: "code",
  },
  {
    num: "06",
    tag: "Proof",
    title: "Hear proof & act",
    detail: "Clip, page quote, translate, letter.",
    icon: "play",
  },
];

function StepIcon({ name }: { name: string }) {
  switch (name) {
    case "globe":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
          <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" stroke="currentColor" strokeWidth="1.6" />
        </svg>
      );
    case "mic":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" strokeWidth="1.8" />
          <path d="M5 11a7 7 0 0 0 14 0M12 18v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "doc":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7l-5-5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M14 2v5h5M8 13h8M8 17h5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case "check":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M9 11l3 3 8-8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "code":
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path d="M8 9l-4 3 4 3M16 9l4 3-4 3M13.5 6l-3 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    default:
      return (
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
          <path d="M10 8.5l6 3.5-6 3.5v-7Z" fill="currentColor" />
        </svg>
      );
  }
}

const BUILDER_LINKS = [
  { label: "LinkedIn", href: "https://linkedin.com/in/krishna203ker" },
  { label: "GitHub", href: "https://github.com/2KRISHNAYADAV" },
  { label: "Portfolio", href: "https://er-krishna-yadav.vercel.app" },
  { label: "Kaggle", href: "https://www.kaggle.com/krishnayadav456wrsty" },
  { label: "LeetCode", href: "https://leetcode.com/u/krishnadyvansy58/" },
  { label: "Email", href: "mailto:darya780945@gmail.com" },
];

function parseHashTab(): LandingTab {
  const h = window.location.hash.replace("#", "").toLowerCase();
  if (h === "preview" || h === "steps" || h === "results" || h === "about") return h;
  return "home";
}

export default function LandingPage({ onLaunch }: LandingPageProps) {
  const [activeTab, setActiveTab] = useState<LandingTab>(() => parseHashTab());

  useEffect(() => {
    const onHash = () => setActiveTab(parseHashTab());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  function openTab(tab: LandingTab) {
    setActiveTab(tab);
    window.history.replaceState(null, "", tab === "home" ? window.location.pathname : `#${tab}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="landing-page glass-canvas landing-tabbed">
      {/* Ambient Glass Backdrop Orbs */}
      <div className="glass-orb orb-peach" aria-hidden="true" />
      <div className="glass-orb orb-sky" aria-hidden="true" />
      <div className="glass-orb orb-mint" aria-hidden="true" />
      <div className="glass-orb orb-indigo" aria-hidden="true" />

      {/* Detached Floating Glass Navigation (Page Switcher) */}
      <header className="landing-nav-wrap">
        <div className="landing-nav glass-surface">
          <button
            type="button"
            className="brand-home-btn"
            onClick={() => openTab("home")}
            aria-label="Go to BolaLikha home"
          >
            <span className="brand-wordmark">BolaLikha</span>
            <span className="brand-divider" aria-hidden="true">×</span>
            <img
              src="/sarvam-logo.png"
              alt="Sarvam"
              className="sarvam-logo sarvam-logo-dark"
            />
          </button>

          <nav className="landing-nav-tabs" aria-label="Landing pages">
            {NAV_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                className={activeTab === t.id ? "nav-tab-btn active" : "nav-tab-btn"}
                aria-current={activeTab === t.id ? "page" : undefined}
                onClick={() => openTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </nav>

          <div className="nav-right-group">
            <span className="nav-rec-badge" aria-hidden="true" title="Voice-ready">
              <span className="nav-rec-dot" />
              <span className="nav-rec-bars">
                <span />
                <span />
                <span />
                <span />
              </span>
            </span>
            <button type="button" className="pill-dark nav-launch-btn" onClick={onLaunch}>
              Open checker
            </button>
          </div>
        </div>

        {/* Mobile Tab Bar so every section is 1 tap away on phones too */}
        <nav className="mobile-tab-bar glass-surface" aria-label="Mobile page tabs">
          {NAV_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={activeTab === t.id ? "nav-tab-btn active" : "nav-tab-btn"}
              aria-current={activeTab === t.id ? "page" : undefined}
              onClick={() => openTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>

      {/* Active Page Content (1 Focused Screen — Zero Endless Scrolling) */}
      <main className="landing-main">
        {activeTab === "home" && (
          <section key="tab-home" className="hero-aura landing-view-enter hero-tab-home">
            <div className="hero-stage">
              <button
                type="button"
                className="hero-mascot-btn"
                onClick={() => openTab("preview")}
                aria-label="Open walkthrough preview"
              >
                <div className="mascot-stage">
                  <span className="mascot-halo" aria-hidden="true" />
                  <span className="mascot-ring mascot-ring-1" aria-hidden="true" />
                  <span className="mascot-ring mascot-ring-2" aria-hidden="true" />
                  <span className="mascot-bob">
                    <img
                      src="/bolalikha-mascot.gif"
                      alt="BolaLikha animated buddy"
                      className="mascot-img"
                      decoding="async"
                      draggable={false}
                    />
                  </span>
                  <span className="mascot-shadow" aria-hidden="true" />
                </div>
              </button>

              <div className="hero-inner hero-choreo">
                <div className="eyebrow-pill glass-pill hero-seq-1">
                  <span className="eyebrow-dot" aria-hidden="true" />
                  Insurance · Loans · Fixed Deposits
                </div>

                <h1 className="hero-title hero-seq-2">
                  They said it.
                  <br />
                  <em className="hero-title-accent">Is it written?</em>
                </h1>

                <p className="hero-sub hero-seq-3">
                  Record up to 1 minute of the pitch. Upload the policy. See the exact page line
                  and numbers side by side, before your 30 day window closes.
                </p>

                <div className="hero-ctas hero-seq-4">
                  <button type="button" className="pill-dark pill-lg pill-sheen" onClick={onLaunch}>
                    Check a document
                  </button>
                  <button
                    type="button"
                    className="pill-light pill-lg glass-pill"
                    onClick={() => openTab("preview")}
                  >
                    See how it works
                  </button>
                </div>

                <p className="hero-meta hero-seq-5">
                  No sign-up · 23 languages · Fictional 4 page sample included · Files deleted on reset
                </p>
              </div>

              <div className="hero-stage-spacer" aria-hidden="true" />
            </div>

            <div className="engine-strip glass-surface">
              <div className="engine-strip-label">
                Built with 7 live Sarvam services
              </div>
              <div className="engine-row">
                {SARVAM_ENGINES.map((e) => (
                  <div key={e.name} className="engine-item">
                    <strong>{e.name}</strong>
                    <span>{e.role}</span>
                  </div>
                ))}
              </div>
            </div>

            <SilkWave className="hero-wave-bottom" />
          </section>
        )}

        {activeTab === "preview" && (
          <section key="tab-preview" className="landing-section landing-tab-section preview-tab-fit landing-view-enter">
            <div className="section-head compact-head preview-head">
              <span className="section-kicker">Preview</span>
              <h2>How a claim gets checked</h2>
              <p>Audio timestamps, page quotes, Python checks, and a deadline.</p>
            </div>
            <HowItWorksPlayer />
            <div className="tab-next-bar">
              <button type="button" className="pill-light glass-pill btn-compact" onClick={() => openTab("steps")}>
                See all 6 steps →
              </button>
              <button type="button" className="pill-dark btn-compact" onClick={onLaunch}>
                Check a document
              </button>
            </div>
          </section>
        )}

        {activeTab === "steps" && (
          <section key="tab-steps" className="landing-section landing-tab-section steps-tab-fit landing-view-enter">
            <div className="section-head compact-head steps-head">
              <span className="section-kicker">How it works</span>
              <h2>Six quick steps to proof</h2>
              <p>Simple enough for anyone, no legal English required.</p>
            </div>

            <div className="steps-rail-wrap" aria-hidden="true">
              <div className="steps-rail-pulse" />
            </div>

            <div className="steps-visual-grid">
              {FLOW_STEPS.map((s, idx) => (
                <article
                  key={s.num}
                  className="step-tile glass-surface"
                  style={{ animationDelay: `${idx * 65}ms` }}
                >
                  <div className="step-tile-top">
                    <span className={`step-icon-orb orb-c-${idx + 1}`}>
                      <StepIcon name={s.icon} />
                    </span>
                    <span className="step-tile-num">{s.num}</span>
                    <span className="flow-tag">{s.tag}</span>
                  </div>
                  <h3>{s.title}</h3>
                  <p>{s.detail}</p>
                </article>
              ))}
            </div>

            <div className="trust-strip-glass glass-surface">
              <div className="trust-item">
                <strong>4 clear verdicts</strong>
                <span>Written · Otherwise · Not found · Unclear</span>
              </div>
              <div className="trust-sep" aria-hidden="true" />
              <div className="trust-item">
                <strong>Python checks math</strong>
                <span>Conflicts always stay Unclear</span>
              </div>
              <div className="trust-sep" aria-hidden="true" />
              <div className="trust-item">
                <strong>Private by default</strong>
                <span>IDs masked · files deleted on reset</span>
              </div>
            </div>

            <div className="tab-next-bar">
              <button type="button" className="pill-light glass-pill btn-compact" onClick={() => openTab("results")}>
                See measured results →
              </button>
              <button type="button" className="pill-dark btn-compact" onClick={onLaunch}>
                Check a document
              </button>
            </div>
          </section>
        )}

        {activeTab === "results" && (
          <section key="tab-results" className="landing-section landing-tab-section results-tab-fit landing-view-enter">
            <div className="prototype-notice glass-surface" role="note">
              <span className="proto-pill">Hackathon Prototype Only</span>
              <p>
                These evaluation metrics are shown strictly for the{" "}
                <strong>Sarvam AI Year-End Hackathon 2026</strong> review. Not a live
                production guarantee. Prototype notes will be removed or replaced before any
                public release.
              </p>
            </div>

            <div className="metric-band glass-surface results-band-compact">
              <div className="results-copy">
                <span className="section-kicker">Measured on live Sarvam Prism</span>
                <h2>Tested on 40 draft pairs.</h2>
                <p className="muted">
                  Synthetic claim-passage pairs pending independent human review. Adding Python
                  number checks and safety gates lifted accuracy from{" "}
                  <strong>80.0%</strong> (Prism alone) to <strong>87.5%</strong>, with{" "}
                  <strong>zero</strong> swaps between <em>Written</em> and{" "}
                  <em>Paper says otherwise</em>.
                </p>
              </div>
              <div className="metric-stats results-stats">
                <div className="metric-stat">
                  <strong>87.5%</strong>
                  <span>Accuracy (35/40)</span>
                </div>
                <div className="metric-stat">
                  <strong>84.6%</strong>
                  <span>Contradicted precision</span>
                </div>
                <div className="metric-stat">
                  <strong>23</strong>
                  <span>Languages (11 voice)</span>
                </div>
              </div>
            </div>

            <div className="trust-strip-glass glass-surface">
              <div className="trust-item">
                <strong>+7.5 pts vs Prism alone</strong>
                <span>80.0% → 87.5% with Python checks</span>
              </div>
              <div className="trust-sep" aria-hidden="true" />
              <div className="trust-item">
                <strong>0 cross-confusion</strong>
                <span>Written ↔ Contradicted swaps: 0</span>
              </div>
              <div className="trust-sep" aria-hidden="true" />
              <div className="trust-item">
                <strong>35 / 35 tests pass</strong>
                <span>Live APIs verified end-to-end</span>
              </div>
            </div>

            <div className="tab-next-bar">
              <button type="button" className="pill-light glass-pill btn-compact" onClick={() => openTab("about")}>
                About &amp; prototype scope →
              </button>
              <button type="button" className="pill-dark btn-compact" onClick={onLaunch}>
                Try sample checker
              </button>
            </div>
          </section>
        )}

        {activeTab === "about" && (
          <section key="tab-about" className="landing-section landing-tab-section landing-view-enter">
            <div className="section-head compact-head">
              <span className="section-kicker">About</span>
              <h2>The builder &amp; the platform</h2>
              <p>
                Created as an independent project for the Sarvam AI Year-End Hackathon 2026 under{" "}
                <strong>Save More Money</strong>.
              </p>
            </div>

            <div className="about-grid">
              <article className="about-card glass-surface">
                <div className="about-builder-head">
                  <img
                    src="/krishna-yadav.jpg"
                    alt="Krishna Yadav"
                    className="about-avatar"
                    decoding="async"
                  />
                  <div>
                    <span className="about-role-tag">Independent Builder</span>
                    <h3>Krishna Yadav</h3>
                    <p className="about-sub">
                      Final-year B.Tech CSE · Parul University (2027) · Vadodara &amp; Surat
                    </p>
                  </div>
                </div>

                <p className="about-bio">
                  I&rsquo;m a Computer Science student who enjoys turning real world problems into
                  clean, trustworthy software. I built BolaLikha end to end so everyday buyers and
                  families can check spoken financial promises against the actual document, in
                  plain language, with verifiable proof.
                </p>

                <div className="about-highlights">
                  <span>Kaggle Medalist</span>
                  <span>250+ LeetCode</span>
                  <span>Python · FastAPI · React</span>
                </div>

                <div className="about-links" aria-label="Krishna Yadav links">
                  {BUILDER_LINKS.map((link) => (
                    <a
                      key={link.label}
                      href={link.href}
                      className="about-link-pill"
                      target={link.href.startsWith("mailto:") ? undefined : "_blank"}
                      rel={link.href.startsWith("mailto:") ? undefined : "noopener noreferrer"}
                    >
                      {link.label}
                    </a>
                  ))}
                </div>
              </article>

              <article className="about-card about-sarvam-card glass-surface">
                <div className="about-sarvam-head">
                  <img
                    src="/sarvam-logo.png"
                    alt="Sarvam AI"
                    className="about-sarvam-logo"
                  />
                  <span className="about-role-tag about-role-sarvam">Hackathon 2026</span>
                </div>

                <h3>Built with Sarvam AI</h3>
                <p className="about-bio">
                  Sarvam AI builds India&rsquo;s full stack sovereign AI platform, designed from
                  the ground up for Indian languages, natural voice, and practical population scale
                  tools. For the <strong>Save More Money</strong> track, BolaLikha connects{" "}
                  <strong>7 live Sarvam services</strong> into one honest evidence flow.
                </p>

                <div className="about-highlights">
                  <span>Saaras v4</span>
                  <span>Dictate</span>
                  <span>Document AI</span>
                  <span>Sarvam 105B</span>
                  <span>Sarvam Prism</span>
                  <span>Bulbul TTS</span>
                  <span>Sarvam Translate</span>
                </div>

                <div className="about-links">
                  <a
                    href="https://www.sarvam.ai"
                    className="about-link-pill about-link-dark"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Visit Sarvam AI →
                  </a>
                  <a
                    href="https://docs.sarvam.ai"
                    className="about-link-pill"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    API Docs
                  </a>
                </div>

                <p className="about-disclaimer">
                  Independent hackathon submission — not an official Sarvam AI product or
                  endorsement.
                </p>
              </article>
            </div>

            <article className="about-scope-card glass-surface">
              <div className="about-scope-head">
                <span className="proto-pill">Hackathon Prototype Notice</span>
                <strong>Built for demonstration only, not a finished public product</strong>
              </div>
              <p className="about-scope-text">
                BolaLikha is an independent submission for the{" "}
                <strong>Sarvam AI Year-End Hackathon 2026</strong> and is{" "}
                <strong>not intended for real financial, insurance, or legal decisions</strong>.
                Hackathon benchmark numbers and future concepts are omitted from the main app
                flow and will be removed or replaced before any real-world release.
              </p>
              <div className="about-scope-cols">
                <div>
                  <strong>What works today</strong>
                  <span>
                    Checks audio or remembered claims against PDFs/photos (up to 150 pages /
                    50 MB) using 7 live Sarvam APIs, Python number &amp; quote verification,
                    audio timeline, WhatsApp family summary, and a 30-day free-look draft.
                  </span>
                </div>
                <div>
                  <strong>Intentionally excluded</strong>
                  <span>
                    No user accounts, no live call recording/interception, no product
                    recommendations, no automatic complaint filing, no fraud scores about people,
                    and &ldquo;not found&rdquo; is never shown as &ldquo;false.&rdquo;
                  </span>
                </div>
              </div>
            </article>
          </section>
        )}
      </main>

      <footer className="landing-footer">
        <div className="landing-footer-inner glass-surface">
          <div className="brand-lockup">
            <span className="brand-wordmark-sm">BolaLikha</span>
            <span className="brand-divider">·</span>
            <span className="muted">Save More Money · Sarvam Year-End Hackathon 2026</span>
          </div>
          <p className="muted">
            This is an information aid, not legal or financial advice.
          </p>
        </div>
      </footer>
    </div>
  );
}
