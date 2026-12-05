import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { event, facts } from "./content/event";
import { cardPhase, chapter, stops, smooth } from "./motion/choreography";
import { defaultView } from "./scene/SceneInput";
import Submission from "./features/Submission";
import Faq from "./features/Faq";
import Contact from "./features/Contact";
import "./features/afterword.css";
import { faqs } from "./content/sections";
import {
  afterChapter,
  afterStops,
  createWorkshopModel,
  faqPhase,
  faqStop,
} from "./motion/workshop";
import type { Touch } from "./motion/workshop";
import type { MotionModel } from "./scene/Experience";
const Experience = lazy(() => import("./scene/Experience"));
gsap.registerPlugin(ScrollTrigger, useGSAP);
class SceneBoundary extends Component<
  { children: ReactNode; onError: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
const Star = () => (
  <svg viewBox="0 0 44 44" aria-hidden="true" fill="none">
    <path d="M22 1v42M1 22h42M7 7l30 30M7 37 37 7" />
    <circle cx="22" cy="22" r="11" />
    <path d="m22 8 4 10 10 4-10 4-4 10-4-10-10-4 10-4Z" />
  </svg>
);
export default function App() {
  const navigationTween = useRef<gsap.core.Tween | null>(null);
  const journey = useRef<HTMLElement>(null),
    stage = useRef<HTMLDivElement>(null),
    split = useRef<HTMLDivElement>(null),
    overlays = useRef<(HTMLElement | null)[]>([]),
    hero = useRef<HTMLElement>(null),
    about = useRef<HTMLElement>(null),
    prizes = useRef<HTMLElement>(null),
    description = useRef<HTMLDivElement>(null),
    brochure = useRef<HTMLDivElement>(null),
    pagination = useRef<HTMLDivElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const [reduced, setReduced] = useState(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    ),
    [paused, setPaused] = useState(reduced),
    [ready, setReady] = useState(false),
    [failed, setFailed] = useState(false),
    [fontsReady, setFontsReady] = useState(false),
    [section, setSection] = useState("home"),
    [activeFact, setActiveFact] = useState(0),
    [dialogType, setDialogType] = useState<"brochure" | "registration">(
      "brochure",
    ),
    [dialogOpen, setDialogOpen] = useState(false),
    [question, setQuestion] = useState(0);
  const model = useRef<MotionModel>({
    progress: 0,
    after: 0,
    work: createWorkshopModel(reduced),
    selected: null,
    pointerX: 0,
    pointerY: 0,
    paused: reduced,
    reduced,
    visible: true,
    view: defaultView(),
  });
  const wake = useCallback(
    () => window.dispatchEvent(new Event("scene-invalidate")),
    [],
  );
  const touch = useCallback<Touch>(
    (patch) => {
      Object.assign(model.current.work, patch);
      wake();
    },
    [wake],
  );
  // The prize journey keeps its original scroll range; the continuation follows it.
  const ranges = () => {
    const top = journey.current!.getBoundingClientRect().top + scrollY,
      first = Math.max(1, split.current?.offsetTop ?? 1),
      second = Math.max(1, journey.current!.offsetHeight - innerHeight - first);
    return { top, first, second };
  };
  const navigate = useCallback(
    (progress: number, hash: string) => {
      if (!journey.current) return;
      navigationTween.current?.kill();
      if (failed) {
        document
          .getElementById(
            hash === "home"
              ? "home"
              : hash === "prizes"
                ? "prize-fallback"
                : "facts",
          )
          ?.scrollIntoView({ behavior: "instant" });
        return;
      }
      ScrollTrigger.refresh();
      const { top, first: range } = ranges();
      const destination = top + Math.max(1, range) * progress;
      // Navbar routes enter at the relevant threshold instead of flying through every chapter.
      const entry =
        hash === "prizes"
          ? 0.86
          : hash === "about" && progress === stops.about
            ? 0.08
            : progress;
      if (!reduced && entry !== progress) {
        window.scrollTo({
          top: top + Math.max(1, range) * entry,
          behavior: "instant",
        });
        const scroll = { y: top + Math.max(1, range) * entry };
        navigationTween.current = gsap.to(scroll, {
          y: destination,
          duration: 1.05,
          ease: "power2.inOut",
          onUpdate: () =>
            window.scrollTo({ top: scroll.y, behavior: "instant" }),
        });
      } else
        window.scrollTo({
          top: destination,
          behavior: reduced ? "instant" : "smooth",
        });
      history.replaceState(null, "", "#" + hash);
    },
    [failed, reduced],
  );
  useEffect(() => {
    const cancel = () => navigationTween.current?.kill();
    window.addEventListener("wheel", cancel, { passive: true });
    window.addEventListener("touchstart", cancel, { passive: true });
    return () => {
      cancel();
      window.removeEventListener("wheel", cancel);
      window.removeEventListener("touchstart", cancel);
    };
  }, []);
  const navigateAfter = useCallback(
    (after: number, hash: string) => {
      if (!journey.current) return;
      navigationTween.current?.kill();
      if (failed) {
        const panel = { submit: ".uplink-ui", faq: ".oracle-ui" }[hash];
        document
          .querySelector(panel ?? ".signal-ui")
          ?.scrollIntoView({ behavior: "instant" });
        return;
      }
      ScrollTrigger.refresh();
      const { top, first, second } = ranges();
      window.scrollTo({
        top: top + first + second * after,
        behavior: reduced ? "instant" : "smooth",
      });
      history.replaceState(null, "", "#" + hash);
    },
    [failed, reduced],
  );
  const fact = useCallback(
    (i: number) => {
      navigate(stops.date + (i * (stops.members - stops.date)) / 3, "about");
    },
    [navigate],
  );
  useEffect(() => {
    if (failed) document.documentElement.dataset.sceneIntro = "ready";
  }, [failed]);
  const onReady = useCallback(() => setReady(true), []),
    onError = useCallback(() => setFailed(true), []);
  useEffect(() => {
    document.fonts.ready.then(() => setFontsReady(true));
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => {
      setReduced(query.matches);
      setPaused(query.matches);
      model.current.reduced = query.matches;
      model.current.paused = query.matches;
      wake();
    };
    query.addEventListener("change", change);
    return () => query.removeEventListener("change", change);
  }, [wake]);
  useEffect(() => {
    model.current.paused = paused;
    wake();
  }, [paused, wake]);
  useEffect(() => {
    const move = (e: PointerEvent) => {
      model.current.pointerX = e.clientX / innerWidth - 0.5;
      model.current.pointerY = e.clientY / innerHeight - 0.5;
      if (
        model.current.visible &&
        !model.current.paused &&
        !model.current.reduced
      )
        wake();
    };
    const visible = () => {
      model.current.visible = !document.hidden;
      wake();
    };
    const observer = new IntersectionObserver(([entry]) => {
      model.current.visible = entry.isIntersecting && !document.hidden;
      wake();
    });
    if (journey.current) observer.observe(journey.current);
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("visibilitychange", visible);
    return () => {
      observer.disconnect();
      window.removeEventListener("pointermove", move);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [wake]);
  useGSAP(
    () => {
      const sync = () => {
        const p = model.current.progress,
          c = chapter(p),
          el = stage.current;
        if (!el) return;
        if (failed) {
          c.hero = 1;
          c.about = 1;
          c.prizes = 1;
          c.cards = 1;
          c.description = 1;
        }
        for (const node of [description.current, brochure.current]) {
          if (node) {
            node.inert = c.description < 0.3;
            node.setAttribute("aria-hidden", String(c.description < 0.3));
          }
        }
        if (pagination.current) pagination.current.inert = c.cards < 0.3;
        el.style.setProperty("--hero", String(c.hero));
        el.style.setProperty("--about", String(c.about));
        const after = afterChapter(model.current.after);
        el.style.setProperty("--prizes", String(c.prizes * (1 - after.leave)));
        el.style.setProperty("--submit", after.submit.toFixed(3));
        el.style.setProperty("--faq", after.faq.toFixed(3));
        el.style.setProperty("--contact", after.contact.toFixed(3));
        [after.submit, after.faq, after.contact].forEach((amount, i) => {
          const node = overlays.current[i];
          if (!node || failed) return;
          node.inert = amount < 0.3;
          node.setAttribute("aria-hidden", String(amount < 0.3));
        });
        setQuestion(Math.round(faqPhase(model.current.after)));
        el.style.setProperty("--description", String(c.description));
        el.style.setProperty("--folio-open", String(smooth(0.8, 0.865, p)));
        el.style.setProperty("--cards", String(c.cards));
        el.style.setProperty(
          "--progress",
          String(p * 0.45 + model.current.after * 0.55),
        );
        el.style.setProperty("--intro-y", `${-40 * (1 - c.hero)}px`);
        el.dataset.progress = p.toFixed(3);
        el.dataset.orbit = cardPhase(p).toFixed(3);
        el.dataset.dissolve = c.dissolve.toFixed(3);
        const current =
          after.travel > 2.5
            ? "contact"
            : after.travel > 1.5
              ? "faq"
              : after.travel > 0.5
                ? "submit"
                : p < 0.17
                  ? "home"
                  : p < 0.94
                    ? "about"
                    : "prizes";
        el.dataset.chapter = current;
        setSection(current);
        setActiveFact(Math.round(cardPhase(p)));
        if (hero.current) {
          hero.current.inert = c.hero < 0.1;
          hero.current.setAttribute("aria-hidden", String(c.hero < 0.1));
        }
        if (about.current) {
          about.current.inert = c.about < 0.3;
          about.current.setAttribute("aria-hidden", String(c.about < 0.3));
        }
        if (prizes.current) {
          const shown = c.prizes * (1 - after.leave);
          prizes.current.inert = shown < 0.3;
          prizes.current.setAttribute("aria-hidden", String(shown < 0.3));
        }
        wake();
      };
      gsap.to(model.current, {
        progress: 1,
        ease: "none",
        onUpdate: sync,
        scrollTrigger: {
          trigger: journey.current,
          start: "top top",
          endTrigger: split.current,
          end: "top top",
          scrub: reduced ? true : 0.3,
          invalidateOnRefresh: true,
          onUpdate: () => {
            model.current.selected = null;
          },
        },
      });
      gsap.to(model.current, {
        after: 1,
        ease: "none",
        onUpdate: sync,
        scrollTrigger: {
          trigger: split.current,
          start: "top top",
          endTrigger: journey.current,
          end: "bottom bottom",
          scrub: reduced ? true : 0.3,
          invalidateOnRefresh: true,
        },
      });
      sync();
    },
    { scope: journey, dependencies: [reduced, failed], revertOnUpdate: true },
  );
  useEffect(() => {
    model.current.work.reduced = reduced;
  }, [reduced]);
  useEffect(() => {
    const stop = {
      submit: afterStops.submit,
      faq: afterStops.faq,
      contact: afterStops.contact,
    }[location.hash.slice(1)];
    if (stop !== undefined) {
      const id = setTimeout(
        () => navigateAfter(stop, location.hash.slice(1)),
        180,
      );
      return () => clearTimeout(id);
    }
  }, [navigateAfter]);
  useEffect(() => {
    if (location.hash === "#about" || location.hash === "#prizes") {
      const key = location.hash.slice(1),
        id = setTimeout(
          () => navigate(key === "about" ? stops.about : stops.prizes, key),
          180,
        );
      return () => clearTimeout(id);
    }
  }, [navigate]);
  const current = (name: string) => (section === name ? "location" : undefined);
  const open = (type: "brochure" | "registration") => {
    setDialogType(type);
    setDialogOpen(true);
    dialog.current?.showModal();
  };
  return (
    <>
      <a
        className="skip-link"
        href="#about"
        onClick={(e) => {
          e.preventDefault();
          navigate(stops.about, "about");
        }}
      >
        Skip to hackathon details
      </a>
      <header className="site-header">
        <a
          className="wordmark"
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            navigate(0, "home");
          }}
        >
          <Star />
          <span>SSN HACKS</span>
          <span className="edition">1.0</span>
        </a>
        <nav aria-label="Main navigation">
          <a
            href="#about"
            aria-current={current("about")}
            onClick={(e) => {
              e.preventDefault();
              navigate(stops.about, "about");
            }}
          >
            About
          </a>
          <a
            href="#prizes"
            aria-current={current("prizes")}
            onClick={(e) => {
              e.preventDefault();
              navigate(stops.prizes, "prizes");
            }}
          >
            Prizes
          </a>
          <a
            className="nav-extra"
            href="#submit"
            aria-current={current("submit")}
            onClick={(e) => {
              e.preventDefault();
              navigateAfter(afterStops.submit, "submit");
            }}
          >
            Submit
          </a>
          <a
            className="nav-extra"
            href="#faq"
            aria-current={current("faq")}
            onClick={(e) => {
              e.preventDefault();
              navigateAfter(afterStops.faq, "faq");
            }}
          >
            FAQ
          </a>
          <a
            className="nav-extra"
            href="#contact"
            aria-current={current("contact")}
            onClick={(e) => {
              e.preventDefault();
              navigateAfter(afterStops.contact, "contact");
            }}
          >
            Contact
          </a>
          <button className="pill small" onClick={() => open("registration")}>
            Register
          </button>
        </nav>
      </header>
      <main
        id="home"
        className={`journey ${failed ? "no-webgl" : ""} ${reduced ? "reduced" : ""}`}
        ref={journey}
      >
        <div id="about" className="scroll-anchor about-anchor" />
        <div id="prizes" className="scroll-anchor prize-anchor" />
        <div className="journey-split" ref={split} aria-hidden="true" />
        <div id="submit" className="scroll-anchor submit-anchor" />
        <div id="faq" className="scroll-anchor faq-anchor" />
        <div id="contact" className="scroll-anchor contact-anchor" />
        <div
          className="stage"
          ref={stage}
          data-ready={ready}
          data-progress="0"
          data-chapter="home"
        >
          <div className="webgl">
            {fontsReady && !failed && (
              <SceneBoundary onError={onError}>
                <Suspense fallback={null}>
                  <Experience model={model} onReady={onReady} onFact={fact} />
                </Suspense>
              </SceneBoundary>
            )}
          </div>
          <div className="scene-grain" aria-hidden="true" />
          <section
            className="hero-copy"
            ref={hero}
            aria-labelledby="hero-title"
          >
            <p className="eyebrow">THE IMPOSSIBLE FACTORY</p>
            <h1 id="hero-title">
              Build the
              <br />
              impossible<span>.</span>
            </h1>
            <p className="hero-date">
              9–10 January 2027 <span>SSN College of Engineering</span>
            </p>
            <a
              className="pill explore"
              href="#about"
              onClick={(e) => {
                e.preventDefault();
                navigate(stops.about, "about");
              }}
            >
              Enter the experience
            </a>
          </section>
          <section
            className="about-ui"
            ref={about}
            aria-labelledby="about-title"
            aria-hidden="true"
            inert
          >
            <h2 className="section-label" id="about-title">
              About the impossible.
            </h2>
            <div
              className="fact-pagination"
              ref={pagination}
              role="group"
              aria-label="Explore hackathon facts"
              onKeyDown={(e) => {
                if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                  e.preventDefault();
                  const i = (activeFact + (e.key === "ArrowRight" ? 1 : 3)) % 4;
                  fact(i);
                  (e.currentTarget.children[i] as HTMLButtonElement).focus();
                }
              }}
            >
              {facts.map((item, i) => (
                <button
                  key={item.id}
                  aria-label={item.label}
                  aria-pressed={activeFact === i}
                  onClick={() => fact(i)}
                >
                  <span />
                </button>
              ))}
            </div>
            <div
              className="section-description"
              ref={description}
              aria-hidden={section !== "about"}
            >
              <p className="eyebrow">SSN HACKS 1.0</p>
              <h3>
                A national
                <br />
                student hackathon.
              </h3>
              <p className="description-lead">Pitch online. Build at SSN.</p>
              <p className="description-detail">
                Submit your idea as a PPT. Thirty teams advance to SSN, take on
                fresh problem statements, and turn their ideas into working
                solutions in 24 hours.
              </p>
            </div>
            <svg className="brochure-mounts" aria-hidden="true">
              <path className="book-inlet" />
              <path className="book-outlet" />
            </svg>
            <div className="brochure-actions" ref={brochure}>
              <div className="folio-shell">
                <span className="folio-object" aria-hidden="true">
                  <span className="folio-back" />
                  <span className="folio-pages" />
                  <span className="folio-interior">
                    <b>
                      MAKE IT
                      <br />
                      IMPOSSIBLE.
                    </b>
                    <small>24 HOURS. ONE EXTRAORDINARY BUILD.</small>
                  </span>
                  <span className="folio-cover">
                    <span>SSN HACKS 1.0</span>
                    <strong>
                      THE
                      <br />
                      BROCHURE
                    </strong>
                    <i>9–10 JAN 2027</i>
                  </span>
                  <span className="folio-binding" />
                  <span className="folio-clasp folio-clasp-top" />
                  <span className="folio-clasp folio-clasp-bottom" />
                </span>
                <button
                  className="folio-button"
                  aria-label="View brochure"
                  onClick={() => open("brochure")}
                >
                  <span className="folio-open-label">
                    View brochure <span aria-hidden="true">↗</span>
                  </span>
                </button>
              </div>
              <a
                className="pill outline download"
                href={event.brochureUrl!}
                download
              >
                Download PDF
              </a>
            </div>
            <div id="facts" className="semantic-facts">
              <h3>Pitch online. Build at SSN.</h3>
              <ul>
                {facts.map((item) => (
                  <li key={item.id}>
                    <strong>{item.label}</strong>
                    <p>{item.description}</p>
                  </li>
                ))}
              </ul>
            </div>
          </section>
          <section
            className="prize-ui"
            ref={prizes}
            aria-labelledby="prize-title"
            aria-hidden="true"
            inert
          >
            <p className="eyebrow">FOR THE EXTRAORDINARY</p>
            <h2 id="prize-title">
              Make something
              <br />
              worth showing.
            </h2>
            <p className="prize-caption">₹70,000 total prize pool.</p>
            <div id="prize-fallback" className="semantic-prize">
              ₹70,000
            </div>
          </section>
          <div className="afterword">
            <Submission
              ref={(el) => {
                overlays.current[0] = el;
              }}
              touch={touch}
              reduced={reduced}
            />
            <Faq
              ref={(el) => {
                overlays.current[1] = el;
              }}
              active={question}
              onSelect={(i) =>
                navigateAfter(
                  faqStop(Math.max(0, Math.min(faqs.length - 1, i))),
                  "faq",
                )
              }
            />
            <Contact
              ref={(el) => {
                overlays.current[2] = el;
              }}
              touch={touch}
              onBrochure={() => open("brochure")}
            />
          </div>
          <aside className="chapter-nav" aria-label="Journey sections">
            <a
              href="#home"
              aria-current={section === "home" ? "location" : undefined}
              onClick={(e) => {
                e.preventDefault();
                navigate(0, "home");
              }}
            >
              The idea
            </a>
            <a
              href="#about"
              aria-current={section === "about" ? "location" : undefined}
              onClick={(e) => {
                e.preventDefault();
                navigate(stops.about, "about");
              }}
            >
              The build
            </a>
            <a
              href="#prizes"
              aria-current={section === "prizes" ? "location" : undefined}
              onClick={(e) => {
                e.preventDefault();
                navigate(stops.prizes, "prizes");
              }}
            >
              The reward
            </a>
            <a
              href="#submit"
              aria-current={current("submit")}
              onClick={(e) => {
                e.preventDefault();
                navigateAfter(afterStops.submit, "submit");
              }}
            >
              The uplink
            </a>
            <a
              href="#faq"
              aria-current={current("faq")}
              onClick={(e) => {
                e.preventDefault();
                navigateAfter(afterStops.faq, "faq");
              }}
            >
              The answers
            </a>
            <a
              href="#contact"
              aria-current={current("contact")}
              onClick={(e) => {
                e.preventDefault();
                navigateAfter(afterStops.contact, "contact");
              }}
            >
              The signal
            </a>
          </aside>
          <div className="scene-controls" aria-label="3D model controls">
            <button
              aria-label="Zoom in"
              onClick={() =>
                window.dispatchEvent(
                  new CustomEvent("scene-view", { detail: { type: "in" } }),
                )
              }
            >
              ＋
            </button>
            <button
              aria-label="Zoom out"
              onClick={() =>
                window.dispatchEvent(
                  new CustomEvent("scene-view", { detail: { type: "out" } }),
                )
              }
            >
              −
            </button>
            <button
              aria-label="Reset model view"
              onClick={() =>
                window.dispatchEvent(
                  new CustomEvent("scene-view", { detail: { type: "reset" } }),
                )
              }
            >
              ↺
            </button>
            <button
              aria-label="Inspect models with touch"
              aria-pressed={model.current.view.inspect}
              onClick={(e) => {
                const value = !model.current.view.inspect;
                e.currentTarget.setAttribute("aria-pressed", String(value));
                window.dispatchEvent(
                  new CustomEvent("scene-view", {
                    detail: { type: "inspect", value },
                  }),
                );
              }}
            >
              Inspect
            </button>
          </div>
          <div className="stage-footer">
            <span className="scroll-note">
              {
                {
                  home: "SCROLL TO UNFOLD",
                  about: "SCROLL AROUND THE HELIX",
                  prizes: "FOLLOW THE CONDUIT",
                  submit: "FOLLOW THE CONDUIT",
                  faq: "SCROLL TO TURN THE ORACLE",
                  contact: "SSN HACKS 1.0 · ORGANISED BY THE SSN CODING CLUB",
                }[section]
              }
            </span>
            <button
              className="motion-toggle"
              aria-pressed={paused}
              onClick={() => setPaused(!paused)}
            >
              {paused ? "Resume motion" : "Pause motion"}
              <span aria-hidden="true">{paused ? "▷" : "Ⅱ"}</span>
            </button>
          </div>
          <div className="progress-rail" aria-hidden="true">
            <i>
              <b />
            </i>
          </div>
        </div>
      </main>
      <dialog
        ref={dialog}
        className="information-dialog"
        aria-labelledby="dialog-title"
        onClose={() => setDialogOpen(false)}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            const r = e.currentTarget.getBoundingClientRect();
            if (
              e.clientX < r.left ||
              e.clientX > r.right ||
              e.clientY < r.top ||
              e.clientY > r.bottom
            )
              dialog.current?.close();
          }
        }}
      >
        <button
          className="close-dialog"
          aria-label="Close details"
          onClick={() => dialog.current?.close()}
        >
          ×
        </button>
        <p className="eyebrow">SSN HACKS 1.0</p>
        <h2 id="dialog-title">
          {dialogType === "brochure"
            ? "The bigger picture."
            : "Bring your next big idea."}
        </h2>
        {dialogOpen && dialogType === "brochure" ? (
          <>
            <iframe
              title="SSN Hacks sponsorship brochure"
              src={event.brochureUrl!}
            />
            <a
              className="pill"
              href={event.brochureUrl!}
              target="_blank"
              rel="noreferrer"
            >
              Open PDF in a new tab
            </a>
          </>
        ) : (
          <>
            <p>
              {event.date}
              <br />
              {event.venue}
            </p>
            <p>
              Registration details will be announced. This preview does not
              collect registrations or payments.
            </p>
          </>
        )}
      </dialog>
    </>
  );
}
