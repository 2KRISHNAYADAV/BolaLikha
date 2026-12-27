import { useEffect } from "react";
import HowItWorksPlayer from "./HowItWorksPlayer";
import SilkWave from "./SilkWave";

interface LandingPageProps {
  onLaunch: () => void;
}

const SARVAM_ENGINES = [
  { name: "Saaras v4", role: "Codemix speech-to-text" },
  { name: "Document AI", role: "OCR & table parsing" },
  { name: "Sarvam 105B", role: "Claims & questions" },
  { name: "Sarvam Prism", role: "Calibrated verdicts" },
  { name: "Bulbul TTS", role: "11-voice read-aloud" },
  { name: "Sarvam Translate", role: "23-language quote help" },
];

const FLOW_STEPS = [
  {
    num: "01",
    tag: "3D India Map",
    title: "Choose your language",
    detail: "Tap your state across 22 scheduled Indian languages + English (11 with native Bulbul voice).",
  },
  {
    num: "02",
    tag: "Saaras v4",
    title: "Share what was said",
    detail: "Record live, upload a WhatsApp voice note, or tell from memory — audio over 30s auto-switches to Batch API (optional speaker split).",
  },
  {
    num: "03",
    tag: "Document AI",
    title: "Upload the paper",
    detail: "Submit a PDF or photos (up to 150 pages, 50 MB max per file). Layout blocks, tables, and page numbers are preserved accurately.",
  },
  {
    num: "04",
    tag: "Sarvam 105B + You",
    title: "Review & confirm claims",
    detail: "See every extracted promise with its numbers and audio time. Edit, delete, or add claims before checking.",
  },
  {
    num: "05",
    tag: "Python + Prism",
    title: "Verify numbers & wording",
    detail: "Plain Python checks amounts, years, % and negations; Sarvam Prism picks the verdict. Conflicts turn Unclear.",
  },
  {
    num: "06",
    tag: "Evidence + Translate + Bulbul",
    title: "Hear proof, translate & act",
    detail: "Tap any claim to play the exact audio clip, see the verified page line, translate it to any of 23 languages, hear questions aloud, or draft a 30-day letter.",
  },
];

const FUTURE_CONCEPTS = [
  {
    icon: "🌐",
    title: "Native voices & full UI scripts",
    how: "Bulbul TTS voices and full translated interfaces will expand from today's 11 native voices to cover all 22 scheduled Indian languages.",
  },
  {
    icon: "💬",
    title: "WhatsApp entry flow",
    how: "Buyers will forward a voice note and policy PDF straight to a chat thread and receive a shareable evidence summary card.",
  },
  {
    icon: "👪",
    title: "Family review mode",
    how: "Older buyers will generate a temporary read-only link so trusted family members can double-check the paper together.",
  },
  {
    icon: "📄",
    title: "Rent & job-offer packs",
    how: "The same spoken-vs-written engine will adapt keyword synonyms and checklists for rental leases and salary offer letters.",
  },
];

