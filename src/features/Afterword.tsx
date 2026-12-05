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
import { clamp } from "../motion/choreography";
import { createWorkshopModel, stationFromCentres } from "../motion/workshop";
import type { WorkshopModel } from "../motion/workshop";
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

/**
 * Submission → FAQ → Contact. Native document flow over one shared, lazily loaded
 * Workshop canvas that travels between three sculptures as the sections scroll by.
 */
export default function Afterword({
  paused,
  reduced,
  onBrochure,
}: {
  paused: boolean;
  reduced: boolean;
  onBrochure: () => void;
}) {
  const region = useRef<HTMLDivElement>(null);
  const sections = useRef<(HTMLElement | null)[]>([]);
  const model = useRef<WorkshopModel>(createWorkshopModel(reduced, paused));
  const [near, setNear] = useState(false),
    [visible, setVisible] = useState(false),
    [ready, setReady] = useState(false),
    [failed, setFailed] = useState(false),
    [station, setStation] = useState(0);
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
      const el = region.current;
      if (!el) return;
      const h = innerHeight;
      const top = el.getBoundingClientRect().top;
      model.current.enter = clamp(1 - top / h);
      const centres = sections.current.map((s) => {
        if (!s) return 0;
        const r = s.getBoundingClientRect();
        // Bias toward the section's upper part, where its headline lives.
        return r.top + Math.min(r.height, h * 1.4) / 2 - h / 2;
      });
      const value = stationFromCentres(centres);
      model.current.station = value;
      el.style.setProperty("--enter", model.current.enter.toFixed(3));
      el.style.setProperty("--station", value.toFixed(3));
      setStation(Math.round(value));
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
  }, [wake]);
  const running = visible && !paused && !reduced;
  return (
    <div
      className={`afterword ${failed ? "no-webgl" : ""}`}
      ref={region}
      data-station={station}
      data-ready={ready}
    >
      <div className="workshop-stage" aria-hidden="true">
        <div className="workshop-canvas">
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
        <div className="workshop-fallback" />
        <div className="workshop-vignette" />
        <div className="scene-grain" />
      </div>
      <div className="seam" aria-hidden="true">
        <i />
      </div>
      <Submission
        ref={(el) => {
          sections.current[0] = el;
        }}
        touch={touch}
        model={model}
      />
      <Faq
        ref={(el) => {
          sections.current[1] = el;
        }}
        touch={touch}
      />
      <Contact
        ref={(el) => {
          sections.current[2] = el;
        }}
        touch={touch}
        onBrochure={onBrochure}
      />
    </div>
  );
}
