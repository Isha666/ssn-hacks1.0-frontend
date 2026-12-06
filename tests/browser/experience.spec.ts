import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { journeyScrollPosition } from "../../src/motion/choreography";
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
for (const viewport of viewports)
  test(`${viewport.name}: continuous helix journey`, async ({ page }, info) => {
    await page.setViewportSize(viewport);
    const errors: string[] = [],
      pdfRequests: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (message) => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("request", (r) => {
      if (r.url().endsWith(".pdf")) pdfRequests.push(r.url());
    });
    await page.goto("/");
    await expect(page.locator(".stage")).toHaveAttribute("data-ready", "true", {
      timeout: 60000,
    });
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
      expect(box!.x + box!.width, selector).toBeLessThanOrEqual(
        viewport.width + 1,
      );
      expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height + 1);
    }
    await expect(page.locator(".webgl canvas")).toHaveAttribute(
      "data-card-text-clear",
      "true",
    );
    const navMenuToggle = page.locator(".nav-menu-toggle");
    const clickNavSection = async (name: "About" | "Prizes") => {
      if (await navMenuToggle.isVisible()) {
        await navMenuToggle.click();
        await page
          .locator("#mobile-nav-drawer")
          .getByRole("link", { name, exact: true })
          .click();
      } else {
        await page
          .locator(".nav-links-desktop")
          .getByRole("link", { name, exact: true })
          .click();
      }
    };
    await page.screenshot({ path: info.outputPath("hero.png") });
    await clickNavSection("About");
    await expect(page.locator(".stage")).toHaveAttribute(
      "data-chapter",
      "about",
    );
    const controls = page.locator(".fact-pagination button");
    await expect(controls).toHaveCount(4);
    for (let i = 0; i < 4; i++) {
      await controls.nth(i).click();
      await expect(controls.nth(i)).toHaveAttribute("aria-pressed", "true");
      await page.waitForFunction(
        (index) =>
          Math.abs(
            Number(
              document.querySelector(".stage")?.getAttribute("data-orbit"),
            ) - index,
          ) < 0.01,
        i,
      );
    }
    await controls.nth(1).click();
    await page.waitForFunction(
      () =>
        Math.abs(
          Number(document.querySelector(".stage")?.getAttribute("data-orbit")) -
            1,
        ) < 0.01,
    );
    await page.screenshot({ path: info.outputPath("orbit.png") });
    await page.evaluate((position) => {
      scrollTo({
        top:
          (document.querySelector(".journey-split") as HTMLElement).offsetTop *
          position,
        behavior: "instant",
      });
    }, journeyScrollPosition(0.845));
    await expect(
      page.getByRole("heading", { name: "A national student hackathon." }),
    ).toBeVisible();
    for (const selector of [".section-description"]) {
      const box = await page.locator(selector).boundingBox();
      expect(box!.x).toBeGreaterThanOrEqual(0);
      expect(box!.x + box!.width, selector).toBeLessThanOrEqual(
        viewport.width + 1,
      );
      expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height + 1);
    }
    await page.waitForFunction(
      () =>
        Math.abs(
          Number(
            document.querySelector(".stage")?.getAttribute("data-progress"),
          ) - 0.845,
        ) < 0.002,
    );
    const sceneCanvas = page.locator(".webgl canvas");
    await expect(sceneCanvas).toHaveAttribute("data-source-connected", "true");
    const source = (await sceneCanvas.getAttribute("data-source-screen"))!
      .split(",")
      .map(Number);
    expect(Math.abs(source[0])).toBeLessThan(1);
    expect(Math.abs(source[1])).toBeLessThan(1);
    await page.screenshot({ path: info.outputPath("description.png") });
    await page.getByRole("link", { name: "Brochure", exact: true }).click();
    await expect(page.locator(".stage")).toHaveAttribute(
      "data-progress",
      /0.89[789]/,
    );
    await expect(page.locator(".brochure-actions")).toBeInViewport({
      ratio: 0.99,
    });
    for (const path of await page.locator(".brochure-mounts path").all())
      await expect(path).toHaveAttribute("d", /^M /);
    await page.screenshot({ path: info.outputPath("book.png") });
    await page.getByRole("link", { name: "Prizes", exact: true }).click();

    await expect(page.locator(".stage")).toHaveAttribute(
      "data-chapter",
      "prizes",
    );
    await expect(
      page.getByRole("heading", { name: /Make something\s*worth showing/ }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await expect(sceneCanvas).toHaveAttribute("data-money-only", "true");
    await page.screenshot({ path: info.outputPath("prizes.png") });
    await page.locator(".wordmark").click();
    await expect(page.locator(".stage")).toHaveAttribute(
      "data-chapter",
      "home",
    );
    expect(errors).toEqual([]);
    expect(pdfRequests).toEqual([]);
  });
