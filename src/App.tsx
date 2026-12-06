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
    [dialogOpen, setDialogOpen] = useState(false);
  const model = useRef<MotionModel>({
    progress: 0,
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
                : hash === "brochure"
                  ? "brochure-station"
                  : "facts",
          )
          ?.scrollIntoView({ behavior: "instant" });
        return;
      }
      ScrollTrigger.refresh();
      const top = journey.current.getBoundingClientRect().top + scrollY,
        range = journey.current.offsetHeight - innerHeight;
      const destination = top + Math.max(1, range) * progress;
      // Navbar routes enter at the relevant threshold instead of flying through every chapter.
      const entry =
        hash === "prizes"
          ? 0.913
          : hash === "brochure"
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
        const rose = smooth(0.846, 0.869, p) * (1 - smooth(0.918, 0.959, p));
        el.style.setProperty("--rose", String(rose));
        el.style.setProperty("--arrival", String(smooth(0.846, 0.881, p)));
        el.style.setProperty(
          "--cover-visible",
          String(failed ? 1 : smooth(0.855, 0.868, p)),
        );
        el.style.setProperty(
          "--prize-crossing",
          String(
            failed || reduced
              ? 0
              : smooth(0.911, 0.925, p) * (1 - smooth(0.927, 0.942, p)),
          ),
        );
        el.style.setProperty(
          "--gold-wash",
          String(
            failed ? 0 : smooth(0.914, 0.951, p) * (1 - smooth(0.965, 1, p)),
          ),
        );
        el.style.setProperty(
          "--rose-gate",
          String(
            failed || reduced
              ? 0
              : smooth(0.838, 0.855, p) * (1 - smooth(0.855, 0.877, p)),
          ),
        );
        el.dataset.petals = String(rose > 0 && !failed);
        el.style.setProperty(
          "--book-visible",
          String(failed ? 1 : smooth(0.846, 0.856, p)),
        );
        if (description.current)
          description.current.inert = c.description < 0.3;
        if (brochure.current)
          brochure.current.inert = !failed && (p < 0.884 || p > 0.916);
        if (pagination.current) pagination.current.inert = c.cards < 0.3;
        el.style.setProperty("--hero", String(c.hero));
        el.style.setProperty("--about", String(c.about));
        el.style.setProperty("--prizes", String(c.prizes));
        el.style.setProperty("--description", String(c.description));
        el.style.setProperty(
          "--folio-open",
          String(
            failed ? 1 : smooth(0.871, 0.89, p) * (1 - smooth(0.916, 0.935, p)),
          ),
        );
        el.style.setProperty("--cards", String(c.cards));
        el.style.setProperty("--progress", String(p));
        el.style.setProperty("--intro-y", `${-40 * (1 - c.hero)}px`);
        el.dataset.progress = p.toFixed(3);
        el.dataset.orbit = cardPhase(p).toFixed(3);
        el.dataset.dissolve = c.dissolve.toFixed(3);
        const current =
          p < 0.17
            ? "home"
            : p < 0.86
              ? "about"
              : p < 0.935
                ? "brochure"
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
          prizes.current.inert = c.prizes < 0.3;
          prizes.current.setAttribute("aria-hidden", String(c.prizes < 0.3));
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
          end: "bottom bottom",
          scrub: reduced ? true : 0.3,
          invalidateOnRefresh: true,
          onUpdate: () => {
            model.current.selected = null;
          },
        },
      });
      sync();
    },
    { scope: journey, dependencies: [reduced, failed], revertOnUpdate: true },
  );
  useEffect(() => {
    if (
      location.hash === "#brochure" ||
      location.hash === "#about" ||
      location.hash === "#prizes"
    ) {
      const key = location.hash.slice(1),
        id = setTimeout(
          () =>
            navigate(
              key === "brochure"
                ? stops.brochure
                : key === "about"
                  ? stops.about
                  : stops.prizes,
              key,
            ),
          180,
        );
      return () => clearTimeout(id);
    }
  }, [navigate]);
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
            aria-current={section === "about" ? "location" : undefined}
            onClick={(e) => {
              e.preventDefault();
              navigate(stops.about, "about");
            }}
          >
            About
          </a>
          <a
            href="#brochure"
            aria-current={section === "brochure" ? "location" : undefined}
            onClick={(e) => {
              e.preventDefault();
              navigate(stops.brochure, "brochure");
            }}
          >
            Brochure
          </a>
          <a
            href="#prizes"
            aria-current={section === "prizes" ? "location" : undefined}
            onClick={(e) => {
              e.preventDefault();
              navigate(stops.prizes, "prizes");
            }}
          >
            Prizes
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
          <div
            id="brochure-station"
            role="region"
            aria-label="Brochure"
            ref={brochure}
            inert
          >
            <div
              className="petals"
              aria-hidden="true"
              data-paused={paused || reduced}
            >
              {Array.from({ length: 32 }, (_, i) => (
                <i
                  key={i}
                  style={{
                    left: ((i * 61.8) % 100) + "%",
                    top: ((i * 39.3 + i * i * 1.17) % 100) + "%",
                    width: 8 + ((i * 7) % 19),
                    animationDelay: -i * 1.39 + "s",
                    animationDuration: 6 + (i % 6) + "s",
                  }}
                />
              ))}
            </div>
            <svg className="brochure-mounts" aria-hidden="true">
              <path />
              <path />
              <circle r="5" />
              <circle r="5" />
              <defs>
                <linearGradient
                  id="satin"
                  x1="0"
                  y1="0"
                  x2="0.2"
                  y2="1"
                  gradientUnits="objectBoundingBox"
                >
                  <stop stopColor="#a72558" />
                  <stop offset=".24" stopColor="#fa93b6" />
                  <stop offset=".39" stopColor="#ffe1d9" />
                  <stop offset=".57" stopColor="#bc366c" />
                  <stop offset=".82" stopColor="#76103d" />
                  <stop offset="1" stopColor="#ef8bb3" />
                </linearGradient>
              </defs>
            </svg>
            <div className="brochure-actions">
              <div className="leaf right-leaf">
                <span className="edition-line">SSN HACKS 1.0</span>
                <h2>
                  Sponsorship
                  <br />
                  brochure
                </h2>
                <button onClick={() => open("brochure")}>
                  View brochure <span aria-hidden="true">↗</span>
                </button>
                <a href={event.brochureUrl!} download>
                  Download PDF
                </a>
              </div>
              <div className="turn-leaf" aria-hidden="true">
                {["front", "verso"].map((face) => (
                  <div className={"leaf foil " + face} key={face}>
                    <span className="edition-line">SSN HACKS 1.0</span>
                    <svg viewBox="-90 -90 180 180">
                      <circle r="79" />
                      <circle r="75" strokeDasharray="1 3" />
                      {Array.from({ length: 18 }, (_, i) => (
                        <ellipse
                          key={i}
                          rx="29"
                          ry="70"
                          transform={`rotate(${i * 10})`}
                        />
                      ))}
                      <path
                        fill="currentColor"
                        d="M0 -27 Q2 -2 22 0 Q2 2 0 27 Q-2 2 -22 0 Q-2 -2 0 -27"
                      />
                    </svg>
                    <span>
                      {face === "front" ? "Brochure" : "9–10 January 2027"}
                    </span>
                  </div>
                ))}
              </div>
              <div className="silk" aria-hidden="true">
                <i>✦</i>
                <i>✦</i>
              </div>
            </div>
          </div>
          <div className="rose-gate" aria-hidden="true" />
          <div className="prize-crossing" aria-hidden="true" />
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
              {section === "home"
                ? "SCROLL TO UNFOLD"
                : section === "about"
                  ? "SCROLL AROUND THE HELIX"
                  : "KEEP BUILDING THE IMPOSSIBLE"}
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
