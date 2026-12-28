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
  { name: "Document AI", role: "PDF & table reading" },
  { name: "Sarvam 105B", role: "Claim extraction" },
  { name: "Sarvam Prism", role: "Verdict scoring" },
  { name: "Bulbul", role: "11-voice read-aloud" },
  { name: "Translate", role: "All 23 languages" },
];

const FLOW_STEPS = [
  {
    num: "01",
    tag: "23 languages",
    title: "Pick your language",
    detail: "Tap your state on the India map across 22 scheduled Indian languages and English (11 with native voice).",
  },
  {
    num: "02",
    tag: "Saaras v4",
    title: "Add what was said",
    detail: "Record in the browser, upload a WhatsApp voice note, or type from memory. Audio over 30s switches to batch mode automatically.",
  },
  {
    num: "03",
    tag: "Document AI",
    title: "Upload the document",
    detail: "Add a policy PDF or clear page photos (up to 150 pages, 50 MB each). Tables and page numbers stay intact.",
  },
  {
    num: "04",
    tag: "Review",
    title: "Check the extracted list",
    detail: "Read every promise pulled from the audio. Fix wording, delete noise, or add a line you remember before checking.",
  },
  {
    num: "05",
    tag: "Python + Prism",
    title: "Compare against the paper",
    detail: "Python checks rupees, lakhs, years, percentages, and negations alongside Prism. If they disagree, the result stays Unclear.",
  },
  {
    num: "06",
    tag: "Evidence",
    title: "Hear proof and act",
    detail: "Open any claim to play the exact clip, read the verified page line, translate it, hear questions aloud, or draft a 30-day letter.",
  },
];

const BUILDER_LINKS = [
  { label: "LinkedIn", href: "https://linkedin.com/in/krishna203ker" },
  { label: "GitHub", href: "https://github.com/2KRISHNAYADAV" },
  { label: "Portfolio", href: "https://er-krishna-yadav.vercel.app" },
  { label: "Kaggle", href: "https://www.kaggle.com/krishnayadav456wrsty" },
  { label: "LeetCode", href: "https://leetcode.com/u/krishnadyvansy58/" },
  { label: "Email", href: "mailto:darya780945@gmail.com" },
];

const FUTURE_CONCEPTS = [
  {
    num: "A",
    title: "More native voices & UI scripts",
    how: "Expand native read-aloud voices and translated screens beyond today's 11 voice-enabled languages to all 22 scheduled languages.",
  },
  {
    num: "B",
    title: "WhatsApp forwarding",
    how: "Forward a voice note and policy PDF in a single chat thread and receive a short evidence card back.",
  },
  {
    num: "C",
    title: "Family review links",
    how: "Share a temporary read-only link so a spouse, son, or daughter can read the same policy check together.",
  },
  {
    num: "D",
    title: "Rent & job-offer packs",
    how: "Reuse the exact same comparison engine with tailored checklists for rental agreements and salary offer letters.",
  },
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

          <button type="button" className="pill-dark nav-launch-btn" onClick={onLaunch}>
            Open checker
          </button>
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
                  Record the pitch. Upload the policy. See the exact page line and numbers side by
                  side — before your 30-day window closes.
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
                  No sign-up · 23 languages · Fictional 4-page sample included · Files deleted on reset
                </p>
              </div>

              <div className="hero-stage-spacer" aria-hidden="true" />
            </div>

            <div className="engine-strip glass-surface">
              <div className="engine-strip-label">
                Built with 6 live Sarvam services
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
          <section key="tab-steps" className="landing-section landing-tab-section landing-view-enter">
            <div className="section-head compact-head">
              <span className="section-kicker">Six steps</span>
              <h2>From conversation to proof</h2>
              <p>
                Built so older buyers and families can double-check terms without decoding dense
                English fine print alone.
              </p>
            </div>

            <div className="flow-grid compact-flow-grid">
              {FLOW_STEPS.map((s) => (
                <article key={s.num} className="flow-card glass-surface">
                  <div className="flow-card-head">
                    <span className="flow-num">{s.num}</span>
                    <span className="flow-tag">{s.tag}</span>
                  </div>
                  <h3>{s.title}</h3>
                  <p>{s.detail}</p>
                </article>
              ))}
            </div>

            <div className="feature-grid compact-principles">
              <article className="feature-card glass-surface">
                <h3>Four plain verdicts</h3>
                <p><strong>Written</strong>, <strong>Paper says otherwise</strong>, <strong>Not found</strong>, or <strong>Unclear</strong>. Missing never means false.</p>
              </article>
              <article className="feature-card glass-surface">
                <h3>Numbers checked in Python</h3>
                <p>Normalizes lakhs, crores, years, Devanagari units, and negations. Disagreements stay <strong>Unclear</strong>.</p>
              </article>
              <article className="feature-card glass-surface">
                <h3>Private by default</h3>
                <p>IDs, PAN, emails, and phones masked in extracted text. Uploads wiped when you reset.</p>
              </article>
            </div>
          </section>
        )}

        {activeTab === "results" && (
          <section key="tab-results" className="landing-section landing-tab-section landing-view-enter">
            <div className="metric-band glass-surface">
              <div>
                <span className="section-kicker">Measured on live Prism</span>
                <h2>Tested on 40 draft pairs.</h2>
                <p className="muted">
                  Synthetic claim-passage pairs pending independent review. Zero swaps between{" "}
                  <em>Written</em> and <em>Paper says otherwise</em> (+7.5 pts vs Prism alone).
                </p>
              </div>
              <div className="metric-stats">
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

            <div className="sub-head-inline">
              <span className="section-kicker">Roadmap</span>
              <h3>Coming later</h3>
            </div>

            <div className="future-grid">
              {FUTURE_CONCEPTS.map((f) => (
                <article key={f.title} className="future-card glass-surface">
                  <span className="future-mark" aria-hidden="true">{f.num}</span>
                  <h3>{f.title}</h3>
                  <p>{f.how}</p>
                </article>
              ))}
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
                  I&rsquo;m a Computer Science student who enjoys turning real-world problems into
                  clean, trustworthy software. I built BolaLikha end-to-end so everyday buyers and
                  families can check spoken financial promises against the actual document — in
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
                  Sarvam AI builds India&rsquo;s full-stack sovereign AI platform — designed from
                  the ground up for Indian languages, natural voice, and practical population-scale
                  tools. For the <strong>Save More Money</strong> track, BolaLikha connects{" "}
                  <strong>6 live Sarvam services</strong> into one honest evidence flow.
                </p>

                <div className="about-highlights">
                  <span>Saaras v4</span>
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
