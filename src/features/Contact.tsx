import { useId, useState } from "react";
import type { Ref } from "react";
import { contact } from "../content/sections";
import { event } from "../content/event";
import type { Touch } from "./Afterword";
import { Icon } from "./glyphs";

const topics = [
  "General question",
  "Partnership",
  "Sponsorship",
  "Media",
] as const;

export default function Contact({
  ref,
  touch,
  onBrochure,
}: {
  ref: Ref<HTMLElement>;
  touch: Touch;
  onBrochure: () => void;
}) {
  const uid = useId();
  const [copied, setCopied] = useState(false);
  const [topic, setTopic] = useState<(typeof topics)[number]>(topics[0]);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const pulse = () => touch({ pulse: performance.now() / 1000 });
  const copy = async () => {
    pulse();
    try {
      await navigator.clipboard.writeText(contact.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };
  const mailto = `mailto:${contact.email}?subject=${encodeURIComponent(
    `[SSN Hacks 1.0] ${topic}${name ? ` from ${name}` : ""}`,
  )}&body=${encodeURIComponent(message)}`;
  return (
    <section
      id="contact"
      className="chapter contact"
      ref={ref}
      aria-labelledby={`${uid}-title`}
    >
      <header className="chapter-head">
        <p className="eyebrow">THE SIGNAL · CONTACT</p>
        <h2 id={`${uid}-title`}>
          Let’s make
          <br />
          contact<span>.</span>
        </h2>
        <p className="chapter-lead">
          A question, a partnership idea, or just need more details? The signal
          loop is always listening.
        </p>
      </header>
      <div className="contact-grid">
        <div className="signal-card glass-panel email-card">
          <span className="panel-sheen" aria-hidden="true" />
          <p className="card-label">
            <span className="signal-bars" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            Primary channel
          </p>
          <a
            className="email-link"
            href={`mailto:${contact.email}`}
            onClick={pulse}
          >
            {Icon.mail}
            <span>{contact.email}</span>
          </a>
          <div className="card-actions">
            <a
              className="pill"
              href={`mailto:${contact.email}`}
              onClick={pulse}
            >
              Email organisers <span aria-hidden="true">↗</span>
            </a>
            <button type="button" className="pill outline" onClick={copy}>
              {Icon.copy}
              <span aria-live="polite">
                {copied ? "Copied" : "Copy address"}
              </span>
            </button>
          </div>
        </div>
        <ul className="organisers" aria-label="Organisers">
          {contact.organisers.map((person) => (
            <li key={person.name} className="signal-card glass-panel">
              <span className="avatar" aria-hidden="true">
                {person.name
                  .split(" ")
                  .map((w) => w[0])
                  .join("")}
              </span>
              <span className="person">
                <b>{person.name}</b>
                <small>{person.role}</small>
              </span>
              <a
                className="call"
                href={`tel:+91${person.phone}`}
                onClick={pulse}
                aria-label={`Call ${person.name} on +91 ${person.phone}`}
              >
                {Icon.phone}
                <span>
                  +91 {person.phone.replace(/(\d{5})(\d{5})/, "$1 $2")}
                </span>
              </a>
            </li>
          ))}
        </ul>
        <div className="signal-card glass-panel venue-card">
          <span className="panel-sheen" aria-hidden="true" />
          <p className="card-label">{Icon.pin} Venue</p>
          <p className="venue">
            <b>{contact.venue}</b>
            <span>
              {contact.city} · {event.date}
            </span>
          </p>
          <div className="card-actions">
            <a
              className="pill outline small"
              href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                `${contact.venue}, ${contact.city}`,
              )}`}
              target="_blank"
              rel="noreferrer"
            >
              Open in Maps <span aria-hidden="true">↗</span>
            </a>
            <button
              type="button"
              className="pill outline small"
              onClick={onBrochure}
            >
              View brochure
            </button>
          </div>
        </div>
        <form
          className="signal-card glass-panel compose"
          onSubmit={(e) => {
            e.preventDefault();
            pulse();
            window.location.href = mailto;
          }}
        >
          <span className="panel-sheen" aria-hidden="true" />
          <p className="card-label">Compose a signal</p>
          <div className="topic-row" role="radiogroup" aria-label="Topic">
            {topics.map((t) => (
              <label key={t} className="topic">
                <input
                  type="radio"
                  name={`${uid}-topic`}
                  checked={topic === t}
                  onChange={() => setTopic(t)}
                />
                <span>{t}</span>
              </label>
            ))}
          </div>
          <label className="visually-hidden" htmlFor={`${uid}-name`}>
            Your name
          </label>
          <input
            id={`${uid}-name`}
            value={name}
            autoComplete="name"
            placeholder="Your name"
            onChange={(e) => setName(e.target.value)}
          />
          <label className="visually-hidden" htmlFor={`${uid}-msg`}>
            Message
          </label>
          <textarea
            id={`${uid}-msg`}
            rows={3}
            value={message}
            placeholder="Your message"
            onChange={(e) => setMessage(e.target.value)}
          />
          <div className="compose-foot">
            <small>Opens your email app. Nothing is sent from this page.</small>
            <button type="submit" className="pill small">
              Send signal <span aria-hidden="true">↗</span>
            </button>
          </div>
        </form>
      </div>
      <footer className="site-footer">
        <span className="footer-mark">
          SSN HACKS <b>1.0</b>
        </span>
        <span>
          Organised by the {contact.club} · {contact.venue}, {contact.city}
        </span>
        <a href="#home" className="to-top">
          Back to the top <span aria-hidden="true">↑</span>
        </a>
      </footer>
    </section>
  );
}
