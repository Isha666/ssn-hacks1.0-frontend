import { describe, it, expect } from "vitest";
import {
  draftCompletion,
  emptyDraft,
  filterFaqs,
  formatBytes,
  afterChapter,
  afterStops,
  faqPhase,
  faqStop,
  sealGrid,
  stepErrors,
  validateDraft,
} from "../../src/motion/workshop";
import type { SubmissionDraft } from "../../src/motion/workshop";
import { faqs } from "../../src/content/sections";

const complete = (): SubmissionDraft => ({
  ...emptyDraft(),
  account: { name: "Asha Raman", email: "asha.raman@gmail.com" },
  title: "Tidewatch",
  track: "t3",
  pitch: "Flood forecasting for coastal wards.",
  description:
    "A sensor mesh plus a forecasting model that warns ward officers hours before streets flood.",
  repo: "https://github.com/team/tidewatch",
  original: true,
  rules: true,
});

describe("the continuation after the prize", () => {
  it("starts on the prize framing and rides the conduit forward only", () => {
    expect(afterChapter(0)).toMatchObject({ travel: 0, leave: 0 });
    expect(afterChapter(afterStops.submit).travel).toBe(1);
    expect(afterChapter(afterStops.faq).travel).toBe(2);
    expect(afterChapter(afterStops.contact).travel).toBe(3);
    let previous = 0;
    for (let a = 0; a <= 1; a += 0.005) {
      const c = afterChapter(a);
      expect(c.travel).toBeGreaterThanOrEqual(previous);
      previous = c.travel;
    }
  });
  it("shows exactly one chapter at each stop", () => {
    expect(afterChapter(afterStops.submit)).toMatchObject({
      submit: 1,
      faq: 0,
      contact: 0,
    });
    expect(afterChapter(afterStops.faq + 0.1)).toMatchObject({
      submit: 0,
      faq: 1,
      contact: 0,
    });
    expect(afterChapter(afterStops.contact)).toMatchObject({
      submit: 0,
      faq: 0,
      contact: 1,
    });
  });
  it("keeps copy hidden while the camera is between stations", () => {
    for (const a of [0.05, 0.36, 0.75]) {
      const c = afterChapter(a);
      expect(c.submit + c.faq + c.contact).toBeLessThan(0.05);
    }
  });
  it("never leaves a stretch of scroll idle", () => {
    // Between 0.02 and the end, either the camera travels, a station's dwell
    // advances, or the finale pulls back: every step of scroll moves something.
    const step = 0.004;
    for (let a = 0.02; a < 1 - step; a += step) {
      const x = afterChapter(a),
        y = afterChapter(a + step);
      const moved =
        Math.abs(y.travel - x.travel) +
        y.dwell.reduce((sum, d, i) => sum + Math.abs(d - x.dwell[i]), 0) +
        Math.abs(y.finale - x.finale);
      expect(moved, `idle at ${a.toFixed(3)}`).toBeGreaterThan(0);
    }
  });
  it("scrubs through every question and lands each on its stop", () => {
    expect(faqPhase(afterStops.faq)).toBe(0);
    expect(faqPhase(afterStops.faqEnd)).toBe(faqs.length - 1);
    for (let i = 0; i < faqs.length; i++)
      expect(faqPhase(faqStop(i))).toBeCloseTo(i, 6);
  });
});

describe("the submission console", () => {
  it("validates a complete draft and charges the capsule fully", () => {
    expect(validateDraft(complete())).toEqual({});
    expect(draftCompletion(complete())).toBe(1);
    expect(draftCompletion(emptyDraft())).toBe(0);
  });
  it("reports errors on the step that owns each field", () => {
    const errors = validateDraft({
      ...complete(),
      account: null,
      repo: "nope",
    });
    expect(stepErrors(errors, 0)).toEqual(["account"]);
    expect(stepErrors(errors, 1)).toEqual([]);
    expect(stepErrors(errors, 2)).toEqual(["repo"]);
  });
  it("requires a Google sign-in and an allowed repository host", () => {
    expect(validateDraft({ ...complete(), account: null }).account).toMatch(
      /Sign in with Google/,
    );
    expect(
      validateDraft({
        ...complete(),
        account: { name: "Asha", email: "not-an-email" },
      }).account,
    ).toBeTruthy();
    expect(
      validateDraft({ ...complete(), repo: "https://example.com/x" }).repo,
    ).toMatch(/GitHub/);
  });
  it("rejects oversized or unsupported decks", () => {
    expect(
      validateDraft({ ...complete(), deck: { name: "a.pdf", size: 30e6 } })
        .deck,
    ).toBeTruthy();
    expect(
      validateDraft({ ...complete(), deck: { name: "a.exe", size: 10 } }).deck,
    ).toBeTruthy();
    expect(formatBytes(2.5 * 1024 * 1024)).toBe("2.5 MB");
  });
  it("derives a mirrored, deterministic receipt seal", () => {
    const a = sealGrid("0123456789abcdef"),
      b = sealGrid("0123456789abcdef");
    expect(a).toEqual(b);
    for (let y = 0; y < 11; y++)
      for (let x = 0; x < 11; x++)
        expect(a[y * 11 + x]).toBe(a[y * 11 + (10 - x)]);
  });
});

describe("the oracle", () => {
  it("filters by category and search text", () => {
    expect(filterFaqs("all", "").every(Boolean)).toBe(true);
    const teams = filterFaqs("teams", "");
    teams.forEach((v, i) => expect(v).toBe(faqs[i].category === "teams"));
    expect(filterFaqs("all", "70,000").filter(Boolean)).toHaveLength(1);
    expect(filterFaqs("all", "zzzz").some(Boolean)).toBe(false);
  });
});