test("brochure opens on the description thread, restores focus and passes accessibility", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate((position) => {
    scrollTo({
      top:
        (document.querySelector(".journey-split") as HTMLElement).offsetTop *
        position,

      behavior: "instant",
    });
  }, journeyScrollPosition(0.845));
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
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});
test("reduced motion supports direct navigation within the helix", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(
    page.getByRole("button", { name: "Resume motion", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("link", { name: "About", exact: true }).click();
  await page
    .getByRole("button", { name: "30 finalist teams", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "30 finalist teams", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
});
test("without WebGL, event facts and brochure remain readable", async ({
  page,
}) => {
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
  await expect(page.locator(".journey")).toHaveClass(/no-webgl/, {
    timeout: 60000,
  });
  await expect(
    page.getByRole("heading", { name: "Pitch online. Build at SSN." }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Download PDF", exact: true }),
  ).toBeVisible();
});

test("models can be inspected without stealing page scroll", async ({
  page,
}) => {
  await page.goto("/");
  const canvas = page.locator(".webgl canvas");
  await expect(page.locator(".stage")).toHaveAttribute("data-ready", "true", {
    timeout: 60000,
  });
  await page.getByRole("button", { name: "Pause motion", exact: true }).click();
  await page.getByRole("link", { name: "About", exact: true }).click();
  await page.mouse.move(780, 400);
  await page.mouse.down();
  await page.mouse.move(940, 450, { steps: 12 });
  await page.mouse.up();
  await expect
    .poll(async () =>
      Math.abs(Number(await canvas.getAttribute("data-view-yaw"))),
    )
    .toBeGreaterThan(0.5);
  await page.getByRole("button", { name: "Zoom in", exact: true }).click();
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-view-zoom")))
    .toBeLessThan(0.85);
  await page.keyboard.down("Shift");
  await page.mouse.move(800, 400);
  await page.mouse.down();
  await page.mouse.move(860, 420, { steps: 8 });
  await page.mouse.up();
  await page.keyboard.up("Shift");
  await expect
    .poll(async () => await canvas.getAttribute("data-view-pan"))
    .not.toBe("0.000,0.000");
  await page
    .getByRole("button", { name: "Reset model view", exact: true })
    .click();
  await expect(canvas).toHaveAttribute("data-view-yaw", "0.000");
  await expect(canvas).toHaveAttribute("data-view-zoom", "1.000");
  const before = Number(
    await page.locator(".stage").getAttribute("data-progress"),
  );
  await page.mouse.move(800, 400);
  await page.mouse.wheel(0, 300);
  await expect
    .poll(async () =>
      Number(await page.locator(".stage").getAttribute("data-progress")),
    )
    .toBeGreaterThan(before + 0.02);
  await page.getByRole("link", { name: "Prizes", exact: true }).click();
  await page
    .getByRole("button", { name: "Resume motion", exact: true })
    .click();
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-collisions")), {
      timeout: 15000,
    })
    .toBeGreaterThan(0);
});

test("fresh load builds with a visible wand and no purple placeholder", async ({
  page,
}, info) => {
  await page.goto("/");
  await expect(page.locator(".stage")).toHaveAttribute("data-ready", "true", {
    timeout: 60000,
  });
  const canvas = page.locator(".webgl canvas");
  await expect(page.locator(".geometry-fallback")).toHaveCount(0);
  await expect(canvas).toHaveAttribute("data-wand-visible", "true");
  await expect(page.locator(".hero-copy")).toHaveCSS("opacity", "0");
  await expect(page.locator(".site-header")).toHaveCSS("opacity", "0");
  await expect(canvas).toHaveAttribute("data-path-reveal", "0.000");

  await page.waitForFunction(
    () =>
      Number(
        document.querySelector(".webgl canvas")?.getAttribute("data-formation"),
      ) > 0.3,
  );
  await page.screenshot({ path: info.outputPath("wand-building.png") });

  await expect(canvas).toHaveAttribute("data-formation", "1.000", {
    timeout: 8000,
  });
  await expect(canvas).toHaveAttribute("data-wand-visible", "false");
  await expect(page.locator(".hero-copy")).toHaveCSS("opacity", "1");
});

test("scroll draws and retracts the conduit while only the helix dissolves", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const canvas = page.locator(".webgl canvas");
  await expect(page.locator(".stage")).toHaveAttribute("data-ready", "true", {
    timeout: 60000,
  });
  for (const [progress, minimum, maximum] of [
    [0.7, 0, 0],
    [0.845, 0.45, 0.65],
    [0.94, 0.9, 1],
    [0.99, 1, 1],
    [0.845, 0.45, 0.65],
  ]) {
    await page.evaluate((value) => {
      scrollTo({
        top:
          (document.querySelector(".journey-split") as HTMLElement).offsetTop *
          value,
        behavior: "instant",
      });
    }, journeyScrollPosition(progress));
    await page.waitForFunction(
      (value) =>
        Math.abs(
          Number(
            document.querySelector(".stage")?.getAttribute("data-progress"),
          ) - value,
        ) < 0.002,
      progress,
    );
    await expect
      .poll(async () => Number(await canvas.getAttribute("data-path-reveal")))
      .toBeGreaterThanOrEqual(minimum);
    await expect
      .poll(async () => Number(await canvas.getAttribute("data-path-reveal")))
      .toBeLessThanOrEqual(maximum);
    if (progress >= 0.845) {
      await expect(canvas).toHaveAttribute("data-helix-dissolved", "true");
      await expect(canvas).toHaveAttribute("data-source-connected", "true");
    }
  }
});

test("helix descent leads into an early coin transition and a staged prize assembly", async ({
  page,
}, info) => {
  await page.goto("/");
  await expect(page.locator(".stage")).toHaveAttribute("data-ready", "true", {
    timeout: 60000,
  });
  await page.getByRole("button", { name: "Pause motion", exact: true }).click();
  const canvas = page.locator(".webgl canvas");
  const scroll = async (value: number) => {
    await page.evaluate((position) => {
      scrollTo({
        top:
          (document.querySelector(".journey-split") as HTMLElement).offsetTop *
          position,
        behavior: "instant",
      });
    }, journeyScrollPosition(value));
    await page.waitForFunction(
      (p) =>
        Math.abs(
          Number(
            document.querySelector(".stage")?.getAttribute("data-progress"),
          ) - p,
        ) < 0.002,
      value,
    );
  };
  await scroll(0.28);
  await expect(canvas).toHaveAttribute("data-helix-turn", "0.000");
  await scroll(0.62);
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-helix-descent")))
    .toBeLessThan(-3);
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-helix-turn")))
    .toBeLessThan(-4.7);
  await scroll(0.932);
  await expect(canvas).toHaveAttribute("data-stand-build", "0.000");
  const completedChain = await canvas.getAttribute("data-chain-links");
  await scroll(0.935);
  await expect(canvas).toHaveAttribute("data-chain-links", completedChain!);
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-scene-warmth")))
    .toBeGreaterThan(0.5);
  await expect(canvas).toHaveAttribute("data-coins-visible", "false");
  await scroll(0.947);
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-prize-opened")))
    .toBeGreaterThan(0.4);
  await expect(canvas).toHaveAttribute("data-prize-assembled", "false");
  await page.screenshot({ path: info.outputPath("prize-opening.png") });
  await scroll(0.96);
  await expect(canvas).toHaveAttribute("data-coins-visible", "true");
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-prize-drop")))
    .toBeLessThan(8);
  await expect(canvas).toHaveAttribute("data-prize-assembled", "false");
  await page.screenshot({ path: info.outputPath("prize-dropping.png") });
  await scroll(0.99);
  await expect(canvas).toHaveAttribute("data-prize-assembled", "true");
  await page.screenshot({ path: info.outputPath("prize-assembled.png") });
});

test("coin flow follows the cursor after emerging from the pedestal", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".stage")).toHaveAttribute("data-ready", "true", {
    timeout: 60000,
  });
  await page.getByRole("link", { name: "Prizes", exact: true }).click();
  const canvas = page.locator(".webgl canvas");
  await expect(canvas).toHaveAttribute("data-coins-visible", "true");
  await page.mouse.move(700, 350);
  const before = await canvas.getAttribute("data-coin-pointer");
  await page.mouse.move(1040, 500, { steps: 10 });
  await expect
    .poll(async () => canvas.getAttribute("data-coin-pointer"))
    .not.toBe(before);
});

