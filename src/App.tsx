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
import { chapter } from "./motion/choreography";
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
  <svg viewBox="0 0 44 44" fill="none" aria-hidden="true">
    <path d="M22 1v42M1 22h42M7 7l30 30M7 37 37 7" />
    <circle cx="22" cy="22" r="11" />
    <path d="m22 8 4 10 10 4-10 4-4 10-4-10-10-4 10-4Z" />
  </svg>
);
function App() {
  const journey = useRef<HTMLElement>(null),
    stage = useRef<HTMLDivElement>(null),
    hero = useRef<HTMLElement>(null),
    about = useRef<HTMLElement>(null),
    dialog = useRef<HTMLDialogElement>(null),
    trigger = useRef<ScrollTrigger | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [reduced, setReduced] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [paused, setPaused] = useState(reduced),
    [ready, setReady] = useState(false),
    [failed, setFailed] = useState(false),
    [fontsReady, setFontsReady] = useState(false),
    [selected, setSelected] = useState<number | null>(null),
    [dialogType, setDialogType] = useState<"brochure" | "registration">(
      "brochure",
    );
  const model = useRef<MotionModel>({
    progress: 0,
    selected: null,
    pointerX: 0,
    pointerY: 0,
    paused: reduced,
    reduced,
    visible: true,
  });
  const wake = useCallback(
    () => window.dispatchEvent(new Event("scene-invalidate")),
    [],
  );
  const selectFact = useCallback(
    (i: number) => {
      model.current.selected = i;
      setSelected(i);
      wake();
    },
    [wake],
  );
  const readyScene = useCallback(() => setReady(true), []),
    failedScene = useCallback(() => setFailed(true), []);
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
        const { hero: h, about: a } = chapter(model.current.progress);
        stage.current?.style.setProperty("--hero", String(h));
        stage.current?.style.setProperty("--about", String(a));
        stage.current?.style.setProperty("--hero-y", `${-30 * (1 - h)}px`);
        stage.current?.style.setProperty("--about-y", `${24 * (1 - a)}px`);
        if (hero.current) {
          hero.current.inert = h < 0.2;
          hero.current.setAttribute("aria-hidden", String(h < 0.2));
        }
        if (about.current) {
          about.current.inert = a < 0.5;
          about.current.setAttribute("aria-hidden", String(a < 0.5));
        }
        stage.current?.setAttribute("data-chapter", a > 0.5 ? "about" : "hero");
        stage.current?.setAttribute(
          "data-progress",
          model.current.progress.toFixed(3),
        );
        wake();
      };
      const tween = gsap.to(model.current, {
        progress: 1,
        ease: "none",
        onUpdate: sync,
        scrollTrigger: {
          trigger: journey.current,
          start: "top top",
          end: "bottom bottom",
          scrub: reduced ? true : 0.25,
          invalidateOnRefresh: true,
          onUpdate: () => {
            if (!document.activeElement?.closest(".fact-controls")) {
              model.current.selected = null;
              setSelected(null);
            }
          },
        },
      });
      trigger.current = tween.scrollTrigger ?? null;
      sync();
      return () => {
        trigger.current = null;
      };
    },
    { scope: journey, dependencies: [reduced], revertOnUpdate: true },
  );
  const explore = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    const node = journey.current;
    if (node) {
      ScrollTrigger.refresh();
      const top = node.getBoundingClientRect().top + window.scrollY;
      const target =
        top + Math.max(1, node.offsetHeight - window.innerHeight) * 0.48;
      window.scrollTo({
        top: target,
        behavior: reduced ? "instant" : "smooth",
      });
    }
    history.replaceState(null, "", "#about");
  };
  useEffect(() => {
    if (location.hash === "#about") {
      const id = setTimeout(() => {
        const st = trigger.current;
        if (st) window.scrollTo(0, st.start + (st.end - st.start) * 0.48);
      }, 150);
      return () => clearTimeout(id);
    }
  }, []);
  const openDialog = (type: "brochure" | "registration") => {
    setDialogType(type);
    setDialogOpen(true);
    dialog.current?.showModal();
  };
  const hasBrochure = Boolean(event.brochureUrl);
  return (
    <>
      <a className="skip-link" href="#about" onClick={explore}>
        Skip to hackathon details
      </a>
      <header className="site-header">
        <a className="wordmark" href="#home">
          <Star />
          <span>SSN HACKS</span>
          <span className="edition">1.0</span>
        </a>
        <nav aria-label="Main navigation">
          <a href="#about" onClick={explore}>
            About
          </a>
          <button
            className="pill small"
            onClick={() => openDialog("registration")}
          >
            Register
          </button>
        </nav>
      </header>
      <main
        ref={journey}
        className={`journey ${reduced ? "reduced" : ""} ${failed ? "no-webgl" : ""}`}
        id="home"
      >
        <div id="about" className="about-anchor" aria-hidden="true" />
        <div
          ref={stage}
          className="stage"
          data-ready={ready}
          data-chapter="hero"
          data-progress="0"
        >
          <div className="atmosphere" aria-hidden="true" />
          <div className="webgl" aria-hidden="true">
            {!ready && (
              <div className="geometry-fallback">
                <div className="fallback-ring" />
                <div className="fallback-ring second" />
                <div className="fallback-orb" />
              </div>
            )}
            {fontsReady && !failed && (
              <SceneBoundary onError={failedScene}>
                <Suspense fallback={null}>
                  <Experience
                    model={model}
                    onReady={readyScene}
                    onFact={selectFact}
                  />
                </Suspense>
              </SceneBoundary>
            )}
          </div>
          <div className="vignette" aria-hidden="true" />
          <section
            className="hero-copy"
            ref={hero}
            aria-labelledby="hero-title"
          >
            <p className="eyebrow">
              <i />
              THE IMPOSSIBLE FACTORY
            </p>
            <h1 id="hero-title">
              Build the
              <br />
              impossible<span className="period">.</span>
            </h1>
            <p className="hero-description">
              A national student hackathon.
              <br />
              For the ideas that won’t stand still.
            </p>
            <p className="event-date">
              9–10 January 2027 <span>SSN College of Engineering</span>
            </p>
            <a className="pill explore" href="#about" onClick={explore}>
              Explore the experience
            </a>
          </section>
          <div className="hero-callouts" aria-hidden="true">
            <div>
              <b>24</b>
              <span>HOURS TO BUILD</span>
            </div>
            <div>
              <b>30</b>
              <span>FINALIST TEAMS</span>
            </div>
            <div>
              <span>UP TO</span>
              <b>4</b>
              <span>MEMBERS</span>
            </div>
          </div>
          <section
            className="about-copy"
            ref={about}
            aria-labelledby="about-title"
            aria-hidden="true"
            inert
          >
            <p className="eyebrow">
              <i />
              THIS IS SSN HACKS 1.0
            </p>
            <h2 id="about-title">
              About the
              <br />
              impossible<span className="period">.</span>
            </h2>
            <p className="about-lead">Pitch online. Build at SSN.</p>
            <p className="about-description">
              <span className="long-about">
                Start with an idea. Submit your PPT for online screening. The
                top 30 teams meet at SSN for fresh challenges and a 24-hour
                sprint to turn possibility into a working solution.
              </span>
              <span className="short-about">
                PPT screening. 30 finalists. A fresh challenge, built in 24
                hours.
              </span>
            </p>
            <div
              className="fact-controls"
              aria-label="Explore the hackathon facts"
            >
              {facts.map((fact, i) => (
                <button
                  key={fact.id}
                  aria-pressed={selected === i}
                  onFocus={() => selectFact(i)}
                  onClick={() => selectFact(i)}
                >
                  <span className="fact-dot" />
                  {fact.label}
                </button>
              ))}
            </div>
            <div className="brochure-actions">
              <button className="pill" onClick={() => openDialog("brochure")}>
                View brochure
              </button>
              {hasBrochure ? (
                <a className="pill outline" href={event.brochureUrl!} download>
                  Download PDF
                </a>
              ) : (
                <button
                  className="pill outline"
                  onClick={() => openDialog("brochure")}
                >
                  Brochure details
                </button>
              )}
              <span>Sponsorship brochure · PDF</span>
            </div>
          </section>
          <div
            className="mobile-fact"
            style={{ opacity: "var(--about)" }}
            aria-hidden="true"
          >
            <span>{facts[selected ?? 0].description}</span>
          </div>
          <div className="stage-footer">
            <span className="venue">
              SSN COLLEGE OF ENGINEERING<span>9–10 JANUARY 2027 · CHENNAI</span>
            </span>
            <span className="scroll-note">
              SCROLL TO UNFOLD
              <i />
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
        </div>
      </main>
      <section className="closing" aria-label="Hackathon format">
        <div className="closing-heading">
          <Star />
          <p>
            From first thought
            <br />
            to final demo.
          </p>
        </div>
        <ol>
          <li>
            <span>Imagine</span>
            <p>Pitch your idea through the online PPT screening.</p>
          </li>
          <li>
            <span>Build</span>
            <p>30 teams. A fresh problem. 24 hours at SSN.</p>
          </li>
          <li>
            <span>Launch</span>
            <p>Show what you made. Make the impossible real.</p>
          </li>
        </ol>
        <a href="#home" className="back-link">
          Back to the beginning
        </a>
      </section>
      <footer className="site-footer">
        <span>SSN HACKS 1.0</span>
        <span>Made for curious minds.</span>
      </footer>
      <dialog
        ref={dialog}
        className="information-dialog"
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
        aria-labelledby="dialog-title"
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
        {dialogOpen && dialogType === "brochure" && hasBrochure ? (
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
              {dialogType === "brochure"
                ? "The sponsorship brochure is awaiting approval for inclusion in this preview."
                : "Registration details will be announced. This preview does not collect registrations or payments."}
            </p>
            <p className="dialog-note">
              24 hours · 30 finalist teams · Up to four members per team
            </p>
          </>
        )}
      </dialog>
    </>
  );
}
export default App;
