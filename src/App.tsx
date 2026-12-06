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
import { event, facts, milestones, tracks as trackList } from "./content/event";
import {
  activeMilestoneIndex,
  countdownTo,
  journeyProgress,
  journeyScrollPosition,
  cardPhase,
  chapter,
  stops,
  smooth,
  trackProgress,
  trackStop,
  timelineProgress,
  timelineStop,
  registrationStop,
} from "./motion/choreography";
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
import RegistrationSection from "./features/registration/RegistrationSection";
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

const istFormatter = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23",
});

function TimeEngineClock() {
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const update = () => setNowMs(Date.now());
    const interval = window.setInterval(update, 1000);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  const countdown = countdownTo(event.eventStartAt, nowMs);
  const localTime = istFormatter.format(nowMs);
  return (
    <section
      className="timeline-clock"
      aria-label="Hackathon countdown and local time"
    >
      <p className="eyebrow">COUNTDOWN TO 09 JAN 2027 · 00:00 IST</p>
      {countdown.state === "pending" ? (
        <p className="countdown-pending">Start time pending</p>
      ) : countdown.state === "started" ? (
        <p className="countdown-pending">The event has started</p>
      ) : (
        <div className="countdown-values" aria-live="off">
          {[
            [countdown.days, "DAYS"],
            [countdown.hours, "HOURS"],
            [countdown.minutes, "MINUTES"],
            [countdown.seconds, "SECONDS"],
          ].map(([value, label], index) => (
            <div className="countdown-unit" key={label}>
              {index > 0 && (
                <i className="countdown-sep" aria-hidden="true">
                  :
                </i>
              )}
              <span>
                <b>{String(value).padStart(2, "0")}</b>
                <small>{label}</small>
              </span>
            </div>
          ))}
        </div>
      )}
      <p className="live-clock">
        LOCAL TIME <time>{localTime}</time> · ASIA/KOLKATA
      </p>
    </section>
  );
}

