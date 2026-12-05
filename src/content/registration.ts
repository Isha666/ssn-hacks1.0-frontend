import { event, tracks } from "./event";

export interface RegistrationMember {
  name: string;
  email: string;
}

export interface RegistrationFormData {
  teamName: string;
  leaderName: string;
  leaderEmail: string;
  leaderPhone: string;
  college: string;
  teamSize: number;
  trackId: string;
  members: RegistrationMember[];
}

export type RegistrationErrors = Partial<Record<string, string>>;

export type RegistrationWorkflowStatus =
  | "editing"
  | "validating"
  | "printing"
  | "ready"
  | "error";

export type PaymentStatus = "pending" | "paid" | "cancelled" | "failed";

export interface RegistrationRecord {
  mode: "live" | "demo";
  referenceId: string;
  teamName: string;
  leaderName: string;
  leaderEmail: string;
  leaderPhone: string;
  college: string;
  teamSize: number;
  trackId: string;
  trackName: string;
  members: RegistrationMember[];
  submittedAtIso: string;
  paymentStatus: PaymentStatus;
  paymentUrl: string | null;
  statusNote: string;
}

export interface RegistrationConfig {
  endpoint: string | null;
  paymentUrl: string | null;
  configured: boolean;
}

export const MIN_TEAM_SIZE = 1;
export const MAX_TEAM_SIZE = 4;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function createInitialRegistrationForm(): RegistrationFormData {
  return {
    teamName: "",
    leaderName: "",
    leaderEmail: "",
    leaderPhone: "",
    college: "",
    teamSize: 3,
    trackId: tracks[0]?.id ?? "ai-ml",
    members: [
      { name: "", email: "" },
      { name: "", email: "" },
      { name: "", email: "" },
    ],
  };
}

export function getRegistrationConfig(): RegistrationConfig {
  const env = (import.meta as { env?: Record<string, string | undefined> }).env;
  const rawEndpoint = env?.VITE_REGISTRATION_ENDPOINT?.trim() ?? "";
  const rawPayment = env?.VITE_PAYMENT_URL?.trim() ?? "";
  const endpoint = rawEndpoint.length > 0 ? rawEndpoint : null;
  const paymentUrl = /^https?:\/\//i.test(rawPayment) ? rawPayment : null;
  return {
    endpoint,
    paymentUrl,
    configured: endpoint !== null,
  };
}

export function parsePaymentRedirectState(search: string): PaymentStatus | null {
  const params = new URLSearchParams(search);
  const raw = params.get("payment")?.toLowerCase();
  if (raw === "success" || raw === "paid") return "paid";
  if (raw === "cancelled" || raw === "canceled") return "cancelled";
  if (raw === "failed" || raw === "error") return "failed";
  return null;
}

function normalizePhoneDigits(value: string): string {
  return value.replace(/\D/g, "");
}

export function isValidPhone(value: string): boolean {
  const digits = normalizePhoneDigits(value.trim());
  return digits.length >= 10 && digits.length <= 13;
}

export function clampTeamSize(size: number): number {
  if (!Number.isFinite(size)) return MIN_TEAM_SIZE;
  return Math.max(MIN_TEAM_SIZE, Math.min(MAX_TEAM_SIZE, Math.round(size)));
}

export function validateRegistrationForm(
  form: RegistrationFormData,
): RegistrationErrors {
  const errors: RegistrationErrors = {};
  if (form.teamName.trim().length < 2) {
    errors.teamName = "Enter your team name (at least 2 characters).";
  }
  if (form.leaderName.trim().length < 2) {
    errors.leaderName = "Enter the team leader's full name.";
  }
  if (!EMAIL_RE.test(form.leaderEmail.trim())) {
    errors.leaderEmail = "Enter a valid leader email address.";
  }
  if (!isValidPhone(form.leaderPhone)) {
    errors.leaderPhone = "Enter a valid 10–13 digit phone number.";
  }
  if (form.college.trim().length < 2) {
    errors.college = "Enter your college or institution name.";
  }
  if (
    !Number.isInteger(form.teamSize) ||
    form.teamSize < MIN_TEAM_SIZE ||
    form.teamSize > MAX_TEAM_SIZE
  ) {
    errors.teamSize = `Team size must be between ${MIN_TEAM_SIZE} and ${MAX_TEAM_SIZE} members.`;
  }
  if (!tracks.some((item) => item.id === form.trackId)) {
    errors.trackId = "Select an official track slot.";
  }

  const extraCount = clampTeamSize(form.teamSize) - 1;
  for (let i = 0; i < extraCount; i++) {
    const member = form.members[i] ?? { name: "", email: "" };
    if (member.name.trim().length < 2) {
      errors[`member_${i}_name`] = `Enter Member ${i + 2}'s full name.`;
    }
    if (!EMAIL_RE.test(member.email.trim())) {
      errors[`member_${i}_email`] = `Enter a valid email for Member ${i + 2}.`;
    }
  }
  return errors;
}