test("brochure entry reuses warmed shaders without requesting the PDF", async ({
  page,
}) => {
  const requests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes(".pdf")) requests.push(request.url());
  });
  await page.goto("/");
  await expect(page.locator(".webgl canvas")).toHaveAttribute(
    "data-shaders-ready",
    "true",
    { timeout: 60000 },
  );
  await page.getByRole("button", { name: "Pause motion", exact: true }).click();
  const scroll = async (p: number) => {
    await page.evaluate((value) => {
      scrollTo({
        top:
          (document.querySelector(".journey-split") as HTMLElement).offsetTop *
          value,
        behavior: "instant",
      });
    }, journeyScrollPosition(p));
    await page.waitForFunction(
      (value) =>
        Math.abs(
          Number(
            document.querySelector(".stage")?.getAttribute("data-progress"),
          ) - value,
        ) < 0.002,
      p,
    );
  };
  await scroll(0.62);
  const count = await page
    .locator(".webgl canvas")
    .getAttribute("data-shader-programs");
  await scroll(0.898);
  await expect(page.locator(".webgl canvas")).toHaveAttribute(
    "data-shader-programs",
    count!,
  );
  await expect(
    page.getByRole("button", { name: "View brochure", exact: true }),
  ).toBeVisible();
  const canvas = page.locator(".webgl canvas");
  const inlet = page.locator(".brochure-mounts path").first();
  const before = await inlet.getAttribute("d");
  await scroll(0.985);
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-chain-links")))
    .toBeGreaterThan(15);
  await expect(inlet).not.toHaveAttribute("d", before!);
  await scroll(0.898);
  await expect(
    page.getByRole("button", { name: "View brochure" }),
  ).toBeInViewport();
  await expect
    .poll(async () => Number(await canvas.getAttribute("data-chain-links")))
    .toBeLessThan(10);
  expect(requests).toEqual([]);
});