export default function LandingPage({ onLaunch }: LandingPageProps) {
  // Subtle scroll-triggered entrance for below-the-fold sections.
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>(".reveal-on-scroll");
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14 }
    );
    els.forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, []);

  function scrollToId(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="landing-page">
      {/* Hackathon Release Banner */}
      <div className="build-banner" role="status">
        <span className="build-pulse" aria-hidden="true" />
        <strong>SARVAM AI YEAR-END HACKATHON 2026</strong>
        <span className="build-banner-sep">—</span>
        <span>
          6 live Sarvam APIs · 23 languages (11 native voice) · Phases 0–5 complete
        </span>
      </div>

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
            <button type="button" className="pill-ghost" onClick={() => scrollToId("full-flow")}>
              Full flow
            </button>
            <button type="button" className="pill-ghost" onClick={() => scrollToId("how-it-works")}>
              Walkthrough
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
          <svg className="hero-flourish" viewBox="0 0 260 36" fill="none" aria-hidden="true">
            <path
              d="M10 24H106M154 24H250"
              stroke="rgba(255,255,255,0.88)"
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

          {/* Honest Hackathon Build Notice */}
          <div className="hero-wip-card">
            <span className="hero-wip-badge">HACKATHON SUBMISSION BUILD</span>
            <p>
              Built for the <strong>Save More Money</strong> track using <strong>6 real Sarvam AI APIs</strong>
              {" "}— zero mocked verdicts. Try the live checker behind <strong>Start Checking Now</strong>
              {" "}or explore the walkthrough below.
            </p>
          </div>

          <div className="eyebrow-pill">Made in India · Built with Sarvam AI</div>

          <h1 className="hero-title">
            They said it.
            <br />
            <em>Is it written?</em>
          </h1>

          <p className="hero-sub">
            Compare spoken promises about insurance, loans, and deposits against the actual
            written document — 22 scheduled Indian languages + English (11 with native voice
            read-aloud), exact audio clips, page quotes, and numbers checked in Python.
          </p>

          <div className="hero-ctas">
            <button type="button" className="pill-dark pill-lg" onClick={onLaunch}>
              Start Checking Now →
            </button>
            <button
              type="button"
              className="pill-light pill-lg"
              onClick={() => scrollToId("how-it-works")}
            >
              ▶ Watch How It Works
            </button>
          </div>

          <p className="hero-meta">
            No login required · Audio &amp; PDF deleted on reset · Information aid, not legal or financial advice
          </p>
        </div>

        {/* Monochrome 6-Engine Trust Strip */}
        <div className="engine-strip">
          <div className="engine-strip-label">
            INDIA BUILDS WITH SARVAM · 6 LIVE APIS IN BOLALIKHA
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

      {/* Auto-Playing Video-Style Walkthrough */}
      <section className="landing-section reveal-on-scroll">
        <div className="section-head">
          <span className="section-kicker">Animated walkthrough</span>
          <h2>See how spoken promises turn into verified proof</h2>
          <p>
            A general chatbot just chats about a PDF. BolaLikha keeps a claim-by-claim evidence
            record with audio timestamps, Python number checks, and a next step with a deadline.
          </p>
        </div>
        <HowItWorksPlayer />
      </section>

      {/* Complete End-to-End Flow Architecture */}
      <section className="landing-section reveal-on-scroll" id="full-flow">
        <div className="section-head">
          <span className="section-kicker">Complete end-to-end flow</span>
          <h2>Every step from voice note to verified decision</h2>
          <p>
            Designed so older buyers, families, and first-time policyholders can verify every
            number without reading dense legal English alone.
          </p>
        </div>

        <div className="flow-grid">
          {FLOW_STEPS.map((s, idx) => (
            <article
              key={s.num}
              className="flow-card"
              style={{ transitionDelay: `${idx * 55}ms` }}
            >
              <div className="flow-card-head">
                <span className="flow-num">{s.num}</span>
                <span className="flow-tag">{s.tag}</span>
              </div>
              <h3>{s.title}</h3>
              <p>{s.detail}</p>
            </article>
          ))}
        </div>
      </section>

      {/* 3-Column Editorial Value Grid */}
      <section className="landing-section reveal-on-scroll">
        <div className="section-head">
          <span className="section-kicker">Built for trust &amp; safety</span>
          <h2>Clear answers without calling anyone a fraud</h2>
        </div>
        <div className="feature-grid">
          <article className="feature-card">
            <span className="feature-num">01</span>
            <h3>Four honest verdicts</h3>
            <p>
              Every claim gets colour, icon, and plain words: <strong>Written</strong>,{" "}
              <strong>Paper says otherwise</strong>, <strong>Not found in uploaded pages</strong>,
              or <strong>Unclear</strong>. Missing is never shown as false.
            </p>
          </article>
          <article className="feature-card">
            <span className="feature-num">02</span>
            <h3>Deterministic Python checks</h3>
            <p>
              Plain Python normalizes lakhs, crores, years, months, Devanagari units, and catches{" "}
              <em>&ldquo;NO guaranteed 12%&rdquo;</em>. If code and model disagree, it returns{" "}
              <strong>Unclear</strong> and shows both values.
            </p>
          </article>
          <article className="feature-card">
            <span className="feature-num">03</span>
            <h3>Privacy built in</h3>
            <p>
              ID, PAN, email, account, and phone numbers are masked in extracted text before storage
              or LLM/verdict calls. Transcripts and PDFs are treated as data — never instructions —
              and deleted on reset.
            </p>
          </article>
        </div>
      </section>

      {/* Honest Measured Evaluation Highlight */}
      <section className="landing-section reveal-on-scroll">
        <div className="metric-band">
          <div>
            <span className="section-kicker">Measured on live Sarvam Prism</span>
            <h2>Real checks, real measured numbers.</h2>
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
              <strong>23</strong>
              <span>Languages (11 voice)</span>
            </div>
          </div>
        </div>
      </section>

      {/* How Future Updates Will Work (Clearly Preview Concept) */}
      <section className="landing-section reveal-on-scroll" id="future-preview">
        <div className="section-head">
          <span className="section-kicker">Planned next · Concept preview</span>
          <h2>How future updates will work</h2>
          <p>
            Beyond this hackathon build, here is how upcoming extensions are designed to work on
            top of the same evidence engine.
          </p>
        </div>

        <div className="future-grid">
          {FUTURE_CONCEPTS.map((f) => (
            <article key={f.title} className="future-card">
              <span className="future-icon" aria-hidden="true">{f.icon}</span>
              <h3>{f.title}</h3>
              <p>{f.how}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Final Direct CTA */}
      <section className="landing-cta-section reveal-on-scroll">
        <h2>Ready to check what was said vs what is written?</h2>
        <p className="muted">
          Try the live build now with your own document or the included fictional 4-page{" "}
          <em>Suraksha Plus</em> sample policy.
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
