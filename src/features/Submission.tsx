import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { CSSProperties, MutableRefObject, ReactNode, Ref } from "react";
import { stackSuggestions, submissionSteps, tracks } from "../content/sections";
import {
  DECK_LIMIT,
  DESCRIPTION_MIN,
  PITCH_LIMIT,
  TRANSMIT_SECONDS,
  digest,
  draftCompletion,
  emptyDraft,
  formatBytes,
  sealGrid,
  stepErrors,
  validateDraft,
} from "../motion/workshop";
import type { SubmissionDraft, WorkshopModel } from "../motion/workshop";
import type { Touch } from "./Afterword";
import { TrackGlyph } from "./glyphs";

const stages = [
  "Sealing the payload capsule",
  "Signing the project manifest",
  "Opening the uplink portal",
  "Transmitting to the judging console",
];

interface Receipt {
  id: string;
  hash: string;
  time: string;
}

function Field({
  id,
  label,
  hint,
  error,
  children,
  optional,
  counter,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  counter?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={`field ${error ? "invalid" : ""}`}>
      <div className="field-top">
        <label htmlFor={id}>
          {label}
          {optional ? <em> optional</em> : <span aria-hidden="true"> *</span>}
        </label>
        {counter}
      </div>
      {children}
      {error ? (
        <p className="field-error" id={`${id}-error`}>
          {error}
        </p>
      ) : hint ? (
        <p className="field-hint" id={`${id}-hint`}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export default function Submission({
  ref,
  touch,
  model,
}: {
  ref: Ref<HTMLElement>;
  touch: Touch;
  model: MutableRefObject<WorkshopModel>;
}) {
  const uid = useId();
  const id = (name: string) => `${uid}-${name}`;
  const [draft, setDraft] = useState<SubmissionDraft>(emptyDraft);
  const [step, setStep] = useState(0);
  const [shown, setShown] = useState<boolean[]>([false, false, false, false]);
  const [member, setMember] = useState("");
  const [tag, setTag] = useState("");
  const [dragging, setDragging] = useState(false);
  const [phase, setPhase] = useState<"form" | "sending" | "sent">("form");
  const [stage, setStage] = useState(0);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const errors = useMemo(() => validateDraft(draft), [draft]);
  const completion = useMemo(() => draftCompletion(draft), [draft]);
  const show = (field: keyof SubmissionDraft) =>
    shown[step] ? errors[field] : undefined;
  const set = <K extends keyof SubmissionDraft>(
    key: K,
    value: SubmissionDraft[K],
  ) => setDraft((d) => ({ ...d, [key]: value }));

  useEffect(() => {
    touch({ completion, step, track: draft.track || null });
  }, [completion, step, draft.track, touch]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const focusPanel = () =>
    requestAnimationFrame(() =>
      panel.current
        ?.querySelector<HTMLElement>("input, textarea, button, [tabindex]")
        ?.focus({ preventScroll: true }),
    );
  const go = (next: number) => {
    // Moving forward requires the current step to be valid; backward is always allowed.
    if (next > step) {
      for (let s = step; s < next; s++) {
        if (stepErrors(errors, s).length) {
          setShown((v) => v.map((x, i) => (i === s ? true : x)));
          setStep(s);
          requestAnimationFrame(() =>
            panel.current
              ?.querySelector<HTMLElement>("[aria-invalid='true']")
              ?.focus(),
          );
          return;
        }
      }
    }
    setStep(next);
    focusPanel();
  };

  const transmit = async () => {
    if (Object.keys(errors).length) {
      setShown([true, true, true, true]);
      const first = [0, 1, 2, 3].find((s) => stepErrors(errors, s).length);
      if (first !== undefined) setStep(first);
      return;
    }
    const manifest = JSON.stringify({ ...draft, deck: draft.deck?.name });
    const hash = await digest(manifest + Date.now());
    const time = new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "medium",
      timeZone: "Asia/Kolkata",
    }).format(new Date());
    setReceipt({
      id: `DEMO-${hash.slice(0, 4).toUpperCase()}-${hash.slice(4, 8).toUpperCase()}`,
      hash,
      time,
    });
    const reduced = model.current.reduced;
    touch({
      transmit: "sending",
      transmitStart: performance.now() / 1000,
      pulse: performance.now() / 1000,
    });
    setPhase("sending");
    setStage(0);
    if (reduced) {
      setStage(stages.length);
      setPhase("sent");
      touch({ transmit: "sent" });
      return;
    }
    const each = (TRANSMIT_SECONDS * 1000) / stages.length;
    timers.current = stages.map((_, i) =>
      window.setTimeout(() => setStage(i + 1), each * (i + 1)),
    );
    timers.current.push(
      window.setTimeout(
        () => {
          setPhase("sent");
          touch({ transmit: "sent", pulse: performance.now() / 1000 });
          requestAnimationFrame(() =>
            document.getElementById(id("receipt"))?.focus(),
          );
        },
        TRANSMIT_SECONDS * 1000 + 250,
      ),
    );
  };
  const reset = (keep: boolean) => {
    timers.current.forEach(clearTimeout);
    setPhase("form");
    setReceipt(null);
    touch({ transmit: "idle" });
    if (!keep) {
      setDraft(emptyDraft());
      setShown([false, false, false, false]);
      setStep(0);
    } else setStep(3);
    focusPanel();
  };
  const download = () => {
    if (!receipt) return;
    const blob = new Blob(
      [
        JSON.stringify(
          {
            preview: true,
            note: "Frontend preview. Nothing was uploaded or submitted.",
            receipt: receipt.id,
            sha256: receipt.hash,
            transmitted: receipt.time + " IST",
            ...draft,
            deck: draft.deck,
          },
          null,
          2,
        ),
      ],
      { type: "application/json" },
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${receipt.id.toLowerCase()}-manifest.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const addMember = () => {
    const name = member.trim();
    if (!name || draft.members.length >= 3) return;
    set("members", [...draft.members, name]);
    setMember("");
  };
  const addTag = (value: string) => {
    const t = value.trim().replace(/,$/, "");
    if (!t || draft.stack.includes(t) || draft.stack.length >= 10) return;
    set("stack", [...draft.stack, t]);
    setTag("");
  };
  const attach = (file: File | undefined) => {
    if (!file) return;
    // Only the name and size are kept; the file itself never leaves the browser.
    set("deck", { name: file.name, size: file.size });
  };
  const track = tracks.find((t) => t.id === draft.track);
  const percent = Math.round(completion * 100);

  const log = [
    {
      ok: !errors.teamName,
      text: draft.teamName.trim()
        ? `crew handshake · ${draft.teamName.trim()}`
        : "awaiting crew handshake",
    },
    {
      ok: !errors.teamId,
      text: !errors.teamId
        ? `team id ${draft.teamId.toUpperCase()} verified`
        : "team id unverified",
    },
    {
      ok: !errors.email,
      text: !errors.email
        ? `uplink channel ${draft.email}`
        : "no uplink channel",
    },
    {
      ok: !errors.track,
      text: track ? `track lock · ${track.code}` : "track unlocked",
    },
    {
      ok: !errors.title && !errors.pitch,
      text: draft.title.trim()
        ? `payload “${draft.title.trim()}”`
        : "payload unnamed",
    },
    {
      ok: !errors.repo,
      text: !errors.repo ? "repository linked" : "repository missing",
    },
    {
      ok: !!draft.deck && !errors.deck,
      text: draft.deck
        ? `deck ${formatBytes(draft.deck.size)} attached`
        : "deck not attached",
      optional: true,
    },
    {
      ok: !errors.original && !errors.rules,
      text:
        !errors.original && !errors.rules
          ? "declarations signed"
          : "declarations unsigned",
    },
  ];

  return (
    <section
      id="submit"
      className="chapter submission"
      ref={ref}
      aria-labelledby={id("title")}
    >
      <header className="chapter-head">
        <p className="eyebrow">THE UPLINK · PROJECT SUBMISSION</p>
        <h2 id={id("title")}>
          Transmit
          <br />
          your build<span>.</span>
        </h2>
        <p className="chapter-lead">
          Twenty-four hours of work, sealed into one capsule. Charge it with
          your crew, your build and your proof, then send it to the judges.
        </p>
        <p className="demo-flag">
          <span aria-hidden="true">◇</span> Frontend preview · nothing is
          uploaded or submitted
        </p>
      </header>

      <div className="uplink">
        <div className="console glass-panel" data-phase={phase}>
          <span className="panel-sheen" aria-hidden="true" />
          {phase === "form" ? (
            <>
              <ol className="step-rail" aria-label="Submission steps">
                {submissionSteps.map((s, i) => {
                  const done =
                    i < step || (shown[i] && !stepErrors(errors, i).length);
                  return (
                    <li key={s.id}>
                      <button
                        type="button"
                        aria-current={step === i ? "step" : undefined}
                        data-done={done && step !== i}
                        onClick={() => go(i)}
                      >
                        <b>{String(i + 1).padStart(2, "0")}</b>
                        <span>{s.label}</span>
                      </button>
                    </li>
                  );
                })}
                <li className="rail-line" aria-hidden="true">
                  <i style={{ width: `${(step / 3) * 100}%` }} />
                </li>
              </ol>
              <form
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                  if (step < 3) go(step + 1);
                  else transmit();
                }}
              >
                <div className="step-panel" ref={panel} key={step}>
                  <h3 className="step-title">
                    <small>Step {step + 1} of 4</small>
                    {submissionSteps[step].title}
                  </h3>
                  {step === 0 && (
                    <div className="field-grid">
                      <Field
                        id={id("team")}
                        label="Team name"
                        error={show("teamName")}
                      >
                        <input
                          id={id("team")}
                          value={draft.teamName}
                          autoComplete="organization"
                          placeholder="The Impossible Factory"
                          aria-invalid={!!show("teamName")}
                          aria-describedby={
                            show("teamName") ? id("team-error") : undefined
                          }
                          onChange={(e) => set("teamName", e.target.value)}
                        />
                      </Field>
                      <Field
                        id={id("teamid")}
                        label="Team ID"
                        hint="Issued with your shortlist email."
                        error={show("teamId")}
                      >
                        <input
                          id={id("teamid")}
                          value={draft.teamId}
                          placeholder="SSNH-042"
                          spellCheck={false}
                          aria-invalid={!!show("teamId")}
                          aria-describedby={
                            show("teamId")
                              ? id("teamid-error")
                              : id("teamid-hint")
                          }
                          onChange={(e) =>
                            set("teamId", e.target.value.toUpperCase())
                          }
                        />
                      </Field>
                      <Field
                        id={id("email")}
                        label="Team lead email"
                        error={show("email")}
                      >
                        <input
                          id={id("email")}
                          type="email"
                          autoComplete="email"
                          value={draft.email}
                          placeholder="lead@college.edu"
                          aria-invalid={!!show("email")}
                          aria-describedby={
                            show("email") ? id("email-error") : undefined
                          }
                          onChange={(e) => set("email", e.target.value)}
                        />
                      </Field>
                      <Field
                        id={id("member")}
                        label="Crew members"
                        optional
                        hint="Up to three teammates besides the lead."
                        error={show("members")}
                        counter={
                          <span className="counter">
                            {draft.members.length + 1}/4 aboard
                          </span>
                        }
                      >
                        <div className="chip-input">
                          {draft.members.map((name, i) => (
                            <span className="chip" key={name + i}>
                              {name}
                              <button
                                type="button"
                                aria-label={`Remove ${name}`}
                                onClick={() =>
                                  set(
                                    "members",
                                    draft.members.filter((_, j) => j !== i),
                                  )
                                }
                              >
                                ×
                              </button>
                            </span>
                          ))}
                          <input
                            id={id("member")}
                            value={member}
                            placeholder={
                              draft.members.length >= 3
                                ? "Crew is full"
                                : "Name, then Enter"
                            }
                            aria-invalid={!!show("members")}
                            aria-describedby={
                              show("members")
                                ? id("member-error")
                                : id("member-hint")
                            }
                            onChange={(e) => setMember(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                addMember();
                              }
                            }}
                          />
                          <button
                            type="button"
                            className="chip-add"
                            onClick={addMember}
                          >
                            Add
                          </button>
                        </div>
                      </Field>
                    </div>
                  )}
                  {step === 1 && (
                    <div className="field-grid">
                      <Field
                        id={id("title-in")}
                        label="Project title"
                        error={show("title")}
                      >
                        <input
                          id={id("title-in")}
                          value={draft.title}
                          placeholder="Name the impossible thing you built"
                          aria-invalid={!!show("title")}
                          aria-describedby={
                            show("title") ? id("title-in-error") : undefined
                          }
                          onChange={(e) => set("title", e.target.value)}
                        />
                      </Field>
                      <fieldset
                        className={`field track-field ${show("track") ? "invalid" : ""}`}
                        aria-describedby={
                          show("track") ? id("track-error") : id("track-hint")
                        }
                      >
                        <legend>
                          Track <span aria-hidden="true">*</span>
                        </legend>
                        <div className="track-picker">
                          {tracks.map((t) => (
                            <label
                              key={t.id}
                              className="track-option"
                              style={{ "--track": t.color } as CSSProperties}
                            >
                              <input
                                type="radio"
                                name={id("track")}
                                value={t.id}
                                checked={draft.track === t.id}
                                onChange={() => set("track", t.id)}
                              />
                              <span className="track-tile">
                                <TrackGlyph kind={t.glyph} />
                                <b>{t.code}</b>
                              </span>
                            </label>
                          ))}
                        </div>
                        {show("track") ? (
                          <p className="field-error" id={id("track-error")}>
                            {show("track")}
                          </p>
                        ) : (
                          <p className="field-hint" id={id("track-hint")}>
                            Track names will be announced by the organisers.
                          </p>
                        )}
                      </fieldset>
                      <Field
                        id={id("pitch")}
                        label="One-line pitch"
                        error={show("pitch")}
                        counter={
                          <span
                            className="counter"
                            data-over={draft.pitch.length > PITCH_LIMIT}
                          >
                            {draft.pitch.length}/{PITCH_LIMIT}
                          </span>
                        }
                      >
                        <input
                          id={id("pitch")}
                          value={draft.pitch}
                          placeholder="What does it do, in one breath?"
                          aria-invalid={!!show("pitch")}
                          aria-describedby={
                            show("pitch") ? id("pitch-error") : undefined
                          }
                          onChange={(e) => set("pitch", e.target.value)}
                        />
                      </Field>
                      <Field
                        id={id("desc")}
                        label="What you built"
                        hint="The problem, your approach, and what works today."
                        error={show("description")}
                        counter={
                          <span className="counter">
                            {Math.max(
                              0,
                              DESCRIPTION_MIN - draft.description.trim().length,
                            ) || "✓"}
                            {draft.description.trim().length < DESCRIPTION_MIN
                              ? " to go"
                              : ""}
                          </span>
                        }
                      >
                        <textarea
                          id={id("desc")}
                          rows={4}
                          value={draft.description}
                          aria-invalid={!!show("description")}
                          aria-describedby={
                            show("description")
                              ? id("desc-error")
                              : id("desc-hint")
                          }
                          onChange={(e) => set("description", e.target.value)}
                        />
                      </Field>
                    </div>
                  )}
                  {step === 2 && (
                    <div className="field-grid">
                      <Field
                        id={id("repo")}
                        label="Repository"
                        error={show("repo")}
                      >
                        <div className="prefixed">
                          <span aria-hidden="true">⌥</span>
                          <input
                            id={id("repo")}
                            type="url"
                            inputMode="url"
                            spellCheck={false}
                            value={draft.repo}
                            placeholder="https://github.com/team/project"
                            aria-invalid={!!show("repo")}
                            aria-describedby={
                              show("repo") ? id("repo-error") : undefined
                            }
                            onChange={(e) => set("repo", e.target.value)}
                          />
                        </div>
                      </Field>
                      <div className="field-pair">
                        <Field
                          id={id("demo")}
                          label="Live demo"
                          optional
                          error={show("demo")}
                        >
                          <input
                            id={id("demo")}
                            type="url"
                            inputMode="url"
                            spellCheck={false}
                            value={draft.demo}
                            placeholder="https://"
                            aria-invalid={!!show("demo")}
                            aria-describedby={
                              show("demo") ? id("demo-error") : undefined
                            }
                            onChange={(e) => set("demo", e.target.value)}
                          />
                        </Field>
                        <Field
                          id={id("video")}
                          label="Video walkthrough"
                          optional
                          error={show("video")}
                        >
                          <input
                            id={id("video")}
                            type="url"
                            inputMode="url"
                            spellCheck={false}
                            value={draft.video}
                            placeholder="https://"
                            aria-invalid={!!show("video")}
                            aria-describedby={
                              show("video") ? id("video-error") : undefined
                            }
                            onChange={(e) => set("video", e.target.value)}
                          />
                        </Field>
                      </div>
                      <div
                        className={`field dropzone ${dragging ? "dragging" : ""} ${show("deck") ? "invalid" : ""}`}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragging(true);
                        }}
                        onDragLeave={() => setDragging(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setDragging(false);
                          attach(e.dataTransfer.files[0]);
                        }}
                      >
                        <input
                          id={id("deck")}
                          type="file"
                          className="visually-hidden"
                          accept=".pdf,.ppt,.pptx,.key"
                          aria-describedby={
                            show("deck") ? id("deck-error") : id("deck-hint")
                          }
                          onChange={(e) => attach(e.target.files?.[0])}
                        />
                        <label htmlFor={id("deck")}>
                          <span className="drop-icon" aria-hidden="true">
                            <i />
                            <i />
                            <i />
                          </span>
                          {draft.deck ? (
                            <span className="drop-file">
                              <b>{draft.deck.name}</b>
                              <small>
                                {formatBytes(draft.deck.size)} · tap to replace
                              </small>
                            </span>
                          ) : (
                            <span className="drop-file">
                              <b>Drop your final deck here</b>
                              <small>
                                or browse · PDF, PPTX or Keynote · up to{" "}
                                {formatBytes(DECK_LIMIT)}
                              </small>
                            </span>
                          )}
                        </label>
                        {draft.deck && (
                          <button
                            type="button"
                            className="drop-clear"
                            aria-label="Remove attached deck"
                            onClick={() => set("deck", null)}
                          >
                            ×
                          </button>
                        )}
                        {show("deck") ? (
                          <p className="field-error" id={id("deck-error")}>
                            {show("deck")}
                          </p>
                        ) : (
                          <p className="field-hint" id={id("deck-hint")}>
                            Optional. The file stays in your browser in this
                            preview.
                          </p>
                        )}
                      </div>
                      <Field
                        id={id("stack")}
                        label="Built with"
                        optional
                        counter={
                          <span className="counter">
                            {draft.stack.length}/10
                          </span>
                        }
                      >
                        <div className="chip-input">
                          {draft.stack.map((s) => (
                            <span className="chip" key={s}>
                              {s}
                              <button
                                type="button"
                                aria-label={`Remove ${s}`}
                                onClick={() =>
                                  set(
                                    "stack",
                                    draft.stack.filter((x) => x !== s),
                                  )
                                }
                              >
                                ×
                              </button>
                            </span>
                          ))}
                          <input
                            id={id("stack")}
                            value={tag}
                            placeholder="Type a tool, then Enter"
                            onChange={(e) => {
                              if (e.target.value.endsWith(","))
                                addTag(e.target.value);
                              else setTag(e.target.value);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                addTag(tag);
                              }
                            }}
                          />
                        </div>
                        <div
                          className="suggestions"
                          aria-label="Suggested tools"
                        >
                          {stackSuggestions
                            .filter(
                              (s) =>
                                !draft.stack.includes(s) &&
                                (!tag ||
                                  s.toLowerCase().includes(tag.toLowerCase())),
                            )
                            .slice(0, 7)
                            .map((s) => (
                              <button
                                type="button"
                                key={s}
                                onClick={() => addTag(s)}
                              >
                                + {s}
                              </button>
                            ))}
                        </div>
                      </Field>
                    </div>
                  )}
                  {step === 3 && (
                    <div className="review">
                      <dl className="manifest">
                        <div>
                          <dt>Crew</dt>
                          <dd>
                            {draft.teamName || "—"}
                            <small>
                              {draft.teamId || "No team ID"} ·{" "}
                              {draft.members.length + 1} aboard
                            </small>
                          </dd>
                        </div>
                        <div>
                          <dt>Build</dt>
                          <dd>
                            {draft.title || "—"}
                            <small>{draft.pitch || "No pitch yet"}</small>
                          </dd>
                        </div>
                        <div>
                          <dt>Track</dt>
                          <dd>{track?.code ?? "—"}</dd>
                        </div>
                        <div>
                          <dt>Proof</dt>
                          <dd>
                            {draft.repo ? "Repository" : "—"}
                            {draft.demo ? " · Demo" : ""}
                            {draft.video ? " · Video" : ""}
                            {draft.deck ? " · Deck" : ""}
                          </dd>
                        </div>
                      </dl>
                      {[0, 1, 2].some((s) => stepErrors(errors, s).length) && (
                        <p className="review-warning" role="status">
                          Some earlier steps still need attention. Transmit will
                          take you there.
                        </p>
                      )}
                      <label
                        className={`check ${show("original") ? "invalid" : ""}`}
                      >
                        <input
                          type="checkbox"
                          checked={draft.original}
                          aria-invalid={!!show("original")}
                          onChange={(e) => set("original", e.target.checked)}
                        />
                        <span className="check-box" aria-hidden="true" />
                        <span>
                          This was built by our team during the 24-hour sprint.
                          {show("original") && (
                            <em className="field-error">{show("original")}</em>
                          )}
                        </span>
                      </label>
                      <label
                        className={`check ${show("rules") ? "invalid" : ""}`}
                      >
                        <input
                          type="checkbox"
                          checked={draft.rules}
                          aria-invalid={!!show("rules")}
                          onChange={(e) => set("rules", e.target.checked)}
                        />
                        <span className="check-box" aria-hidden="true" />
                        <span>
                          We accept the submission rules shared by the
                          organisers.
                          {show("rules") && (
                            <em className="field-error">{show("rules")}</em>
                          )}
                        </span>
                      </label>
                    </div>
                  )}
                </div>
                <div className="console-actions">
                  {step > 0 ? (
                    <button
                      type="button"
                      className="pill outline"
                      onClick={() => go(step - 1)}
                    >
                      ← Back
                    </button>
                  ) : (
                    <span />
                  )}
                  <button
                    type="submit"
                    className={`pill ${step === 3 ? "transmit" : ""}`}
                  >
                    {step < 3 ? (
                      <>
                        Continue <span aria-hidden="true">→</span>
                      </>
                    ) : (
                      <>
                        Transmit build <span aria-hidden="true">↑</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </>
          ) : phase === "sending" ? (
            <div className="transmitting" role="status" aria-live="polite">
              <div className="uplink-orb" aria-hidden="true">
                <i />
                <i />
                <i />
              </div>
              <h3>Transmitting…</h3>
              <ol className="stage-list">
                {stages.map((label, i) => (
                  <li
                    key={label}
                    data-state={
                      i < stage ? "done" : i === stage ? "active" : "idle"
                    }
                  >
                    {label}
                  </li>
                ))}
              </ol>
            </div>
          ) : (
            receipt && (
              <div className="receipt-wrap">
                <article
                  className="receipt"
                  id={id("receipt")}
                  tabIndex={-1}
                  aria-labelledby={id("receipt-title")}
                >
                  <span className="receipt-foil" aria-hidden="true" />
                  <header>
                    <p className="eyebrow">TRANSMISSION RECEIPT · DEMO</p>
                    <h3 id={id("receipt-title")}>Build received.</h3>
                    <p className="receipt-id">{receipt.id}</p>
                  </header>
                  <div className="receipt-body">
                    <dl>
                      <div>
                        <dt>Crew</dt>
                        <dd>{draft.teamName}</dd>
                      </div>
                      <div>
                        <dt>Team ID</dt>
                        <dd>{draft.teamId}</dd>
                      </div>
                      <div>
                        <dt>Build</dt>
                        <dd>{draft.title}</dd>
                      </div>
                      <div>
                        <dt>Track</dt>
                        <dd>{track?.code}</dd>
                      </div>
                      <div>
                        <dt>Logged</dt>
                        <dd>{receipt.time} IST</dd>
                      </div>
                    </dl>
                    <svg
                      className="seal"
                      viewBox="0 0 11 11"
                      role="img"
                      aria-label="Manifest seal"
                    >
                      {sealGrid(receipt.hash).map((on, i) =>
                        on ? (
                          <rect
                            key={i}
                            x={i % 11}
                            y={Math.floor(i / 11)}
                            width="0.92"
                            height="0.92"
                            rx="0.18"
                          />
                        ) : null,
                      )}
                    </svg>
                  </div>
                  <footer>
                    <code title={receipt.hash}>
                      sha256 {receipt.hash.slice(0, 24)}…
                    </code>
                    <p>
                      Demo receipt. Nothing was uploaded and no real submission
                      was made.
                    </p>
                  </footer>
                </article>
                <div className="receipt-actions">
                  <button type="button" className="pill" onClick={download}>
                    Download manifest <span aria-hidden="true">↓</span>
                  </button>
                  <button
                    type="button"
                    className="pill outline"
                    onClick={() => reset(true)}
                  >
                    Edit submission
                  </button>
                  <button
                    type="button"
                    className="text-button"
                    onClick={() => reset(false)}
                  >
                    Start a new one
                  </button>
                </div>
              </div>
            )
          )}
        </div>

        <aside className="uplink-hud" aria-label="Payload status">
          <div
            className="gauge"
            style={{ "--charge": completion } as CSSProperties}
          >
            <svg viewBox="0 0 120 120" aria-hidden="true">
              <circle className="gauge-track" cx="60" cy="60" r="52" />
              <circle
                className="gauge-fill"
                cx="60"
                cy="60"
                r="52"
                pathLength="100"
                strokeDasharray={`${percent} 100`}
              />
              {Array.from({ length: 40 }, (_, i) => (
                <line
                  key={i}
                  className={i / 40 < completion ? "on" : ""}
                  x1="60"
                  y1="2"
                  x2="60"
                  y2="7"
                  transform={`rotate(${i * 9} 60 60)`}
                />
              ))}
            </svg>
            <p>
              <strong>{percent}%</strong>
              <span>payload charge</span>
            </p>
          </div>
          <div className="hud-readout">
            <span>
              Track <b>{track?.code ?? "unlocked"}</b>
            </span>
            <span>
              Status{" "}
              <b>
                {phase === "sent"
                  ? "received"
                  : phase === "sending"
                    ? "uplinking"
                    : completion >= 0.99
                      ? "ready"
                      : "charging"}
              </b>
            </span>
          </div>
          <ul className="uplink-log" aria-label="Transmission log">
            {log.map((line, i) => (
              <li key={i} data-ok={line.ok} data-optional={line.optional}>
                <span aria-hidden="true">{line.ok ? "◆" : "◇"}</span>
                {line.text}
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </section>
  );
}