/**
 * Computes validated completion fraction (0..1) based on valid required fields
 * rather than raw character counts so the reservoir level responds truthfully.
 */
export function registrationCompletionFraction(
  form: RegistrationFormData,
): number {
  const size = clampTeamSize(form.teamSize);
  const checks: boolean[] = [
    form.teamName.trim().length >= 2,
    form.leaderName.trim().length >= 2,
    EMAIL_RE.test(form.leaderEmail.trim()),
    isValidPhone(form.leaderPhone),
    form.college.trim().length >= 2,
    tracks.some((item) => item.id === form.trackId),
  ];
  for (let i = 0; i < size - 1; i++) {
    const m = form.members[i] ?? { name: "", email: "" };
    checks.push(m.name.trim().length >= 2);
    checks.push(EMAIL_RE.test(m.email.trim()));
  }
  const passed = checks.filter(Boolean).length;
  return passed / checks.length;
}

function demoCodeFromName(teamName: string): string {
  let hash = 0;
  for (let i = 0; i < teamName.length; i++) {
    hash = (hash * 31 + teamName.charCodeAt(i)) % 9000;
  }
  return `DEMO-${String(1000 + Math.abs(hash)).slice(-4)}`;
}

export async function submitRegistration(
  form: RegistrationFormData,
  config: RegistrationConfig = getRegistrationConfig(),
): Promise<RegistrationRecord> {
  const errors = validateRegistrationForm(form);
  if (Object.keys(errors).length > 0) {
    throw new Error("Registration details are incomplete or invalid.");
  }

  const teamSize = clampTeamSize(form.teamSize);
  const selectedTrack =
    tracks.find((item) => item.id === form.trackId) ?? tracks[0];
  const extraMembers = form.members.slice(0, teamSize - 1).map((m) => ({
    name: m.name.trim(),
    email: m.email.trim(),
  }));

  if (config.endpoint) {
    const response = await fetch(config.endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event: event.name,
        teamName: form.teamName.trim(),
        leaderName: form.leaderName.trim(),
        leaderEmail: form.leaderEmail.trim(),
        leaderPhone: form.leaderPhone.trim(),
        college: form.college.trim(),
        teamSize,
        trackId: selectedTrack.id,
        members: extraMembers,
      }),
    });
    if (!response.ok) {
      throw new Error(
        `Registration server returned status ${response.status}. Please try again.`,
      );
    }
    const payload = (await response.json()) as {
      referenceId?: string;
      paymentStatus?: PaymentStatus;
      paymentUrl?: string | null;
      statusNote?: string;
    };
    const safePaymentUrl =
      typeof payload.paymentUrl === "string" &&
      /^https?:\/\//i.test(payload.paymentUrl)
        ? payload.paymentUrl
        : config.paymentUrl;

    return {
      mode: "live",
      referenceId: payload.referenceId?.trim() || "REGISTERED",
      teamName: form.teamName.trim(),
      leaderName: form.leaderName.trim(),
      leaderEmail: form.leaderEmail.trim(),
      leaderPhone: form.leaderPhone.trim(),
      college: form.college.trim(),
      teamSize,
      trackId: selectedTrack.id,
      trackName: selectedTrack.name,
      members: extraMembers,
      submittedAtIso: new Date().toISOString(),
      paymentStatus: payload.paymentStatus ?? "pending",
      paymentUrl: safePaymentUrl,
      statusNote:
        payload.statusNote?.trim() ||
        (safePaymentUrl
          ? "Application recorded. Complete payment using the payment portal."
          : "Application recorded. Official payment link will be activated shortly."),
    };
  }

  return {
    mode: "demo",
    referenceId: demoCodeFromName(form.teamName.trim()),
    teamName: form.teamName.trim(),
    leaderName: form.leaderName.trim(),
    leaderEmail: form.leaderEmail.trim(),
    leaderPhone: form.leaderPhone.trim(),
    college: form.college.trim(),
    teamSize,
    trackId: selectedTrack.id,
    trackName: selectedTrack.name,
    members: extraMembers,
    submittedAtIso: new Date().toISOString(),
    paymentStatus: "pending",
    paymentUrl: null,
    statusNote:
      "Application preview generated locally. Live registration backend and payment gateway are not configured in this build.",
  };
}