export default function App() {
  const navigationTween = useRef<gsap.core.Tween | null>(null);
  const sectionRef = useRef("home");
  const activeFactRef = useRef(0);
  const activeTrackRef = useRef(0);
  const activeMilestoneRef = useRef(2);
  const journey = useRef<HTMLElement>(null),
    stage = useRef<HTMLDivElement>(null),
    split = useRef<HTMLDivElement>(null),
    overlays = useRef<(HTMLElement | null)[]>([]),
    hero = useRef<HTMLElement>(null),
    about = useRef<HTMLElement>(null),
    prizes = useRef<HTMLElement>(null),
    tracks = useRef<HTMLElement>(null),
    timeline = useRef<HTMLElement>(null),
    registration = useRef<HTMLElement>(null),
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
    [activeTrack, setActiveTrack] = useState(0),
    [activeMilestone, setActiveMilestone] = useState(2),
    [dialogType, setDialogType] = useState<"brochure" | "registration">(
      "brochure",
    ),
    [dialogOpen, setDialogOpen] = useState(false),
    [question, setQuestion] = useState(0),
    [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const model = useRef<MotionModel>({
    progress: 0,
    after: 0,
    work: createWorkshopModel(reduced),
    scrollProgress: 0,
    selected: null,
    trackSelected: null,
    pointerX: 0,
    pointerY: 0,
    paused: reduced,
    reduced,
    visible: true,
    view: defaultView(),
    regCompletion: 0,
    regTeamSize: 3,
    regWorkflow: "editing",
    regRecord: null,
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
        const fallback = document.getElementById(
          hash === "home"
            ? "home"
            : hash === "prizes"
              ? "prize-fallback"
              : hash === "tracks"
                ? "tracks"
                : hash === "timeline"
                  ? "timeline-fallback"
                  : hash === "registration"
                    ? "registration-fallback"
                    : hash === "brochure"
                      ? "brochure-station"
                      : "facts",
        );
        if (fallback && (hash === "timeline" || hash === "registration")) {
          fallback.inert = false;
          fallback.setAttribute("aria-hidden", "false");
        }
        fallback?.scrollIntoView({ behavior: "instant" });

        return;
      }
      ScrollTrigger.refresh();
      const { top, first: range } = ranges();
      const destination =
        top + Math.max(1, range) * journeyScrollPosition(progress);
      // Navbar routes enter at the relevant threshold instead of flying through every chapter.
      const entry =
        hash === "prizes"
          ? 0.913
          : hash === "brochure"
            ? 0.86
            : hash === "tracks"
              ? 1.01
              : hash === "timeline"
                ? 1.57
                : hash === "registration"
                  ? 2.08
                  : hash === "about" && progress === stops.about
                    ? 0.08
                    : progress;

      if (!reduced && entry !== progress) {
        window.scrollTo({
          top: top + Math.max(1, range) * journeyScrollPosition(entry),
          behavior: "instant",
        });
        const scroll = {
          y: top + Math.max(1, range) * journeyScrollPosition(entry),
        };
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
    const cancel = () => {
      navigationTween.current?.kill();
      model.current.trackSelected = null;
    };
    // A jump's target is in pixels for the old layout, so a resize or rotation
    // mid-jump would land in the wrong place: stop the jump where it is.
    const stop = () => navigationTween.current?.kill();
    window.addEventListener("wheel", cancel, { passive: true });
    window.addEventListener("touchstart", cancel, { passive: true });
    window.addEventListener("resize", stop);
    return () => {
      cancel();
      window.removeEventListener("wheel", cancel);
      window.removeEventListener("touchstart", cancel);
      window.removeEventListener("resize", stop);
    };
  }, []);
  const navigateAfter = useCallback(
    (after: number, hash: string, instant = false) => {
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
        behavior: reduced || instant ? "instant" : "smooth",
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
  const selectTrack = useCallback(
    (i: number) => {
      model.current.trackSelected = i;
      navigate(trackStop(i), "tracks");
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
          c.tracks = 1;
          c.timeline = 1;
          c.registration = 1;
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
        const after = afterChapter(model.current.after);
        el.style.setProperty("--prizes", String(c.prizes));
        el.style.setProperty("--tracks", String(c.tracks));
        el.style.setProperty("--timeline", String(c.timeline));
        // Registration's copy leaves as the camera starts down the second conduit.
        el.style.setProperty(
          "--registration",
          String(c.registration * (1 - after.leave)),
        );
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
        el.style.setProperty(
          "--folio-open",
          String(
            failed ? 1 : smooth(0.871, 0.89, p) * (1 - smooth(0.916, 0.935, p)),
          ),
        );
        el.style.setProperty("--cards", String(c.cards));
        // 912svh of journey above the split, 600svh of continuation below it.
        el.style.setProperty(
          "--progress",
          String(journeyScrollPosition(p) * 0.6 + model.current.after * 0.4),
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
                  : p < 0.86
                    ? "about"
                    : p < 0.935
                      ? "brochure"
                      : p < 1.02
                        ? "prizes"
                        : p < 1.58
                          ? "tracks"
                          : p < 2.14
                            ? "timeline"
                            : "registration";

        el.dataset.chapter = current;
        if (sectionRef.current !== current) {
          sectionRef.current = current;
          setSection(current);
        }
        const factIndex = Math.round(cardPhase(p));
        if (activeFactRef.current !== factIndex) {
          activeFactRef.current = factIndex;
          setActiveFact(factIndex);
        }
        const trackLocal = trackProgress(p);
        const trackIndex = Math.max(
          0,
          Math.min(4, Math.round(((trackLocal - 0.18) / 0.64) * 4)),
        );
        if (activeTrackRef.current !== trackIndex) {
          activeTrackRef.current = trackIndex;
          setActiveTrack(trackIndex);
        }
        const timelineLocal = timelineProgress(p),
          milestoneIndex = activeMilestoneIndex(timelineLocal);
        if (activeMilestoneRef.current !== milestoneIndex) {
          activeMilestoneRef.current = milestoneIndex;
          setActiveMilestone(milestoneIndex);
        }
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
        if (tracks.current) {
          const visible = c.tracks > 0.15;
          tracks.current.inert = !visible;
          tracks.current.setAttribute("aria-hidden", String(!visible));
        }
        if (timeline.current) {
          const visible = c.timeline > 0.15;
          timeline.current.inert = !visible;
          timeline.current.setAttribute("aria-hidden", String(!visible));
        }
        if (registration.current) {
          // Registration hands over to Submission: once its copy has faded it must
          // stop catching clicks and wheel scrolls meant for the panels below it.
          const visible = c.registration * (1 - after.leave) > 0.15;
          registration.current.inert = !visible;
          registration.current.setAttribute("aria-hidden", String(!visible));
        }
        wake();
      };
      const journeyTween = gsap.fromTo(
        model.current,
        { scrollProgress: 0 },
        {
          scrollProgress: 1,
          ease: "none",
          onUpdate: () => {
            model.current.progress = journeyProgress(
              model.current.scrollProgress,
            );
            sync();
          },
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
        },
      );
      const afterTween = gsap.fromTo(
        model.current,
        { after: 0 },
        {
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
        },
      );
      // A reload can restore a deep scroll position without firing a scroll event,
      // which would leave the scene and copy at the hero. The browser restores it
      // after load, so apply the current position at each point it can land.
      const settle = () => {
        ScrollTrigger.refresh();
        for (const tween of [journeyTween, afterTween]) {
          const trigger = tween.scrollTrigger;
          if (!trigger) continue;
          // Measured from the trigger's own range: its cached progress can be stale.
          tween.progress(
            Math.min(
              1,
              Math.max(
                0,
                (scrollY - trigger.start) /
                  Math.max(1, trigger.end - trigger.start),
              ),
            ),
          );
        }
        model.current.progress = journeyProgress(model.current.scrollProgress);
        sync();
      };
      const frame = requestAnimationFrame(settle),
        timers = [300, 1000].map((ms) => setTimeout(settle, ms));
      window.addEventListener("load", settle, { once: true });
      sync();
      return () => {
        cancelAnimationFrame(frame);
        timers.forEach(clearTimeout);
        window.removeEventListener("load", settle);
      };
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
        // A deep link lands directly: a long smooth scroll on load can be cut short.
        () => navigateAfter(stop, location.hash.slice(1), true),
        180,
      );
      return () => clearTimeout(id);
    }
  }, [navigateAfter]);
  useEffect(() => {
    if (
      location.hash === "#brochure" ||
      location.hash === "#about" ||
      location.hash === "#prizes" ||
      location.hash === "#tracks" ||
      location.hash === "#timeline" ||
      location.hash === "#registration"
    ) {
      const key = location.hash.slice(1),
        id = setTimeout(
          () =>
            navigate(
              key === "brochure"
                ? stops.brochure
                : key === "about"
                  ? stops.about
                  : key === "tracks"
                    ? trackStop(0)
                    : key === "timeline"
                      ? timelineStop(2)
                      : key === "registration"
                        ? registrationStop
                        : stops.prizes,

              key,
            ),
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
  const currentTrack = trackList[activeTrack] ?? trackList[0];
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
      <header
        className="site-header"
        onKeyDown={(e) => {
          if (e.key === "Escape" && menuOpen) {
            setMenuOpen(false);
            menuButtonRef.current?.focus();
          }
        }}
      >
        <a
          className="wordmark"
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            setMenuOpen(false);
            navigate(0, "home");
          }}
        >
          <Star />
          <span>SSN HACKS</span>
          <span className="edition">1.0</span>
        </a>
        <nav aria-label="Main navigation">
          <div className="nav-links-desktop">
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
                setMenuOpen(false);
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
            <a
              href="#tracks"
              aria-current={section === "tracks" ? "location" : undefined}
              onClick={(e) => {
                e.preventDefault();
                navigate(trackStop(0), "tracks");
              }}
            >
              Tracks
            </a>
            <a
              href="#timeline"
              aria-current={section === "timeline" ? "location" : undefined}
              onClick={(e) => {
                e.preventDefault();
                navigate(timelineStop(2), "timeline");
              }}
            >
              Timeline
            </a>
            <a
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
              href="#contact"
              aria-current={current("contact")}
              onClick={(e) => {
                e.preventDefault();
                navigateAfter(afterStops.contact, "contact");
              }}
            >
              Contact
            </a>
          </div>
          <a
            className="pill small"
            href="#registration"
            aria-current={section === "registration" ? "location" : undefined}
            onClick={(e) => {
              e.preventDefault();
              setMenuOpen(false);
              navigate(registrationStop, "registration");
            }}
          >
            Register
          </a>
          <button
            ref={menuButtonRef}
            type="button"
            className="nav-menu-toggle"
            aria-label={
              menuOpen ? "Close navigation menu" : "Open navigation menu"
            }
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <span aria-hidden="true" className="nav-menu-icon" />
          </button>
        </nav>
        <div
          id="mobile-nav-drawer"
          className={`mobile-nav-drawer ${menuOpen ? "open" : ""}`}
          hidden={!menuOpen}
        >
          <a
            href="#about"
            aria-current={current("about")}
            onClick={(e) => {
              e.preventDefault();
              setMenuOpen(false);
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
              setMenuOpen(false);
              navigate(stops.brochure, "brochure");
            }}
          >
            Brochure
          </a>
          <a
            href="#prizes"
            aria-current={current("prizes")}
            onClick={(e) => {
              e.preventDefault();
              setMenuOpen(false);
              navigate(stops.prizes, "prizes");
            }}
          >
            Prizes
          </a>
          <a
            href="#tracks"
            aria-current={section === "tracks" ? "location" : undefined}
            onClick={(e) => {
              e.preventDefault();
              setMenuOpen(false);
              navigate(trackStop(0), "tracks");
            }}
          >
            Tracks
          </a>
          <a
            href="#timeline"
            aria-current={section === "timeline" ? "location" : undefined}
            onClick={(e) => {
              e.preventDefault();
              setMenuOpen(false);
              navigate(timelineStop(2), "timeline");
            }}
          >
            Timeline
          </a>
          <a
            href="#submit"
            aria-current={current("submit")}
            onClick={(e) => {
              e.preventDefault();
              setMenuOpen(false);
              navigateAfter(afterStops.submit, "submit");
            }}
          >
            Submit
          </a>
          <a
            href="#faq"
            aria-current={current("faq")}
            onClick={(e) => {
              e.preventDefault();
              setMenuOpen(false);
              navigateAfter(afterStops.faq, "faq");
            }}
          >
            FAQ
          </a>
          <a
            href="#contact"
            aria-current={current("contact")}
            onClick={(e) => {
              e.preventDefault();
              setMenuOpen(false);
              navigateAfter(afterStops.contact, "contact");
            }}
          >
            Contact
          </a>
          <a
            href="#registration"
            className="mobile-nav-register"
            aria-current={section === "registration" ? "location" : undefined}
            onClick={(e) => {
              e.preventDefault();
              setMenuOpen(false);
              navigate(registrationStop, "registration");
            }}
          >
            Register team →
          </a>
        </div>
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
                  <Experience
                    model={model}
                    onReady={onReady}
                    onFact={fact}
                    onTrack={selectTrack}
                  />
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
                  <stop stopColor="#cd578a" stopOpacity=".28" />
                  <stop offset=".24" stopColor="#fa93b6" />
                  <stop offset=".39" stopColor="#ffe1d9" />
                  <stop offset=".57" stopColor="#bc366c" />
                  <stop offset=".82" stopColor="#76103d" stopOpacity=".45" />
                  <stop offset="1" stopColor="#ef8bb3" stopOpacity=".35" />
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
          <section
            className="tracks-ui"
            ref={tracks}
            aria-labelledby="tracks-title"
            aria-hidden="true"
            inert
          >
            <div className="tracks-heading">
              <p className="eyebrow">THE NEXT FRONTIER</p>
              <h2 id="tracks-title">
                Find your
                <br />
                next frontier.
              </h2>
              <p className="tracks-subtitle">
                Five directions. One impossible build.
              </p>
            </div>
            <div className="tracks-detail" aria-live="polite">
              <p className="eyebrow">TRACK {currentTrack.number}</p>
              <h3>{currentTrack.name}</h3>
              <p>{currentTrack.description}</p>
              <div
                className="track-selectors"
                role="group"
                aria-label="Choose a track"
                onKeyDown={(e) => {
                  if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
                  e.preventDefault();
                  const next =
                    (activeTrack + (e.key === "ArrowRight" ? 1 : 4)) % 5;
                  model.current.trackSelected = next;
                  navigate(trackStop(next), "tracks");
                  (e.currentTarget.children[next] as HTMLButtonElement).focus();
                }}
              >
                {trackList.map((item, i) => (
                  <button
                    key={item.id}
                    aria-label={`Track ${item.number}: ${item.name}`}
                    aria-pressed={activeTrack === i}
                    onPointerEnter={() => {
                      model.current.trackSelected = i;
                      wake();
                    }}
                    onFocus={() => {
                      model.current.trackSelected = i;
                      wake();
                    }}
                    onClick={() => {
                      model.current.trackSelected = i;
                      navigate(trackStop(i), "tracks");
                    }}
                  >
                    {item.number}
                  </button>
                ))}
              </div>
            </div>
            <div className="tracks-semantic">
              <h3>Hackathon tracks</h3>
              <ul>
                {trackList.map((item) => (
                  <li key={item.id}>
                    Track {item.number} — {item.name}: {item.description}
                  </li>
                ))}
              </ul>
            </div>
          </section>
          <section
            id="timeline-fallback"
            className="timeline-ui"
            ref={timeline}
            aria-labelledby="timeline-title"
            aria-hidden="true"
            inert
          >
            <div className="timeline-column">
              <div className="timeline-heading">
                <p className="eyebrow">TIMELINE / LIVE CLOCK</p>
                <h2 id="timeline-title">Make every moment count.</h2>
                <p className="timeline-subtitle">
                  SSN Hacks 1.0 · 9–10 January 2027
                </p>
              </div>
              <TimeEngineClock />
              <div className="timeline-detail">
                <p className="eyebrow">EVENT MILESTONES</p>
                <div
                  className="milestone-list"
                  role="group"
                  aria-label="Explore event milestones"
                  onKeyDown={(e) => {
                    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
                    e.preventDefault();
                    const next =
                      (activeMilestone + (e.key === "ArrowRight" ? 1 : 5)) %
                      milestones.length;
                    navigate(timelineStop(next), "timeline");
                    (
                      e.currentTarget.children[next] as HTMLButtonElement
                    ).focus();
                  }}
                >
                  {milestones.map((milestone, index) => (
                    <button
                      key={milestone.id}
                      aria-pressed={activeMilestone === index}
                      onClick={() => navigate(timelineStop(index), "timeline")}
                    >
                      <span className="milestone-dot" aria-hidden="true" />
                      <span className="milestone-copy">
                        <b>{milestone.label}</b>
                        <small>{milestone.dateLabel}</small>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="timeline-semantic">
              <h3>Event timeline</h3>
              <ul>
                {milestones.map((milestone) => (
                  <li key={milestone.id}>
                    {milestone.label}: {milestone.dateLabel}
                  </li>
                ))}
              </ul>
            </div>
          </section>
          <RegistrationSection
            ref={registration}
            model={model}
            reduced={reduced}
            wake={wake}
            failed={failed}
          />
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
              href="#tracks"
              aria-current={section === "tracks" ? "location" : undefined}
              onClick={(e) => {
                e.preventDefault();
                navigate(trackStop(0), "tracks");
              }}
            >
              The tracks
            </a>
            <a
              href="#timeline"
              aria-current={section === "timeline" ? "location" : undefined}
              onClick={(e) => {
                e.preventDefault();
                navigate(timelineStop(2), "timeline");
              }}
            >
              The time engine
            </a>
            <a
              href="#registration"
              aria-current={section === "registration" ? "location" : undefined}
              onClick={(e) => {
                e.preventDefault();
                navigate(registrationStop, "registration");
              }}
            >
              Registration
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
                  tracks: "EXPLORE THE TRACK GALLERY",
                  timeline: "SCROLL THROUGH MILESTONES",
                  registration: "COMPLETE TEAM REGISTRATION",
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