test("the conduit continues from Registration to submission, FAQ and contact", async ({
  page,
}, info) => {
  // Four long camera rides under software WebGL exceed the default budget.
  test.slow();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.locator(".webgl canvas")).toHaveAttribute(
    "data-shaders-ready",
    "true",
    { timeout: 60000 },
  );
  await page.getByRole("button", { name: "Pause motion", exact: true }).click();
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  for (const [link, heading, travel] of [
    ["Submit", /Transmit your build/, "1.000"],
    ["FAQ", /Questions,\s*answered/, "2.000"],
    ["Contact", /make\s*contact/, "3.000"],
  ] as const) {
    await nav.getByRole("link", { name: link }).click();
    await expect(page.locator(".webgl canvas")).toHaveAttribute(
      "data-after-travel",
      travel,
      { timeout: 20000 },
    );
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    await page.screenshot({ path: info.outputPath(`${link}.png`) });
  }
  // Reverse scroll returns to Registration, where the conduit begins.
  await nav.getByRole("link", { name: "Register" }).click();
  await expect(page.locator(".webgl canvas")).toHaveAttribute(
    "data-after-travel",
    "0.000",
    { timeout: 20000 },
  );
  await expect(page.locator(".stage")).toHaveAttribute(
    "data-chapter",
    "registration",
  );
});

