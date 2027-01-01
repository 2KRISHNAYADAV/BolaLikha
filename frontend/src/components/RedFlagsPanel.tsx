import { useState } from "react";
import { RedFlagsResponse, getRedFlags } from "../api/client";

interface RedFlagsPanelProps {
  sessionId: string;
  hi: boolean;
}

export default function RedFlagsPanel({ sessionId, hi }: RedFlagsPanelProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<RedFlagsResponse | null>(null);

  async function handleToggle() {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen && !data && !loading) {
      setError(null);
      setLoading(true);
      try {
        const res = await getRedFlags(sessionId);
        setData(res);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    }
  }

  return (
    <div className="redflags-wrap">
      <button
        type="button"
        className="btn-secondary"
        onClick={handleToggle}
      >
        {open
          ? hi
            ? "5 मुख्य शर्तें छुपाएं"
            : "Hide Before You Sign (5-Clause Check)"
          : hi
            ? "साइन करने से पहले: 5 मुख्य शर्तें जाँचें"
            : "Before You Sign: 5 Clauses to Check"}
      </button>

      {open && (
        <div className="redflags-box panel-reveal">
          <div className="redflags-head">
            <h3>
              {hi
                ? "दस्तावेज़ से सीधे निकाली गई 5 मुख्य शर्तें"
                : "5 Key Clauses Found in Your Document"}
            </h3>
            <p className="meta-small muted">
              {hi
                ? "सीधे Python द्वारा जाँचे गए सटीक उद्धरण — बिना किसी अतिरिक्त अनुमान के।"
                : "Verbatim lines pulled straight from your uploaded pages — zero extra AI guessing."}
            </p>
          </div>

          {loading && (
            <p className="meta-small muted">
              {hi ? "दस्तावेज़ जाँचा जा रहा है..." : "Scanning uploaded pages..."}
            </p>
          )}
          {error && <div className="banner banner-error">{error}</div>}

          {data && (
            <div className="redflags-grid">
              {data.items.map((item) => (
                <article
                  key={item.id}
                  className={item.found ? "redflag-card found" : "redflag-card missing"}
                >
                  <div className="redflag-top">
                    <strong>{hi ? item.title_hi : item.title_en}</strong>
                    {item.found && item.page_num ? (
                      <span className="page-pill">p.{item.page_num}</span>
                    ) : (
                      <span className="redflag-none">
                        {hi ? "नहीं मिला" : "Not found"}
                      </span>
                    )}
                  </div>
                  {item.found && item.quote ? (
                    <blockquote className="redflag-quote">“{item.quote}”</blockquote>
                  ) : (
                    <p className="meta-small muted redflag-miss-note">
                      {hi
                        ? "अपलोड किए गए पन्नों में यह शर्त नहीं मिली (‘नहीं मिला’ का मतलब ‘झूठा’ नहीं है)।"
                        : "Not found in uploaded pages (missing does not mean false)."}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
