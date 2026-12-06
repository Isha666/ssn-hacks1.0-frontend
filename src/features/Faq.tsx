import { useId } from "react";
import type { Ref } from "react";
import { faqCategories, faqs } from "../content/sections";

const pad = (n: number) => String(n).padStart(2, "0");
const categoryLabel = (id: string) =>
  faqCategories.find((c) => c.id === id)?.label ?? "";

/** The current question reads beside the oracle; scroll turns the orbit to the next. */
export default function Faq({
  ref,
  active,
  onSelect,
}: {
  ref: Ref<HTMLElement>;
  active: number;
  onSelect: (index: number) => void;
}) {
  const uid = useId();
  const item = faqs[active];
  return (
    <section
      className="ui oracle-ui"
      ref={ref}
      aria-labelledby={`${uid}-title`}
      aria-hidden="true"
      inert
    >
      <p className="eyebrow">THE ORACLE · FAQ</p>
      <h2 id={`${uid}-title`}>
        Questions,
        <br />
        answered<span>.</span>
      </h2>
      <div className="oracle-reading" key={item.id} aria-live="polite">
        <p className="oracle-count">
          <b>{pad(active + 1)}</b> / {pad(faqs.length)}
          <span>{categoryLabel(item.category)}</span>
        </p>
        <h3>{item.question}</h3>
        <p className="oracle-answer">{item.answer}</p>
        {item.pending && (
          <span className="pending-tag">Pending confirmation</span>
        )}
      </div>
      <div
        className="oracle-nav"
        role="group"
        aria-label="Browse questions"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowDown") {
            e.preventDefault();
            onSelect(active + 1);
          } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
            e.preventDefault();
            onSelect(active - 1);
          }
        }}
      >
        <button
          type="button"
          className="oracle-step"
          aria-label="Previous question"
          disabled={active === 0}
          onClick={() => onSelect(active - 1)}
        >
          ←
        </button>
        <div className="oracle-dots">
          {faqs.map((f, i) => (
            <button
              key={f.id}
              type="button"
              aria-label={f.question}
              aria-pressed={i === active}
              onClick={() => onSelect(i)}
            >
              <span />
            </button>
          ))}
        </div>
        <button
          type="button"
          className="oracle-step"
          aria-label="Next question"
          disabled={active === faqs.length - 1}
          onClick={() => onSelect(active + 1)}
        >
          →
        </button>
      </div>
      {/* Every answer stays available to assistive tech and the no-WebGL layout. */}
      <dl className="semantic-faq">
        {faqs.map((f) => (
          <div key={f.id}>
            <dt>{f.question}</dt>
            <dd>{f.answer}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
