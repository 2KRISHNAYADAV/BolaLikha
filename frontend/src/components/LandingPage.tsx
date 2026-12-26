import HowItWorksPlayer from "./HowItWorksPlayer";

interface LandingPageProps {
  onLaunch: () => void;
}

const SARVAM_ENGINES = [
  { name: "Saaras v4", role: "Codemix speech-to-text" },
  { name: "Document AI", role: "OCR & table parsing" },
  { name: "Sarvam 105B", role: "Claims & questions" },
  { name: "Sarvam Prism", role: "Calibrated verdicts" },
  { name: "Bulbul TTS", role: "11-language voice" },
];

export default function LandingPage({ onLaunch }: LandingPageProps) {
  function scrollToWalkthrough() {
    const el = document.getElementById("how-it-works");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="landing-page">
      {/* Sticky Minimal Top Navigation */}
      <header className="landing-nav">
        <div className="landing-nav-inner">
          <div className="brand-lockup">
            <span className="brand-wordmark">BolaLikha</span>
            <span className="brand-divider" aria-hidden="true">×</span>
            <img
              src="/sarvam-logo.png"
              alt="Sarvam AI"
              className="sarvam-logo sarvam-logo-dark"
            />
          </div>
          <div className="landing-nav-actions">
            <button type="button" className="pill-ghost" onClick={scrollToWalkthrough}>
              How it works
            </button>
            <button type="button" className="pill-dark" onClick={onLaunch}>
              Open App →
            </button>
          </div>
        </div>
      </header>

      {/* Luminous Sunrise-to-Sky Hero (Inspired by Sarvam) */}
      <section className="hero-aura">
        <div className="hero-inner">
          {/* Ornamental Indian Flourish */}
          <svg
            className="hero-flourish"
            viewBox="0 0 260 36"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M10 24H106M154 24H250"
              stroke="rgba(255,255,255,0.85)"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <path
              d="M116 24C116 14 106 8 98 12C92 15 95 22 103 21C108 20 110 15 107 13"
              stroke="rgba(255,255,255,0.95)"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M124 22C122 13 116 6 111 4M121 20C115 12 106 8 99 8"
              stroke="rgba(255,255,255,0.9)"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path
              d="M144 24C144 14 154 8 162 12C168 15 165 22 157 21C152 20 150 15 153 13"
              stroke="rgba(255,255,255,0.95)"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M136 22C138 13 144 6 149 4M139 20C145 12 154 8 161 8"
              stroke="rgba(255,255,255,0.9)"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle cx="130" cy="24" r="3" fill="rgba(255,255,255,0.95)" />
          </svg>

          <div className="eyebrow-pill">
            Made in India · Built with Sarvam AI
          </div>

          <h1 className="hero-title">
            They said it.
            <br />
            <em>Is it written?</em>
          </h1>

          <p className="hero-sub">
            Compare spoken promises about insurance, loans, and deposits against
            the actual written document — across 11 Indian languages, with exact
            audio clips, page quotes, and numbers checked in Python.
          </p>

          <div className="hero-ctas">
            <button type="button" className="pill-dark pill-lg" onClick={onLaunch}>
              Start Checking Now →
            </button>
            <button
              type="button"
              className="pill-light pill-lg"
              onClick={scrollToWalkthrough}
            >
              ▶ Watch How It Works
            </button>
          </div>

          <p className="hero-meta">
            No login required · Audio &amp; PDF deleted on reset · Information aid, not legal or financial advice
          </p>
        </div>

        {/* Monochrome Sarvam Stack Strip (Honest Integration Credit) */}
        <div className="engine-strip">
          <div className="engine-strip-label">
            INDIA BUILDS WITH SARVAM · 5 LIVE APIS IN BOLALIKHA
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
      </section>

      {/* Auto-Playing Video-Style Walkthrough */}
      <section className="landing-section">
        <div className="section-head">
          <span className="section-kicker">See it in action</span>
          <h2>How BolaLikha turns spoken promises into verified proof</h2>
          <p>
            A general chatbot just chats about a PDF. BolaLikha keeps a
            claim-by-claim evidence record with audio timestamps, Python number
            checks, and a next step with a deadline.
          </p>
        </div>
        <HowItWorksPlayer />
      </section>

      {/* 3-Column Editorial Value Grid */}
      <section className="landing-section">
        <div className="section-head">
          <span className="section-kicker">Built for trust &amp; clarity</span>
          <h2>Designed for families, elders, and everyday buyers</h2>
        </div>
        <div className="feature-grid">
          <article className="feature-card">
            <span className="feature-num">01</span>
            <h3>Four clear verdicts</h3>
            <p>
              Every claim gets colour, icon, and plain words: <strong>Written</strong>,{" "}
              <strong>Paper says otherwise</strong>, <strong>Not found in uploaded pages</strong>,
              or <strong>Unclear</strong>. Never calls anyone a fraud; missing is never shown as false.
            </p>
          </article>
          <article className="feature-card">
            <span className="feature-num">02</span>
            <h3>Numbers checked in code</h3>
            <p>
              Plain Python normalizes lakhs, crores, years, months, and percentages — catching
              tricky wording like <em>&ldquo;NO guaranteed 12% return&rdquo;</em>. If code and
              model disagree, BolaLikha returns <strong>Unclear</strong> and shows both values.
            </p>
          </article>
          <article className="feature-card">
            <span className="feature-num">03</span>
            <h3>11 languages &amp; real next step</h3>
            <p>
              Pick your state on the 3D India map. Hear follow-up questions read aloud in Tamil,
              Telugu, Kannada, Malayalam, Bengali, Odia, Marathi, Gujarati, Punjabi, Hindi, or
              English — plus a 30-day free-look deadline &amp; draft letter.
            </p>
          </article>
        </div>
      </section>

      {/* Honest Measured Evaluation Highlight */}
      <section className="landing-section">
        <div className="metric-band">
          <div>
            <span className="section-kicker">Measured on live Sarvam Prism</span>
            <h2>No mock verdicts. Real checks, real numbers.</h2>
            <p className="muted">
              Evaluated on 40 synthetic claim-passage pairs (draft labels pending human review).
              Zero cross-confusion between <em>Written</em> and <em>Paper says otherwise</em>.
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
              <strong>11</strong>
              <span>Indian languages</span>
            </div>
          </div>
        </div>
      </section>

      {/* Final Direct CTA */}
      <section className="landing-cta-section">
        <h2>Ready to check what was said vs what is written?</h2>
        <p className="muted">
          Try it now with your own document or the included fictional 4-page <em>Suraksha Plus</em> sample policy.
        </p>
        <div className="hero-ctas">
          <button type="button" className="pill-dark pill-lg" onClick={onLaunch}>
            Open 3D India Map →
          </button>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="landing-footer-inner">
          <div className="brand-lockup">
            <span className="brand-wordmark-sm">BolaLikha</span>
            <span className="brand-divider">·</span>
            <span className="muted">Sarvam AI Year-End Hackathon 2026</span>
          </div>
          <p className="muted">
            This is an information aid, not legal or financial advice.
          </p>
        </div>
      </footer>
    </div>
  );
}
