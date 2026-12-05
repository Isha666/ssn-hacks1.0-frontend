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
  teamName: "Quantum Ferrets",
  teamId: "SSNH-042",
  email: "lead@ssn.edu.in",
  title: "Tidewatch",
  track: "t3",
  pitch: "Flood forecasting for coastal wards.",
  description:
    "A sensor mesh plus a forecasting model that warns ward officers hours before streets flood.",
  repo: "https://github.com/team/tidewatch",
  original: true,
  rules: true,
});

describe("the shaft descent", () => {
  it("holds each station at its stop and descends monotonically", () => {
    expect(afterChapter(afterStops.submit).station).toBe(0);
    expect(afterChapter(afterStops.faq).station).toBe(1);
    expect(afterChapter(afterStops.contact).station).toBe(2);
    let previous = 0;
    for (let p = 0; p <= 1; p += 0.005) {
      const c = afterChapter(p);
      expect(c.station).toBeGreaterThanOrEqual(previous);
      previous = c.station;
      // Some chapter is always readable or arriving; no blank stretch.
      expect(
        c.submit + c.faq + c.contact + Math.min(1, c.station % 1 ? 1 : 0),
      ).toBeGreaterThan(0);
    }
  });
  it("shows exactly one chapter at each stop", () => {
    const at = (p: number) => afterChapter(p);
    expect(at(afterStops.submit)).toMatchObject({
      submit: 1,
      faq: 0,
      contact: 0,
    });
    expect(at(afterStops.faq + 0.1)).toMatchObject({
      submit: 0,
      faq: 1,
      contact: 0,
    });
    expect(at(afterStops.contact)).toMatchObject({
      submit: 0,
      faq: 0,
      contact: 1,
    });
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
    const errors = validateDraft({ ...complete(), teamId: "42", repo: "nope" });
    expect(stepErrors(errors, 0)).toEqual(["teamId"]);
    expect(stepErrors(errors, 1)).toEqual([]);
    expect(stepErrors(errors, 2)).toEqual(["repo"]);
  });
  it("enforces the four-member limit and repository hosts", () => {
    expect(
      validateDraft({ ...complete(), members: ["a", "b", "c", "d"] }).members,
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
