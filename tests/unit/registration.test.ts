import { describe, expect, it } from "vitest";
import {
  clampTeamSize,
  createInitialRegistrationForm,
  getRegistrationConfig,
  parsePaymentRedirectState,
  registrationCompletionFraction,
  submitRegistration,
  validateRegistrationForm,
} from "../../src/content/registration";
import {
  SECTION_ANCHORS,
  registrationProgress,
  registrationUnroll,
  stops,
} from "../../src/motion/choreography";

describe("registration form validation, ink progress, and honest demo adapter", () => {
  it("maps registration local progress and descending 3D anchors reversibly", () => {
    expect(stops.registration).toBe(2.14);
    expect(registrationProgress(2.14)).toBe(0);
    expect(registrationProgress(2.42)).toBeCloseTo(0.5, 10);
    expect(registrationProgress(2.7)).toBe(1);
    expect(registrationUnroll(2.1)).toBe(0);
    expect(registrationUnroll(2.22)).toBeGreaterThan(0.4);
    expect(registrationUnroll(2.34)).toBe(1);
    expect(SECTION_ANCHORS.tracks.y).toBeLessThan(0);
    expect(SECTION_ANCHORS.timeline.y).toBeLessThan(SECTION_ANCHORS.tracks.y);
    expect(SECTION_ANCHORS.registration.y).toBeLessThan(
      SECTION_ANCHORS.timeline.y,
    );
    expect(SECTION_ANCHORS.timeline.z).toBeLessThan(SECTION_ANCHORS.tracks.z);
    expect(SECTION_ANCHORS.registration.z).toBeLessThan(
      SECTION_ANCHORS.timeline.z,
    );
  });

  it("enforces official 1 to 4 team member bounds", () => {
    expect(clampTeamSize(0)).toBe(1);
    expect(clampTeamSize(1)).toBe(1);
    expect(clampTeamSize(4)).toBe(4);
    expect(clampTeamSize(9)).toBe(4);
    expect(clampTeamSize(Number.NaN)).toBe(1);
  });

  it("validates required team, leader, contact, track, and dynamic member fields", () => {
    const form = createInitialRegistrationForm();
    const initialErrors = validateRegistrationForm(form);
    expect(initialErrors.teamName).toBeTruthy();
    expect(initialErrors.leaderEmail).toBeTruthy();
    expect(initialErrors.leaderPhone).toBeTruthy();
    expect(initialErrors.member_0_name).toBeTruthy();
    expect(initialErrors.member_1_email).toBeTruthy();

    form.teamName = "Circuit Breakers";
    form.leaderName = "Ananya Rao";
    form.leaderEmail = "ananya@ssn.edu.in";
    form.leaderPhone = "+91 98765 43210";
    form.college = "SSN College of Engineering";
    form.teamSize = 1; // Solo team -> no extra member fields required
    expect(validateRegistrationForm(form)).toEqual({});
    expect(registrationCompletionFraction(form)).toBe(1);

    // Expanding to 2 members dynamically requires Member 2 name and email
    form.teamSize = 2;
    const expandedErrors = validateRegistrationForm(form);
    expect(expandedErrors.member_0_name).toBeTruthy();
    expect(expandedErrors.member_0_email).toBeTruthy();
    expect(registrationCompletionFraction(form)).toBeLessThan(1);
  });

  it("does not fabricate a payment URL when no backend is configured", async () => {
    const config = getRegistrationConfig();
    expect(config.endpoint).toBeNull();
    expect(config.paymentUrl).toBeNull();

    const form = createInitialRegistrationForm();
    form.teamName = "Photon Forge";
    form.leaderName = "Karthik S";
    form.leaderEmail = "karthik@example.com";
    form.leaderPhone = "9876543210";
    form.college = "SSN College of Engineering";
    form.teamSize = 1;

    const slip = await submitRegistration(form, config);
    expect(slip.mode).toBe("demo");
    expect(slip.teamName).toBe("Photon Forge");
    expect(slip.paymentStatus).toBe("pending");
    expect(slip.paymentUrl).toBeNull();
  });

  it("parses payment redirect status parameters cleanly", () => {
    expect(parsePaymentRedirectState("?payment=cancelled")).toBe("cancelled");
    expect(parsePaymentRedirectState("?payment=failed")).toBe("failed");
    expect(parsePaymentRedirectState("?payment=success")).toBe("paid");
    expect(parsePaymentRedirectState("")).toBeNull();
  });
});
