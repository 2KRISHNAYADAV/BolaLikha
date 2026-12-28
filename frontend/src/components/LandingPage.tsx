import { useEffect } from "react";
import HowItWorksPlayer from "./HowItWorksPlayer";
import SilkWave from "./SilkWave";

interface LandingPageProps {
  onLaunch: () => void;
}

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

export default function LandingPage({ onLaunch }: LandingPageProps) {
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
    <div className="landing-page glass-canvas">
      {/* Ambient Glass Backdrop Orbs */}
      <div className="glass-orb orb-peach" aria-hidden="true" />
      <div className="glass-orb orb-sky" aria-hidden="true" />
      <div className="glass-orb orb-mint" aria-hidden="true" />
      <div className="glass-orb orb-indigo" aria-hidden="true" />

      {/* Detached Floating Glass Navigation */}
      <header className="landing-nav-wrap">
        <div className="landing-nav glass-surface">
          <div className="brand-lockup">
            <span className="brand-wordmark">BolaLikha</span>
            <span className="brand-divider" aria-hidden="true">×</span>
            <img
              src="/sarvam-logo.png"
              alt="Sarvam"
              className="sarvam-logo sarvam-logo-dark"
            />
          </div>
          <nav className="landing-nav-actions" aria-label="Page sections">
            <button type="button" className="pill-ghost" onClick={() => scrollToId("how-it-works")}>
              Preview
            </button>
            <button type="button" className="pill-ghost" onClick={() => scrollToId("full-flow")}>
              Steps
            </button>
            <button type="button" className="pill-ghost" onClick={() => scrollToId("results")}>
              Results
            </button>
            <button type="button" className="pill-ghost" onClick={() => scrollToId("about")}>
              About
            </button>
            <button type="button" className="pill-dark" onClick={onLaunch}>
              Open checker
            </button>
          </nav>
        </div>
      </header>

      {/* Clean Editorial Hero */}
      <section className="hero-aura">
        <div className="hero-stage">
          {/* Animated 16-Frame Mascot beside Hero Headline */}
          <button
            type="button"
            className="hero-mascot-btn"
            onClick={() => scrollToId("how-it-works")}
            aria-label="Jump to walkthrough preview"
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

          <div className="hero-inner">
            <div className="eyebrow-pill glass-pill">Insurance · Loans · Fixed Deposits</div>

            <h1 className="hero-title">
              They said it.
              <br />
              <em>Is it written?</em>
            </h1>

            <p className="hero-sub">
              Upload a voice recording and the policy PDF. Check every promised return, lock-in,
              and charge against the exact page in 23 languages before the 30-day window closes.
            </p>

            <div className="hero-ctas">
              <button type="button" className="pill-dark pill-lg" onClick={onLaunch}>
                Check a document
              </button>
              <button
                type="button"
                className="pill-light pill-lg glass-pill"
                onClick={() => scrollToId("how-it-works")}
              >
                See how it works
              </button>
            </div>

            <p className="hero-meta">
              No sign-up · Includes a fictional 4-page sample · Files deleted on reset
            </p>
          </div>
        </div>

        {/* Frosted Glass 6-Engine Strip */}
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

      {/* Interactive Claim Walkthrough */}
      <section className="landing-section reveal-on-scroll">
        <div className="section-head">
          <span className="section-kicker">Preview</span>
          <h2>How a claim gets checked</h2>
          <p>
            Unlike a chat window, BolaLikha keeps a line-by-line record: audio clip timestamps,
            exact page quotes, number comparisons in Python, and a cancellation deadline.
          </p>
        </div>
        <HowItWorksPlayer />
      </section>

      {/* 6-Step Flow */}
      <section className="landing-section reveal-on-scroll" id="full-flow">
        <div className="section-head">
          <span className="section-kicker">Six steps</span>
          <h2>From conversation to proof</h2>
          <p>
            Built so older buyers and families can double-check terms without decoding dense
            English fine print alone.
          </p>
        </div>

        <div className="flow-grid">
          {FLOW_STEPS.map((s, idx) => (
            <article
              key={s.num}
              className="flow-card glass-surface"
              style={{ transitionDelay: `${idx * 45}ms` }}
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

      {/* Trust & Safety */}
      <section className="landing-section reveal-on-scroll">
        <div className="section-head">
          <span className="section-kicker">Principles</span>
          <h2>Built to be honest, not loud</h2>
        </div>
        <div className="feature-grid">
          <article className="feature-card glass-surface">
            <span className="feature-num">01</span>
            <h3>Four plain verdicts</h3>
            <p>
              Every claim gets colour, icon, and plain words: <strong>Written</strong>,{" "}
              <strong>Paper says otherwise</strong>, <strong>Not found in uploaded pages</strong>,
              or <strong>Unclear</strong>. Missing never means false.
            </p>
          </article>
          <article className="feature-card glass-surface">
            <span className="feature-num">02</span>
            <h3>Numbers checked in Python</h3>
            <p>
              Plain code normalizes lakhs, crores, years, months, Devanagari units, and catches{" "}
              <em>&ldquo;NO guaranteed 12%&rdquo;</em>. Disagreements drop to{" "}
              <strong>Unclear</strong> and show both values.
            </p>
          </article>
          <article className="feature-card glass-surface">
            <span className="feature-num">03</span>
            <h3>Private by default</h3>
            <p>
              ID, PAN, email, account, and phone numbers are masked in extracted text before
              storage or verdict calls. Uploads are deleted whenever you hit reset.
            </p>
          </article>
        </div>
      </section>

      {/* Real Measured Evaluation */}
      <section className="landing-section reveal-on-scroll" id="results">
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
      </section>

      {/* Coming Later */}
      <section className="landing-section reveal-on-scroll" id="future-preview">
        <div className="section-head">
          <span className="section-kicker">Roadmap</span>
          <h2>Coming later</h2>
          <p>
            Planned extensions that sit on top of the same evidence engine after this release.
          </p>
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

      {/* About Builder & Sarvam AI Hackathon Collaboration */}
      <section className="landing-section reveal-on-scroll" id="about">
        <div className="section-head">
          <span className="section-kicker">About</span>
          <h2>The builder &amp; the platform</h2>
          <p>
            Created as an independent project for the Sarvam AI Year-End Hackathon 2026 under the{" "}
            <strong>Save More Money</strong> track.
          </p>
        </div>

        <div className="about-grid">
          {/* Builder Card */}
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
              families can check spoken financial promises against the actual document — in plain
              language, with verifiable proof.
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

          {/* Sarvam AI Hackathon Partner / Platform Card */}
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
              Sarvam AI builds India&rsquo;s full-stack sovereign AI platform — designed from the
              ground up for Indian languages, natural voice, and practical population-scale tools.
              For the <strong>Save More Money</strong> track, BolaLikha connects{" "}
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
              Independent hackathon submission — not an official Sarvam AI product or endorsement.
            </p>
          </article>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="landing-cta-section reveal-on-scroll">
        <div className="cta-glass glass-surface">
          <h2>Compare what was said with what is written.</h2>
          <p className="muted">
            Bring your own policy PDF or try the included fictional 4-page{" "}
            <em>Suraksha Plus</em> sample in one click.
          </p>
          <div className="hero-ctas">
            <button type="button" className="pill-dark pill-lg" onClick={onLaunch}>
              Open checker
            </button>
          </div>
        </div>
      </section>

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
