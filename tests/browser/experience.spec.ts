import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const viewports = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "wide", width: 1920, height: 1080 },
  { name: "laptop", width: 1280, height: 720 },
  { name: "tablet-landscape", width: 1024, height: 768 },
  { name: "tablet-portrait", width: 768, height: 1024 },
  { name: "phone", width: 390, height: 844 },
  { name: "small-phone", width: 360, height: 800 },
  { name: "compact-phone", width: 320, height: 568 },
  { name: "phone-landscape", width: 844, height: 390 },
];
for (const viewport of viewports) {
  test(`${viewport.name}: hero, About, facts and reverse scroll`, async ({
    page,
  }, info) => {
    await page.setViewportSize(viewport);
    const errors: string[] = [];
    const pdfRequests: string[] = [];
    page.on("request", (request) => {
      if (request.url().endsWith(".pdf")) pdfRequests.push(request.url());
    });
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("/");
    await expect(page.locator(".stage")).toHaveAttribute("data-ready", "true", {
      timeout: 30000,
    });
    await expect(
      page.getByRole("heading", { name: "Build the impossible." }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Pause motion", exact: true })
      .click();
    for (const selector of [
      ".hero-copy h1",
      ".explore",
      ".wordmark",
      ".site-header nav",
      ".motion-toggle",
    ]) {
      const box = await page.locator(selector).boundingBox();
      expect(box).toBeTruthy();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width + 1);
      expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height + 1);
    }
    await page.screenshot({ path: info.outputPath("hero.png") });
    await page
      .getByRole("link", { name: "Explore the experience", exact: true })
      .click();
    await expect(page.locator(".stage")).toHaveAttribute(
      "data-chapter",
      "about",
    );
    await page.waitForFunction(
      () =>
        Number(
          document.querySelector(".stage")?.getAttribute("data-progress"),
        ) > 0.47,
    );
    await expect(
      page.getByRole("heading", { name: "About the impossible." }),
    ).toBeVisible();
    const buttons = page.locator(".fact-controls button");
    expect(await buttons.count()).toBe(4);
    for (let i = 0; i < 4; i++) {
      await buttons.nth(i).click();
      await expect(buttons.nth(i)).toHaveAttribute("aria-pressed", "true");
    }
    await buttons.nth(1).click();
    for (const selector of [
      ".about-copy h2",
      ".brochure-actions",
      ".fact-controls",
    ]) {
      const box = await page.locator(selector).boundingBox();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width + 1);
      expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height + 1);
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({ path: info.outputPath("about.png") });
    await page.evaluate(() => {
      const node = document.querySelector(".journey") as HTMLElement;
      window.scrollTo({
        top: (node.offsetHeight - innerHeight) * 0.96,
        behavior: "instant",
      });
    });
    await page.waitForFunction(
      () =>
        Number(
          document.querySelector(".stage")?.getAttribute("data-progress"),
        ) > 0.94,
    );
    await expect(page.locator(".site-header")).toBeVisible();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect(page.locator(".stage")).toHaveAttribute(
      "data-chapter",
      "hero",
    );
    await expect(
      page.getByRole("heading", { name: "Build the impossible." }),
    ).toBeVisible();
    expect(errors).toEqual([]);
    expect(pdfRequests).toEqual([]);
  });
}
test("brochure, keyboard navigation and accessible About", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "About", exact: true }).click();
  await expect(page.locator(".stage")).toHaveAttribute("data-chapter", "about");
  await page
    .getByRole("button", { name: "View brochure", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(
    page.getByTitle("SSN Hacks sponsorship brochure"),
  ).toHaveAttribute("src", "/ssn-hacks-sponsorship-brochure.pdf");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(
    page.getByRole("button", { name: "View brochure", exact: true }),
  ).toBeFocused();
  const response = await page.request.get(
    "/ssn-hacks-sponsorship-brochure.pdf",
  );
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toContain("application/pdf");
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});
test("reduced motion retains direct readable facts", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Resume motion", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("link", { name: "About", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "About the impossible." }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "30 finalist teams", exact: true }),
  ).toBeVisible();
});
test("content remains usable without WebGL", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      ...args: unknown[]
    ) {
      if (type.includes("webgl")) return null;
      return original.apply(this, [type, ...args] as Parameters<
        typeof original
      >);
    } as typeof original;
  });
  await page.goto("/");
  await expect(page.locator(".journey")).toHaveClass(/no-webgl/);
  await page.getByRole("link", { name: "About", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "About the impossible." }),
  ).toBeVisible();
  await expect(page.locator(".fact-controls button")).toHaveCount(4);
});
