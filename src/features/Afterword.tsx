import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { CSSProperties, ReactNode } from "react";
import { clamp } from "../motion/choreography";
import {
  afterChapter,
  afterStops,
  createWorkshopModel,
  faqPhase,
  faqStop,
} from "../motion/workshop";
import type { WorkshopModel } from "../motion/workshop";
import { faqs } from "../content/sections";
import Submission from "./Submission";
import Faq from "./Faq";
import Contact from "./Contact";

const Workshop = lazy(() => import("../scene/Workshop"));

class WorkshopBoundary extends Component<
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

export type Touch = (patch: Partial<WorkshopModel>) => void;
export type AfterChapter = "submit" | "faq" | "contact";
const notes: Record<AfterChapter, string> = {
  submit: "SCROLL TO DESCEND",
  faq: "SCROLL TO TURN THE ORACLE",
  contact: "SSN HACKS 1.0 · ORGANISED BY THE SSN CODING CLUB",
};

/**
 * Submission → FAQ → Contact on one pinned stage, continuing the journey above:
 * native scroll descends the shaft, swings the camera and turns the FAQ orbit while
 * light overlays sit on top of the scene.
 */
export default function Afterword({
  paused,
  reduced,
  onBrochure,
  onPause,
  onChapter,
}: {
  paused: boolean;
  reduced: boolean;
  onBrochure: () => void;
  onPause: () => void;
  onChapter: (chapter: AfterChapter | null) => void;
}) {
  const region = useRef<HTMLDivElement>(null),
    stage = useRef<HTMLDivElement>(null),
    overlays = useRef<(HTMLElement | null)[]>([]);
  const model = useRef<WorkshopModel>(createWorkshopModel(reduced, paused));
  const [near, setNear] = useState(false),
    [visible, setVisible] = useState(false),
    [ready, setReady] = useState(false),
    [failed, setFailed] = useState(false),
    [chapter, setChapter] = useState<AfterChapter>("submit"),
    [question, setQuestion] = useState(0);
  const wake = useCallback(
    () => window.dispatchEvent(new Event("workshop-invalidate")),
    [],
  );
  const touch = useCallback<Touch>(
    (patch) => {
      Object.assign(model.current, patch);
      wake();
    },
    [wake],
  );
  const goTo = useCallback(
    (p: number) => {
      const el = region.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top + scrollY,
        range = Math.max(1, el.offsetHeight - innerHeight);
      window.scrollTo({
        top: failed ? top : top + range * p,
        behavior: reduced ? "instant" : "smooth",
      });
    },
    [failed, reduced],
  );
  useEffect(() => {
    model.current.paused = paused;
    model.current.reduced = reduced;
    wake();
  }, [paused, reduced, wake]);
  useEffect(() => {
    if (!region.current) return;
    // Load the 3D chunk a screen early; only render while the region is on screen.
    const preload = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setNear(true),
      { rootMargin: "120% 0px" },
    );
    const onScreen = new IntersectionObserver(([entry]) => {
      model.current.visible = entry.isIntersecting && !document.hidden;
      setVisible(model.current.visible);
    });
    preload.observe(region.current);
    onScreen.observe(region.current);
    const hidden = () => {
      model.current.visible = !document.hidden && model.current.visible;
      setVisible(model.current.visible);
    };
    document.addEventListener("visibilitychange", hidden);
    return () => {
      preload.disconnect();
      onScreen.disconnect();
      document.removeEventListener("visibilitychange", hidden);
    };
  }, []);
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const el = region.current,
        st = stage.current;
      if (!el || !st) return;
      const rect = el.getBoundingClientRect(),
        range = Math.max(1, rect.height - innerHeight),
        p = clamp(-rect.top / range),
        c = afterChapter(p),
        phase = faqPhase(p);
      if (failed) Object.assign(c, { submit: 1, faq: 1, contact: 1 });
      Object.assign(model.current, {
        progress: p,
        station: c.station,
        faqPhase: phase,
        enter: clamp(1 - rect.top / innerHeight),
      });
      st.style.setProperty("--submit", c.submit.toFixed(3));
      st.style.setProperty("--faq", c.faq.toFixed(3));
      st.style.setProperty("--contact", c.contact.toFixed(3));
      st.style.setProperty("--progress", p.toFixed(4));
      el.style.setProperty("--enter", model.current.enter.toFixed(3));
      [c.submit, c.faq, c.contact].forEach((amount, i) => {
        const node = overlays.current[i];
        if (!node) return;
        node.inert = amount < 0.3;
        node.setAttribute("aria-hidden", String(amount < 0.3));
      });
      const current: AfterChapter =
        c.station < 0.5 ? "submit" : c.station < 1.5 ? "faq" : "contact";
      setChapter(current);
      setQuestion(Math.round(phase));
      onChapter(
        rect.top < innerHeight * 0.5 && rect.bottom > 0 ? current : null,
      );
      wake();
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    const pointer = (e: PointerEvent) => {
      model.current.pointerX = e.clientX / innerWidth - 0.5;
      model.current.pointerY = e.clientY / innerHeight - 0.5;
      if (model.current.visible && model.current.reduced) wake();
    };
    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("pointermove", pointer, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("pointermove", pointer);
    };
  }, [wake, onChapter, failed]);
  const running = visible && !paused && !reduced;
  const anchor = (p: number): CSSProperties => ({
    top: `calc(${p} * (100% - 100svh))`,
  });
  return (
    <div
      className={`afterword ${failed ? "no-webgl" : ""}`}
      ref={region}
      data-ready={ready}
    >
      <div className="seam" aria-hidden="true">
        <i />
      </div>
      <div
        id="submit"
        className="scroll-anchor"
        style={anchor(afterStops.submit)}
      />
      <div id="faq" className="scroll-anchor" style={anchor(afterStops.faq)} />
      <div
        id="contact"
        className="scroll-anchor"
        style={anchor(afterStops.contact)}
      />
      <div className="workshop-stage" ref={stage} data-chapter={chapter}>
        <div className="workshop-canvas" aria-hidden="true">
          {near && !failed && (
            <WorkshopBoundary onError={() => setFailed(true)}>
              <Suspense fallback={null}>
                <Workshop
                  model={model}
                  running={running}
                  onReady={() => setReady(true)}
                />
              </Suspense>
            </WorkshopBoundary>
          )}
        </div>
        <div className="workshop-fallback" aria-hidden="true" />
        <div className="workshop-vignette" aria-hidden="true" />
        <div className="scene-grain" aria-hidden="true" />
        <Submission
          ref={(el) => {
            overlays.current[0] = el;
          }}
          touch={touch}
          model={model}
        />
        <Faq
          ref={(el) => {
            overlays.current[1] = el;
          }}
          active={question}
          onSelect={(i) =>
            goTo(faqStop(Math.max(0, Math.min(faqs.length - 1, i))))
          }
        />
        <Contact
          ref={(el) => {
            overlays.current[2] = el;
          }}
          touch={touch}
          onBrochure={onBrochure}
        />
        <div className="stage-footer workshop-footer">
          <span className="scroll-note">{notes[chapter]}</span>
          <button
            className="motion-toggle"
            aria-pressed={paused}
            onClick={onPause}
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
    </div>
  );
}
