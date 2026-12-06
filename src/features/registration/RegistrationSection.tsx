import {
  forwardRef,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { event, tracks } from "../../content/event";
import {
  MAX_TEAM_SIZE,
  MIN_TEAM_SIZE,
  clampTeamSize,
  createInitialRegistrationForm,
  getRegistrationConfig,
  parsePaymentRedirectState,
  registrationCompletionFraction,
  submitRegistration,
  validateRegistrationForm,
  type PaymentStatus,
  type RegistrationErrors,
  type RegistrationFormData,
  type RegistrationRecord,
  type RegistrationWorkflowStatus,
} from "../../content/registration";
import type { MotionModel } from "../../scene/Experience";

interface Props {
  model: React.MutableRefObject<MotionModel>;
  reduced: boolean;
  wake: () => void;
  failed: boolean;
}

const RegistrationSection = forwardRef<HTMLElement, Props>(
  function RegistrationSection({ model, reduced, wake, failed }, ref) {
    const config = useMemo(() => getRegistrationConfig(), []);
    const [form, setForm] = useState<RegistrationFormData>(() =>
      createInitialRegistrationForm(),
    );
    const [errors, setErrors] = useState<RegistrationErrors>({});
    const [submittedOnce, setSubmittedOnce] = useState(false);
    const [workflow, setWorkflow] =
      useState<RegistrationWorkflowStatus>("editing");
    const [record, setRecord] = useState<RegistrationRecord | null>(null);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [redirectPaymentState] = useState<PaymentStatus | null>(() =>
      typeof window !== "undefined"
        ? parsePaymentRedirectState(window.location.search)
        : null,
    );

    const statusRef = useRef<HTMLDivElement>(null);
    const printTimerRef = useRef<number | null>(null);

    const completion = useMemo(
      () => registrationCompletionFraction(form),
      [form],
    );

    // Sync live form completion, team size, & workflow state into the 3D scene motion ref
    useEffect(() => {
      model.current.regCompletion = completion;
      model.current.regTeamSize = clampTeamSize(form.teamSize);
      model.current.regWorkflow = workflow;
      model.current.regRecord = record;
      wake();
    }, [completion, form.teamSize, workflow, record, model, wake]);

    useEffect(() => {
      return () => {
        if (printTimerRef.current !== null) {
          window.clearTimeout(printTimerRef.current);
        }
      };
    }, []);

    const updateField = <K extends keyof RegistrationFormData>(
      key: K,
      value: RegistrationFormData[K],
    ) => {
      setForm((prev) => {
        const next = { ...prev, [key]: value };
        if (submittedOnce) {
          setErrors(validateRegistrationForm(next));
        }
        return next;
      });
      setSubmitError(null);
      if (workflow === "error") setWorkflow("editing");
    };

    const updateMember = (
      index: number,
      field: "name" | "email",
      value: string,
    ) => {
      setForm((prev) => {
        const members = prev.members.map((m, i) =>
          i === index ? { ...m, [field]: value } : m,
        );
        const next = { ...prev, members };
        if (submittedOnce) {
          setErrors(validateRegistrationForm(next));
        }
        return next;
      });
      setSubmitError(null);
      if (workflow === "error") setWorkflow("editing");
    };

    const handleSubmit = async (e: FormEvent) => {
      e.preventDefault();
      if (workflow === "validating" || workflow === "printing") return;

      setSubmittedOnce(true);
      setSubmitError(null);
      const nextErrors = validateRegistrationForm(form);
      setErrors(nextErrors);

      const errorKeys = Object.keys(nextErrors);
      if (errorKeys.length > 0) {
        setWorkflow("error");
        const firstKey = errorKeys[0];
        const fieldIdMap: Record<string, string> = {
          teamName: "reg-team-name",
          leaderName: "reg-leader-name",
          leaderPhone: "reg-leader-phone",
          leaderEmail: "reg-leader-email",
          college: "reg-college",
          trackId: "reg-track",
          teamSize: "reg-team-size",
          member_0_name: "reg-member-0-name",
          member_0_email: "reg-member-0-email",
          member_1_name: "reg-member-1-name",
          member_1_email: "reg-member-1-email",
          member_2_name: "reg-member-2-name",
          member_2_email: "reg-member-2-email",
        };
        const targetEl = document.getElementById(
          fieldIdMap[firstKey] ?? "reg-team-name",
        );
        targetEl?.focus();
        return;
      }

      setWorkflow("validating");
      try {
        const result = await submitRegistration(form, config);
        if (redirectPaymentState && result.paymentStatus === "pending") {
          result.paymentStatus = redirectPaymentState;
        }
        setRecord(result);
        setWorkflow("printing");

        if (printTimerRef.current !== null) {
          window.clearTimeout(printTimerRef.current);
        }
        printTimerRef.current = window.setTimeout(
          () => {
            setWorkflow("ready");
            statusRef.current?.focus({ preventScroll: true });
          },
          reduced ? 60 : 1050,
        );
      } catch (err) {
        setWorkflow("error");
        setSubmitError(
          err instanceof Error
            ? err.message
            : "Registration could not be completed. Please try again.",
        );
      }
    };

    const handleResetSlip = () => {
      if (printTimerRef.current !== null) {
        window.clearTimeout(printTimerRef.current);
      }
      setRecord(null);
      setWorkflow("editing");
      setSubmitError(null);
    };

    const extraMembersCount = Math.max(0, clampTeamSize(form.teamSize) - 1);
    const fillPercent =
      workflow === "ready" || workflow === "printing"
        ? 96
        : Math.round(18 + completion * 78);
    const hasErrors = Object.keys(errors).length > 0;
    const isBusy = workflow === "validating" || workflow === "printing";
    const canPay =
      record !== null &&
      record.paymentUrl !== null &&
      record.paymentStatus !== "paid" &&
      workflow === "ready";

    const handlePaymentClick = () => {
      if (!canPay || !record?.paymentUrl) return;
      window.location.assign(record.paymentUrl);
    };

    return (
      <section
        id="registration-fallback"
        className="registration-ui"
        ref={ref}
        aria-labelledby="registration-title"
        aria-hidden="true"
        inert
      >
        <div className="registration-mobile-overlay" onScroll={() => wake()}>
          <div className="registration-heading">
            <p className="eyebrow">
              {config.configured
                ? "LET'S REGISTER · OFFICIAL ENTRY"
                : "LET'S REGISTER."}
            </p>
            <h2 id="registration-title">
              Make it official<span>.</span>
            </h2>
            <p className="registration-subtitle">
              Your journey to {event.name} starts here.
            </p>
          </div>

          <div className="registration-carpet-slot" aria-hidden="true" />
          <div className="registration-machine-slot" aria-hidden="true" />

          <div className="registration-payment-bar">
            {redirectPaymentState === "cancelled" && (
              <p className="payment-state-note" role="status">
                Payment was cancelled. Your slip remains pending.
              </p>
            )}
            {redirectPaymentState === "failed" && (
              <p className="payment-state-note" role="status">
                Previous payment attempt failed. Please retry when gateway is
                active.
              </p>
            )}
            {!record && (
              <p className="payment-state-note">
                Submit team details to generate your slip
              </p>
            )}
            {record && !record.paymentUrl && (
              <p className="payment-state-note">
                {record.mode === "demo"
                  ? "Payment integration pending · Demo preview only"
                  : "Official payment link will be activated soon"}
              </p>
            )}
            <button
              type="button"
              className="payment-continue-btn"
              disabled={!canPay}
              aria-disabled={!canPay}
              onClick={handlePaymentClick}
            >
              <span>
                {record?.paymentStatus === "paid"
                  ? "Payment verified"
                  : "Continue to payment"}
              </span>
              <span className="payment-arrow" aria-hidden="true">
                →
              </span>
            </button>
          </div>
        </div>

        <button
          type="button"
          className="reg-return-front-btn"
          onClick={() =>
            window.dispatchEvent(
              new CustomEvent("scene-view", { detail: { type: "reset" } }),
            )
          }
        >
          Return to registration form ↺
        </button>

        <div className="registration-3d-stage">
          <div className="registration-3d-camera">
            <div
              className="registration-panel"
              onWheel={(e) => {
                if (e.ctrlKey || e.metaKey || e.altKey) return;
                const scroller = e.currentTarget
                  .closest(".registration-ui")
                  ?.querySelector<HTMLElement>(".registration-mobile-overlay");
                if (
                  scroller &&
                  scroller.scrollHeight > scroller.clientHeight + 2
                ) {
                  scroller.scrollTop += e.deltaY;
                  wake();
                }
              }}
            >
              <div className="scroll-cap scroll-cap-top" aria-hidden="true">
                <span className="scroll-cap-knob left" />
                <span className="scroll-cap-core" />
                <span className="scroll-cap-knob right" />
              </div>
              <div className="registration-scroll-body">
                <div className="registration-panel-header">
                  <p className="eyebrow">TEAM DETAILS</p>
                  <span
                    className="ink-meter"
                    aria-label={`Ink reservoir at ${fillPercent} percent`}
                  >
                    INK {fillPercent}%
                  </span>
                </div>

                <form
                  className="registration-form"
                  onSubmit={handleSubmit}
                  noValidate
                >
                  <div className="reg-field">
                    <label htmlFor="reg-team-name">Team name</label>
                    <input
                      id="reg-team-name"
                      name="teamName"
                      type="text"
                      autoComplete="organization"
                      placeholder="e.g. Team Astra"
                      value={form.teamName}
                      onChange={(e) => updateField("teamName", e.target.value)}
                      aria-invalid={Boolean(errors.teamName)}
                      aria-describedby={
                        errors.teamName ? "err-team-name" : undefined
                      }
                      disabled={isBusy}
                    />
                    {errors.teamName && (
                      <span
                        id="err-team-name"
                        className="reg-error"
                        role="alert"
                      >
                        {errors.teamName}
                      </span>
                    )}
                  </div>

                  <div className="reg-row">
                    <div className="reg-field">
                      <label htmlFor="reg-leader-name">Team leader name</label>
                      <input
                        id="reg-leader-name"
                        name="leaderName"
                        type="text"
                        autoComplete="name"
                        placeholder="Full name"
                        value={form.leaderName}
                        onChange={(e) =>
                          updateField("leaderName", e.target.value)
                        }
                        aria-invalid={Boolean(errors.leaderName)}
                        aria-describedby={
                          errors.leaderName ? "err-leader-name" : undefined
                        }
                        disabled={isBusy}
                      />
                      {errors.leaderName && (
                        <span
                          id="err-leader-name"
                          className="reg-error"
                          role="alert"
                        >
                          {errors.leaderName}
                        </span>
                      )}
                    </div>

                    <div className="reg-field">
                      <label htmlFor="reg-leader-phone">Phone number</label>
                      <input
                        id="reg-leader-phone"
                        name="leaderPhone"
                        type="tel"
                        autoComplete="tel"
                        placeholder="+91 98765 43210"
                        value={form.leaderPhone}
                        onChange={(e) =>
                          updateField("leaderPhone", e.target.value)
                        }
                        aria-invalid={Boolean(errors.leaderPhone)}
                        aria-describedby={
                          errors.leaderPhone ? "err-leader-phone" : undefined
                        }
                        disabled={isBusy}
                      />
                      {errors.leaderPhone && (
                        <span
                          id="err-leader-phone"
                          className="reg-error"
                          role="alert"
                        >
                          {errors.leaderPhone}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="reg-row">
                    <div className="reg-field">
                      <label htmlFor="reg-leader-email">
                        Team leader email
                      </label>
                      <input
                        id="reg-leader-email"
                        name="leaderEmail"
                        type="email"
                        autoComplete="email"
                        placeholder="name@example.com"
                        value={form.leaderEmail}
                        onChange={(e) =>
                          updateField("leaderEmail", e.target.value)
                        }
                        aria-invalid={Boolean(errors.leaderEmail)}
                        aria-describedby={
                          errors.leaderEmail ? "err-leader-email" : undefined
                        }
                        disabled={isBusy}
                      />
                      {errors.leaderEmail && (
                        <span
                          id="err-leader-email"
                          className="reg-error"
                          role="alert"
                        >
                          {errors.leaderEmail}
                        </span>
                      )}
                    </div>

                    <div className="reg-field">
                      <label htmlFor="reg-college">College / institution</label>
                      <input
                        id="reg-college"
                        name="college"
                        type="text"
                        placeholder="Your institution"
                        value={form.college}
                        onChange={(e) => updateField("college", e.target.value)}
                        aria-invalid={Boolean(errors.college)}
                        aria-describedby={
                          errors.college ? "err-college" : undefined
                        }
                        disabled={isBusy}
                      />
                      {errors.college && (
                        <span
                          id="err-college"
                          className="reg-error"
                          role="alert"
                        >
                          {errors.college}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="reg-row">
                    <div className="reg-field">
                      <label htmlFor="reg-track">Track</label>
                      <select
                        id="reg-track"
                        name="trackId"
                        value={form.trackId}
                        onChange={(e) => updateField("trackId", e.target.value)}
                        aria-invalid={Boolean(errors.trackId)}
                        disabled={isBusy}
                      >
                        {tracks.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.number} · {item.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="reg-field">
                      <label htmlFor="reg-team-size">Members</label>
                      <select
                        id="reg-team-size"
                        name="teamSize"
                        value={form.teamSize}
                        onChange={(e) =>
                          updateField(
                            "teamSize",
                            clampTeamSize(Number(e.target.value)),
                          )
                        }
                        aria-invalid={Boolean(errors.teamSize)}
                        disabled={isBusy}
                      >
                        {[1, 2, 3, 4].map((size) => (
                          <option key={size} value={size}>
                            {size} / {MAX_TEAM_SIZE}{" "}
                            {size === 1 ? "(Solo)" : "(Members)"}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {extraMembersCount > 0 && (
                    <div
                      className="reg-members-box"
                      aria-label="Additional team member details"
                    >
                      <p className="reg-members-caption">
                        Additional members ({MIN_TEAM_SIZE + 1}–{form.teamSize}{" "}
                        of {MAX_TEAM_SIZE} max)
                      </p>
                      {Array.from({ length: extraMembersCount }, (_, i) => {
                        const m = form.members[i] ?? { name: "", email: "" };
                        const nameErr = errors[`member_${i}_name`];
                        const emailErr = errors[`member_${i}_email`];
                        return (
                          <div className="reg-member-pair" key={i}>
                            <div className="reg-field compact">
                              <label htmlFor={`reg-member-${i}-name`}>
                                Member {i + 2} name
                              </label>
                              <input
                                id={`reg-member-${i}-name`}
                                type="text"
                                placeholder={`Member ${i + 2} full name`}
                                value={m.name}
                                onChange={(e) =>
                                  updateMember(i, "name", e.target.value)
                                }
                                aria-invalid={Boolean(nameErr)}
                                disabled={isBusy}
                              />
                              {nameErr && (
                                <span className="reg-error" role="alert">
                                  {nameErr}
                                </span>
                              )}
                            </div>
                            <div className="reg-field compact">
                              <label htmlFor={`reg-member-${i}-email`}>
                                Member {i + 2} email
                              </label>
                              <input
                                id={`reg-member-${i}-email`}
                                type="email"
                                placeholder="member@example.com"
                                value={m.email}
                                onChange={(e) =>
                                  updateMember(i, "email", e.target.value)
                                }
                                aria-invalid={Boolean(emailErr)}
                                disabled={isBusy}
                              />
                              {emailErr && (
                                <span className="reg-error" role="alert">
                                  {emailErr}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {submitError && (
                    <p className="reg-submit-error" role="alert">
                      {submitError}
                    </p>
                  )}

                  <div className="reg-submit-row">
                    <button
                      type="submit"
                      className="reg-submit-btn"
                      disabled={isBusy}
                      aria-busy={isBusy}
                    >
                      {workflow === "validating"
                        ? "Validating..."
                        : workflow === "printing"
                          ? "Printing slip..."
                          : record
                            ? "Reprint registration slip →"
                            : "Register team →"}
                    </button>
                    {submittedOnce && hasErrors && (
                      <span className="reg-validation-hint" role="status">
                        Review highlighted fields
                      </span>
                    )}
                    {record && workflow === "ready" && (
                      <button
                        type="button"
                        className="reg-reset-btn"
                        onClick={handleResetSlip}
                      >
                        Clear slip
                      </button>
                    )}
                  </div>
                </form>

                {record && (
                  <div
                    ref={statusRef}
                    tabIndex={-1}
                    className={`registration-status ${failed ? "fallback-slip" : ""}`}
                    aria-live="polite"
                  >
                    <div className="slip-summary-top">
                      <strong>
                        {record.teamName} ({record.referenceId})
                      </strong>
                      <span className="slip-badge">
                        {record.paymentStatus === "paid"
                          ? "PAYMENT CONFIRMED"
                          : record.paymentStatus === "cancelled"
                            ? "PAYMENT CANCELLED"
                            : record.paymentStatus === "failed"
                              ? "PAYMENT FAILED"
                              : "PAYMENT PENDING"}
                      </span>
                    </div>
                    <p>{record.statusNote}</p>
                  </div>
                )}
              </div>
              <div className="scroll-cap scroll-cap-bottom" aria-hidden="true">
                <span className="scroll-cap-knob left" />
                <span className="scroll-cap-core" />
                <span className="scroll-cap-knob right" />
              </div>
            </div>
          </div>
        </div>

        <div className="registration-semantic">
          <h3>Team registration</h3>
          <p>
            Register up to {MAX_TEAM_SIZE} members per team for {event.name} on{" "}
            {event.date} at {event.venue}.
          </p>
        </div>
      </section>
    );
  },
);

export default RegistrationSection;