test("Time Engine scroll, milestones and reverse transition stay readable", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto("/");
  await expect(page.locator(".stage")).toHaveAttribute("data-ready", "true", {
    timeout: 60000,
  });
  await page.getByRole("button", { name: "Pause motion", exact: true }).click();
  await page.getByRole("link", { name: "Tracks", exact: true }).click();
  await expect(page.locator(".stage")).toHaveAttribute(
    "data-chapter",
    "tracks",
  );
  await expect(
    page.getByRole("heading", { name: "Find your next frontier." }),
  ).toBeVisible();
  await expect(page.locator(".tracks-detail h3")).toHaveText("AI & ML");
  await page.locator(".track-selectors button").nth(4).click();
  await expect(page.locator(".tracks-detail h3")).toHaveText("Gaming & XR");
  await expect(page.locator(".tracks-detail")).toBeVisible();
  await page.screenshot({ path: info.outputPath("tracks-gallery.png") });

  await page.getByRole("link", { name: "Timeline", exact: true }).click();
  await expect(page.locator(".stage")).toHaveAttribute(
    "data-chapter",
    "timeline",
  );
  await expect(
    page.getByRole("heading", { name: "Make every moment count." }),
  ).toBeVisible();
  await expect(page.locator(".countdown-values span")).toHaveCount(4);
  await expect(page.locator(".live-clock")).toContainText("ASIA/KOLKATA");
  await expect(page.locator(".milestone-list button")).toHaveCount(6);
  await expect(page.locator(".tracks-ui")).toHaveAttribute(
    "aria-hidden",
    "true",
  );

  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 768, height: 1024 },
    { width: 390, height: 844 },
    { width: 844, height: 390 },
  ]) {
    await page.setViewportSize(viewport);
    await page.evaluate((position) => {
      scrollTo({
        top:
          (document.querySelector(".journey-split") as HTMLElement).offsetTop *
          position,
        behavior: "instant",
      });
    }, journeyScrollPosition(1.3));
    await page.waitForFunction(
      () =>
        Math.abs(
          Number(
            document.querySelector(".stage")?.getAttribute("data-progress"),
          ) - 1.3,
        ) < 0.01,
    );
    const trackBoxes = await page.evaluate(() =>
      [".tracks-heading", ".tracks-detail"].map((selector) => {
        const rect = document.querySelector(selector)!.getBoundingClientRect();
        return {
          selector,
          x: rect.x,
          y: rect.y,
          right: rect.right,
          bottom: rect.bottom,
        };
      }),
    );
    for (const box of trackBoxes) {
      expect(box.x, box.selector).toBeGreaterThanOrEqual(-1);
      expect(box.y, box.selector).toBeGreaterThanOrEqual(-1);
      expect(box.right, box.selector).toBeLessThanOrEqual(viewport.width + 1);
      expect(box.bottom, box.selector).toBeLessThanOrEqual(viewport.height + 1);
    }
    const trackOverlaps =
      trackBoxes[0].x < trackBoxes[1].right &&
      trackBoxes[0].right > trackBoxes[1].x &&
      trackBoxes[0].y < trackBoxes[1].bottom &&
      trackBoxes[0].bottom > trackBoxes[1].y;
    expect(
      trackOverlaps,
      `tracks overlap at ${viewport.width}x${viewport.height}`,
    ).toBe(false);

    await page.evaluate((position) => {
      scrollTo({
        top:
          (document.querySelector(".journey-split") as HTMLElement).offsetTop *
          position,
        behavior: "instant",
      });
    }, journeyScrollPosition(1.7));
    await page.waitForFunction(
      () =>
        Number(
          document.querySelector(".stage")?.getAttribute("data-progress"),
        ) > 1.69,
    );
    const boxes = await page.evaluate(() =>
      [".timeline-heading", ".timeline-clock", ".timeline-detail"].map(
        (selector) => {
          const rect = document
            .querySelector(selector)!
            .getBoundingClientRect();
          return {
            selector,
            x: rect.x,
            y: rect.y,
            right: rect.right,
            bottom: rect.bottom,
          };
        },
      ),
    );
    for (const box of boxes) {
      expect(box.x, box.selector).toBeGreaterThanOrEqual(-1);
      expect(box.y, box.selector).toBeGreaterThanOrEqual(-1);
      expect(box.right, box.selector).toBeLessThanOrEqual(viewport.width + 1);
      expect(box.bottom, box.selector).toBeLessThanOrEqual(viewport.height + 1);
    }
    for (const [a, b] of [
      [0, 1],
      [0, 2],
      [1, 2],
    ]) {
      const left = boxes[a],
        right = boxes[b];
      const overlaps =
        left.x < right.right &&
        left.right > right.x &&
        left.y < right.bottom &&
        left.bottom > right.y;
      expect(
        overlaps,
        `${left.selector} overlaps ${right.selector} at ${viewport.width}x${viewport.height}`,
      ).toBe(false);
    }
  }

  await page.locator(".milestone-list button").nth(5).click();
  await expect(page.locator(".milestone-list button").nth(5)).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect
    .poll(async () =>
      Number(
        await page.locator(".webgl canvas").getAttribute("data-time-focus"),
      ),
    )
    .toBeGreaterThan(0.8);
  await page.screenshot({
    path: info.outputPath("timeline-final-milestone.png"),
  });
  await page.evaluate((position) => {
    scrollTo({
      top:
        (document.querySelector(".journey-split") as HTMLElement).offsetTop *
        position,
      behavior: "instant",
    });
  }, journeyScrollPosition(1.575));
  await expect(page.locator(".stage")).toHaveAttribute(
    "data-chapter",
    "tracks",
  );
  await expect(page.locator(".timeline-ui")).toHaveAttribute(
    "aria-hidden",
    "true",
  );
  await expect(page.locator(".stage")).toHaveAttribute(
    "data-progress",
    "1.575",
  );
  expect(errors).toEqual([]);
});

