import { useEffect, useId, useMemo, useState } from "react";
import type { Ref } from "react";
import { faqCategories, faqs } from "../content/sections";
import type { FaqCategory } from "../content/sections";
import { filterFaqs } from "../motion/workshop";
import type { Touch } from "./Afterword";
import { Icon } from "./glyphs";

function highlight(text: string, query: string) {
  const q = query.trim();
  if (!q) return text;
  const parts = text.split(
    new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "ig"),
  );
  return parts.map((part, i) =>
    part.toLowerCase() === q.toLowerCase() ? <mark key={i}>{part}</mark> : part,
  );
}

export default function Faq({
  ref,
  touch,
}: {
  ref: Ref<HTMLElement>;
  touch: Touch;
}) {
  const uid = useId();
  const [category, setCategory] = useState<FaqCategory>("all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<number | null>(0);
  const visible = useMemo(() => filterFaqs(category, query), [category, query]);
  const shown = visible.filter(Boolean).length;
  useEffect(() => {
    touch({ faqVisible: visible });
  }, [visible, touch]);
  useEffect(() => {
    // Keep the open answer meaningful when the filter hides it.
    if (open !== null && !visible[open]) {
      const first = visible.indexOf(true);
      setOpen(first >= 0 ? first : null);
    }
  }, [visible, open]);
  useEffect(() => {
    if (open !== null) touch({ faqIndex: open });
  }, [open, touch]);
  const counts = useMemo(
    () =>
      Object.fromEntries(
        faqCategories.map((c) => [
          c.id,
          c.id === "all"
            ? faqs.length
            : faqs.filter((f) => f.category === c.id).length,
        ]),
      ),
    [],
  );
  return (
    <section
      id="faq"
      className="chapter faq"
      ref={ref}
      aria-labelledby={`${uid}-title`}
    >
      <div className="faq-layout">
        <header className="chapter-head">
          <p className="eyebrow">THE ORACLE · FAQ</p>
          <h2 id={`${uid}-title`}>
            Questions,
            <br />
            answered<span>.</span>
          </h2>
          <p className="chapter-lead">
            Every question orbits the same core. Pick one and the oracle turns
            it toward you.
          </p>
          <div className="oracle-stats" aria-hidden="true">
            <span>
              <b>{String(faqs.length).padStart(2, "0")}</b> questions in orbit
            </span>
            <span>
              <b>
                {String(faqs.filter((f) => f.pending).length).padStart(2, "0")}
              </b>{" "}
              awaiting the organisers
            </span>
          </div>
        </header>
        <div className="oracle-panel glass-panel">
          <span className="panel-sheen" aria-hidden="true" />
          <div className="faq-tools">
            <div className="faq-search">
              {Icon.search}
              <label className="visually-hidden" htmlFor={`${uid}-search`}>
                Search questions
              </label>
              <input
                id={`${uid}-search`}
                type="search"
                placeholder="Ask the oracle…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <span className="faq-count" aria-live="polite">
                {shown} {shown === 1 ? "answer" : "answers"}
              </span>
            </div>
            <div
              className="faq-tabs"
              role="group"
              aria-label="Filter questions"
            >
              {faqCategories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={category === c.id}
                  onClick={() => setCategory(c.id)}
                >
                  {c.label}
                  <small>{counts[c.id]}</small>
                </button>
              ))}
            </div>
          </div>
          <ul className="faq-list">
            {faqs.map((item, i) =>
              visible[i] ? (
                <li key={item.id} className="faq-item" data-open={open === i}>
                  <h3>
                    <button
                      type="button"
                      id={`${uid}-q-${i}`}
                      aria-expanded={open === i}
                      aria-controls={`${uid}-a-${i}`}
                      onClick={() => setOpen(open === i ? null : i)}
                      onPointerEnter={() => touch({ faqIndex: i })}
                      onPointerLeave={() =>
                        open !== null && touch({ faqIndex: open })
                      }
                      onFocus={() => touch({ faqIndex: i })}
                    >
                      <span className="faq-num">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="faq-q">
                        {highlight(item.question, query)}
                      </span>
                      <span className="faq-toggle" aria-hidden="true" />
                    </button>
                  </h3>
                  <div
                    className="faq-answer"
                    id={`${uid}-a-${i}`}
                    role="region"
                    aria-labelledby={`${uid}-q-${i}`}
                    hidden={open !== i}
                  >
                    <p>{highlight(item.answer, query)}</p>
                    {item.pending && (
                      <span className="pending-tag">Pending confirmation</span>
                    )}
                  </div>
                </li>
              ) : null,
            )}
          </ul>
          {shown === 0 && (
            <div className="faq-empty">
              <p>The oracle has no answer for that yet.</p>
              <a className="pill small" href="#contact">
                Ask the organisers <span aria-hidden="true">↗</span>
              </a>
            </div>
          )}
          <p className="faq-more">
            Still curious?{" "}
            <a href="#contact">Send a signal to the organisers →</a>
          </p>
        </div>
      </div>
    </section>
  );
}
