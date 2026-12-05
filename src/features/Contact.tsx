import { useId, useState } from "react";
import type { Ref } from "react";
import { contact } from "../content/sections";
import type { Touch } from "../motion/workshop";
import { Icon } from "./glyphs";

/** Contact reads as light copy beside the signal loop, which pulses on every action. */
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
  return (
    <section
      className="ui signal-ui"
      ref={ref}
      aria-labelledby={`${uid}-title`}
      aria-hidden="true"
      inert
    >
      <p className="eyebrow">THE SIGNAL · CONTACT</p>
      <h2 id={`${uid}-title`}>
        Let’s make
        <br />
        contact<span>.</span>
      </h2>
      <p className="signal-lead">
        Have a question, a partnership idea or need more details? Write to us.
      </p>
      <ul className="signal-lines">
        <li>
          {Icon.mail}
          <a href={`mailto:${contact.email}`} onClick={pulse}>
            {contact.email}
          </a>
          <button
            type="button"
            className="copy-chip"
            onClick={copy}
            aria-label={copied ? "Email address copied" : "Copy email address"}
          >
            {Icon.copy}
            <span aria-hidden="true">{copied ? "Copied" : "Copy"}</span>
          </button>
        </li>
        {contact.organisers.map((person) => (
          <li key={person.name}>
            {Icon.phone}
            <span className="who">{person.name}</span>
            <a href={`tel:+91${person.phone}`} onClick={pulse}>
              +91 {person.phone.replace(/(\d{5})(\d{5})/, "$1 $2")}
            </a>
          </li>
        ))}
        <li>
          {Icon.pin}
          <span>
            {contact.venue},
            <br />
            {contact.city}
          </span>
        </li>
      </ul>
      <div className="signal-actions">
        <a className="pill" href={`mailto:${contact.email}`} onClick={pulse}>
          Email organisers <span aria-hidden="true">↗</span>
        </a>
        <button type="button" className="pill outline" onClick={onBrochure}>
          View brochure
        </button>
      </div>
    </section>
  );
}