test("registration prints a physical 3D receipt after validation, updates ink level, and reverses cleanly", async ({
  page,
}, info) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.goto("/");
  await expect(page.locator(".stage")).toHaveAttribute("data-ready", "true", {
    timeout: 60000,
  });

  // Navigate directly via top-right Register action
  await page.getByRole("link", { name: "Register", exact: true }).click();
  await expect(page.locator(".stage")).toHaveAttribute(
    "data-chapter",
    "registration",
    { timeout: 10000 },
  );
  await expect(page.locator(".registration-heading h2")).toContainText(
    "Make it official.",
  );

  // Heading stays outside the carpet panel, and scroll body has no internal scrollbar
  const desktopPlacement = await page.evaluate(() => {
    const heading = document
      .querySelector(".registration-heading")
      ?.getBoundingClientRect();
    const panel = document
      .querySelector(".registration-panel")
      ?.getBoundingClientRect();
    const body = document.querySelector(".registration-scroll-body");
    const overflowY = body ? getComputedStyle(body).overflowY : "";
    return {
      headingOutsidePanel: Boolean(
        heading && panel && heading.top < panel.top + 4,
      ),
      overflowY,
    };
  });
  expect(desktopPlacement.headingOutsidePanel).toBe(true);
  expect(desktopPlacement.overflowY).toBe("visible");

  // Zooming out keeps the registration form attached in 3D matrix3d space
  await page.getByRole("button", { name: "Zoom out" }).click();
  await expect(page.locator(".registration-panel")).toBeVisible();
  const matrixTransform = await page
    .locator(".registration-panel")
    .evaluate((el) => getComputedStyle(el).transform);
  expect(matrixTransform).toContain("matrix");
  await page
    .getByRole("button", { name: "Reset model view", exact: true })
    .click();
  await expect(page.locator(".webgl canvas")).toHaveAttribute(
    "data-view-zoom",
    "1.000",
  );

  // Invalid submission focuses first invalid field without printing
  await page.getByRole("button", { name: /Register team/i }).click();
  await expect(page.locator("#reg-team-name")).toBeFocused();
  const idleFeed = Number(
    await page.locator(".webgl canvas").getAttribute("data-reg-feed"),
  );
  expect(idleFeed).toBeLessThan(0.25);

  // Changing team size dynamically toggles member fields without internal scrollbars
  await page.locator("#reg-team-size").selectOption("4");
  await expect(page.locator("#reg-member-2-name")).toBeVisible();
  await page.locator("#reg-team-size").selectOption("2");
  await expect(page.locator("#reg-member-0-name")).toBeVisible();
  await page.locator("#reg-team-name").fill("Quantum Pulse");
  await page.locator("#reg-leader-name").fill("Kavya Nair");
  await page.locator("#reg-leader-phone").fill("+91 98401 22334");
  await page.locator("#reg-leader-email").fill("kavya@ssn.edu.in");
  await page.locator("#reg-college").fill("SSN College of Engineering");
  await page.locator("#reg-member-0-name").fill("Rohan Verma");
  await page.locator("#reg-member-0-email").fill("rohan@ssn.edu.in");

  // Submit -> physical receipt emerges (~1s / instant on reduced) & honest payment state
  await page.getByRole("button", { name: /Register team/i }).click();
  await expect(page.locator(".registration-status")).toContainText(
    "Quantum Pulse",
  );
  await expect(page.locator(".registration-status")).toContainText(
    "PAYMENT PENDING",
  );
  await expect(
    page.getByRole("button", { name: /Continue to payment/i }),
  ).toBeDisabled();
  await expect
    .poll(async () =>
      Number(
        await page.locator(".webgl canvas").getAttribute("data-reg-unroll"),
      ),
    )
    .toBeGreaterThan(0.95);
  await expect
    .poll(async () =>
      Number(await page.locator(".webgl canvas").getAttribute("data-reg-feed")),
    )
    .toBeGreaterThan(0.95);
  await page.screenshot({
    path: info.outputPath("registration-printed.png"),
  });

  // Check phone viewport layout fits hamburger header and single-column form without overflow
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate((position) => {
    scrollTo({
      top:
        (document.querySelector(".journey-split") as HTMLElement).offsetTop *
        position,
      behavior: "instant",
    });
  }, journeyScrollPosition(2.42));
  await expect(page.locator(".nav-menu-toggle")).toBeVisible();
  const phoneLayout = await page.evaluate(() => {
    const regLink = document
      .querySelector('.site-header nav > a[href="#registration"]')
      ?.getBoundingClientRect();
    const body = document.querySelector(".registration-scroll-body");
    return {
      overflowX: document.documentElement.scrollWidth > innerWidth,
      headerFits: Boolean(regLink && regLink.right <= innerWidth + 1),
      bodyOverflowY: body ? getComputedStyle(body).overflowY : "",
    };
  });
  expect(phoneLayout.overflowX).toBe(false);
  expect(phoneLayout.headerFits).toBe(true);
  expect(phoneLayout.bodyOverflowY).toBe("visible");

  // Reverse scroll smoothly restores Time Engine
  await page.evaluate((position) => {
    scrollTo({
      top:
        (document.querySelector(".journey-split") as HTMLElement).offsetTop *
        position,
      behavior: "instant",
    });
  }, journeyScrollPosition(1.824));
  await expect(page.locator(".stage")).toHaveAttribute(
    "data-chapter",
    "timeline",
  );
  expect(errors).toEqual([]);
});
