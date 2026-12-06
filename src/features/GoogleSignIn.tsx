import { useId, useRef, useState } from "react";
import { isEmail } from "../motion/workshop";
import type { LeadAccount } from "../motion/workshop";

/** Google's four-colour "G" mark, as used on its sign-in buttons. */
function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

const sample: LeadAccount = {
  name: "Demo Lead",
  email: "demo.lead@gmail.com",
};
const initial = (name: string) => name.trim().charAt(0).toUpperCase() || "?";

/**
 * A frontend-only stand-in for "Sign in with Google". It mirrors the real flow
 * (button, account chooser, signed-in card) but never contacts Google: the
 * chosen name and email stay in this page's state.
 */
export default function GoogleSignIn({
  account,
  error,
  onChange,
}: {
  account: LeadAccount | null;
  error?: string;
  onChange: (account: LeadAccount | null) => void;
}) {
  const uid = useId();
  const id = (name: string) => `${uid}-${name}`;
  const [choosing, setChoosing] = useState(false);
  const [other, setOther] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [tried, setTried] = useState(false);
  const chooser = useRef<HTMLDivElement>(null);
  const signedIn = useRef<HTMLButtonElement>(null);
  const start = useRef<HTMLButtonElement>(null);

  const focusSoon = (target: () => HTMLElement | null | undefined) =>
    requestAnimationFrame(() => target()?.focus());
  const choose = (value: LeadAccount) => {
    onChange({ name: value.name.trim(), email: value.email.trim() });
    setChoosing(false);
    setOther(false);
    setTried(false);
    focusSoon(() => signedIn.current);
  };
  const cancel = () => {
    setChoosing(false);
    setOther(false);
    focusSoon(() => start.current);
  };
  const nameError =
    tried && name.trim().length < 2 ? "Enter your name." : undefined;
  const emailError =
    tried && !isEmail(email) ? "Enter a valid email address." : undefined;

  if (account)
    return (
      <div className="google-signin">
        <div className="google-account" aria-live="polite">
          <span className="google-avatar" aria-hidden="true">
            {initial(account.name)}
          </span>
          <span className="google-who">
            <b>{account.name}</b>
            <small>{account.email}</small>
          </span>
          <span className="google-badge">
            <GoogleMark />
            Signed in
          </span>
        </div>
        <button
          type="button"
          className="google-switch"
          ref={signedIn}
          onClick={() => {
            onChange(null);
            setChoosing(true);
            focusSoon(() => chooser.current?.querySelector("button"));
          }}
        >
          Use a different account
        </button>
        <p className="field-hint">
          Demo sign-in: no Google account is contacted and nothing leaves this
          page.
        </p>
      </div>
    );

  return (
    <div className="google-signin">
      <p className="google-lead">
        The team lead signs in to submit for the team. Your Google name and
        email go on the submission.
      </p>
      {!choosing ? (
        <button
          type="button"
          className="google-button"
          ref={start}
          aria-invalid={!!error}
          aria-describedby={error ? id("error") : id("note")}
          onClick={() => {
            setChoosing(true);
            focusSoon(() => chooser.current?.querySelector("button"));
          }}
        >
          <GoogleMark />
          <span>Sign in with Google</span>
        </button>
      ) : (
        <div
          className="google-chooser"
          ref={chooser}
          role="group"
          aria-labelledby={id("chooser-title")}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              cancel();
            }
          }}
        >
          <header>
            <GoogleMark />
            <div>
              <b id={id("chooser-title")}>Choose an account</b>
              <small>to continue to SSN Hacks 1.0 · demo</small>
            </div>
          </header>
          {!other ? (
            <ul>
              <li>
                <button type="button" onClick={() => choose(sample)}>
                  <span className="google-avatar" aria-hidden="true">
                    {initial(sample.name)}
                  </span>
                  <span className="google-who">
                    <b>{sample.name}</b>
                    <small>{sample.email}</small>
                  </span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setOther(true);
                    focusSoon(() => chooser.current?.querySelector("input"));
                  }}
                >
                  <span className="google-avatar other" aria-hidden="true">
                    +
                  </span>
                  <span className="google-who">
                    <b>Use another account</b>
                  </span>
                </button>
              </li>
            </ul>
          ) : (
            <div className="google-other">
              <label htmlFor={id("name")}>Your name</label>
              <input
                id={id("name")}
                value={name}
                autoComplete="name"
                aria-invalid={!!nameError}
                aria-describedby={nameError ? id("name-error") : undefined}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  // Enter moves on to the email instead of submitting the step.
                  if (e.key === "Enter") {
                    e.preventDefault();
                    chooser.current
                      ?.querySelector<HTMLInputElement>("input[type=email]")
                      ?.focus();
                  }
                }}
              />
              {nameError && (
                <p className="field-error" id={id("name-error")}>
                  {nameError}
                </p>
              )}
              <label htmlFor={id("email")}>Google account email</label>
              <input
                id={id("email")}
                type="email"
                value={email}
                autoComplete="email"
                placeholder="you@gmail.com"
                aria-invalid={!!emailError}
                aria-describedby={emailError ? id("email-error") : undefined}
                onChange={(e) => setEmail(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    setTried(true);
                    if (name.trim().length >= 2 && isEmail(email))
                      choose({ name, email });
                  }
                }}
              />
              {emailError && (
                <p className="field-error" id={id("email-error")}>
                  {emailError}
                </p>
              )}
              <button
                type="button"
                className="google-continue"
                onClick={() => {
                  setTried(true);
                  if (name.trim().length >= 2 && isEmail(email))
                    choose({ name, email });
                }}
              >
                Continue
              </button>
            </div>
          )}
          <button type="button" className="google-cancel" onClick={cancel}>
            Cancel
          </button>
        </div>
      )}
      {error ? (
        <p className="field-error" id={id("error")}>
          {error}
        </p>
      ) : (
        <p className="field-hint" id={id("note")}>
          Demo sign-in: no Google account is contacted and nothing leaves this
          page.
        </p>
      )}
    </div>
  );
}
