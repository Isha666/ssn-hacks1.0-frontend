import { clamp, smooth } from "./choreography";
import { faqs } from "../content/sections";
import type { FaqCategory, TrackId } from "../content/sections";

/** Discrete state the Submission and Contact overlays share with the scene's stations. */
export interface WorkshopModel {
  completion: number;
  step: number;
  track: TrackId | null;
  transmit: "idle" | "sending" | "sent";
  transmitStart: number;
  /** Seconds timestamp of the latest contact/transmit pulse. */
  pulse: number;
  reduced: boolean;
}

export type Touch = (patch: Partial<WorkshopModel>) => void;

export const createWorkshopModel = (reduced: boolean): WorkshopModel => ({
  completion: 0,
  step: 0,
  track: null,
  transmit: "idle",
  transmitStart: 0,
  pulse: -10,
  reduced,
});

export const TRANSMIT_SECONDS = 2.8;

/**
 * The journey continues after the prize. `after` is scroll progress through that
 * continuation (0..1). The camera rides the second conduit from the prize frame to
 * the forge, the oracle and the signal loop, as the first conduit carries it to the prize.
 */
export const afterStops = {
  submit: 0.18,
  faq: 0.44,
  faqEnd: 0.64,
  contact: 0.9,
} as const;
export function afterChapter(a: number) {
  return {
    /** Prize copy fades as the camera leaves the frame. */
    leave: smooth(0, 0.035, a),
    /** Camera station along the conduit: 0 prize, 1 forge, 2 oracle, 3 signal loop. */
    travel:
      smooth(0.02, 0.135, a) + smooth(0.3, 0.41, a) + smooth(0.7, 0.81, a),
    submit: smooth(0.1, 0.15, a) * (1 - smooth(0.29, 0.33, a)),
    faq: smooth(0.39, 0.44, a) * (1 - smooth(0.67, 0.71, a)),
    contact: smooth(0.8, 0.86, a),
    /**
     * Scroll inside each stop (0..1), so no stretch of scroll is idle: the forge
     * turns under an orbiting camera, the oracle's cards ride the wire, and the
     * signal loop circulates its tags before the closing pull-back.
     */
    dwell: [
      clamp((a - 0.135) / (0.3 - 0.135)),
      clamp((a - 0.41) / (0.7 - 0.41)),
      clamp((a - 0.81) / (1 - 0.81)),
    ] as [number, number, number],
    /** Closing pull-back that reveals the whole conduit above the signal loop. */
    finale: smooth(0.9, 1, a),
  };
}
export function faqPhase(a: number, count = faqs.length) {
  return (
    clamp((a - afterStops.faq) / (afterStops.faqEnd - afterStops.faq)) *
    (count - 1)
  );
}
export const faqStop = (index: number, count = faqs.length) =>
  afterStops.faq +
  (index / Math.max(1, count - 1)) * (afterStops.faqEnd - afterStops.faq);

export interface SubmissionDraft {
  teamName: string;
  teamId: string;
  email: string;
  members: string[];
  title: string;
  track: TrackId | "";
  pitch: string;
  description: string;
  repo: string;
  demo: string;
  video: string;
  deck: { name: string; size: number } | null;
  stack: string[];
  original: boolean;
  rules: boolean;
}

export const emptyDraft = (): SubmissionDraft => ({
  teamName: "",
  teamId: "",
  email: "",
  members: [],
  title: "",
  track: "",
  pitch: "",
  description: "",
  repo: "",
  demo: "",
  video: "",
  deck: null,
  stack: [],
  original: false,
  rules: false,
});

export type DraftErrors = Partial<Record<keyof SubmissionDraft, string>>;

const isUrl = (value: string) => {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
};

export const PITCH_LIMIT = 120;
export const DESCRIPTION_MIN = 60;
export const DECK_LIMIT = 25 * 1024 * 1024;

export const stepFields: (keyof SubmissionDraft)[][] = [
  ["teamName", "teamId", "email", "members"],
  ["title", "track", "pitch", "description"],
  ["repo", "demo", "video", "deck", "stack"],
  ["original", "rules"],
];

export function validateDraft(d: SubmissionDraft): DraftErrors {
  const e: DraftErrors = {};
  if (d.teamName.trim().length < 2) e.teamName = "Enter your team name.";
  if (!/^SSNH-\d{3}$/i.test(d.teamId.trim()))
    e.teamId = "Use the team ID format SSNH-000.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email.trim()))
    e.email = "Enter a valid email address.";
  if (d.members.length > 3)
    e.members = "A team has at most four members including the lead.";
  if (d.title.trim().length < 3) e.title = "Give your project a title.";
  if (!d.track) e.track = "Choose the track you built for.";
  if (!d.pitch.trim()) e.pitch = "Write a one-line pitch.";
  else if (d.pitch.length > PITCH_LIMIT)
    e.pitch = `Keep the pitch under ${PITCH_LIMIT} characters.`;
  if (d.description.trim().length < DESCRIPTION_MIN)
    e.description = `Describe the build in at least ${DESCRIPTION_MIN} characters.`;
  if (!isUrl(d.repo.trim()))
    e.repo = "Paste the full repository link, starting with https://.";
  else if (!/github\.com|gitlab\.com|bitbucket\.org/i.test(d.repo))
    e.repo = "Use a GitHub, GitLab or Bitbucket repository link.";
  if (d.demo.trim() && !isUrl(d.demo.trim()))
    e.demo = "Paste a full link, starting with https://.";
  if (d.video.trim() && !isUrl(d.video.trim()))
    e.video = "Paste a full link, starting with https://.";
  if (d.deck && d.deck.size > DECK_LIMIT)
    e.deck = "The deck must be 25 MB or smaller.";
  if (d.deck && !/\.(pdf|pptx?|key)$/i.test(d.deck.name))
    e.deck = "Attach a PDF, PPT, PPTX or Keynote file.";
  if (!d.original) e.original = "Confirm the work was built by your team.";
  if (!d.rules) e.rules = "Accept the submission rules.";
  return e;
}

export const stepErrors = (errors: DraftErrors, step: number) =>
  stepFields[step].filter((field) => errors[field]);

/** Share of required fields that are valid, 0..1 (1 = ready to transmit). */
export function draftCompletion(d: SubmissionDraft) {
  const errors = validateDraft(d);
  const required: (keyof SubmissionDraft)[] = [
    "teamName",
    "teamId",
    "email",
    "title",
    "track",
    "pitch",
    "description",
    "repo",
    "original",
    "rules",
  ];
  return clamp(required.filter((f) => !errors[f]).length / required.length);
}

export function filterFaqs(category: FaqCategory, query: string) {
  const q = query.trim().toLowerCase();
  return faqs.map(
    (item) =>
      (category === "all" || item.category === category) &&
      (!q ||
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q)),
  );
}

export function formatBytes(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / 1024 / 1024).toFixed(1)} MB`;
}

/** Deterministic square glyph grid derived from a hex digest (for the receipt seal). */
export function sealGrid(hex: string, size = 11) {
  const cells: boolean[] = [];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < Math.ceil(size / 2); x++) {
      const nibble = parseInt(hex[(y * 6 + x) % hex.length] || "0", 16);
      cells[y * size + x] = (nibble + x + y) % 3 !== 0;
    }
  for (let y = 0; y < size; y++)
    for (let x = Math.ceil(size / 2); x < size; x++)
      cells[y * size + x] = cells[y * size + (size - 1 - x)];
  return cells;
}

export async function digest(text: string) {
  const bytes = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
