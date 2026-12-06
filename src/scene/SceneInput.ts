import type { Camera, PerspectiveCamera, Vector3, WebGLRenderer } from "three";
import { MathUtils, Spherical, Vector3 as Vec3 } from "three";
export interface ViewInput {
  yaw: number;
  pitch: number;
  zoom: number;
  panX: number;
  panY: number;
  inspect: boolean;
}
export const defaultView = (): ViewInput => ({
  yaw: 0,
  pitch: 0,
  zoom: 1,
  panX: 0,
  panY: 0,
  inspect: false,
});
export function attachSceneInput(
  canvas: HTMLCanvasElement,
  view: ViewInput,
  invalidate: () => void,
) {
  const pointers = new Map<number, { x: number; y: number }>();
  let lastX = 0,
    lastY = 0,
    dragDistance = 0,
    dragging = false,
    pan = false,
    pair: { x: number; y: number; distance: number; angle: number } | null =
      null;
  canvas.tabIndex = 0;
  canvas.setAttribute("role", "region");
  canvas.setAttribute(
    "aria-label",
    "Interactive 3D scene. Drag to rotate, Shift-drag to pan. Use plus and minus to zoom.",
  );
  canvas.style.cursor = "grab";
  canvas.style.touchAction = view.inspect ? "none" : "pan-y";
  const touchPair = () => {
    const [a, b] = [...pointers.values()];
    return {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      distance: Math.hypot(a.x - b.x, a.y - b.y),
      angle: Math.atan2(b.y - a.y, b.x - a.x),
    };
  };
  const down = (e: PointerEvent) => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    lastX = e.clientX;
    lastY = e.clientY;
    dragDistance = 0;
    if (e.pointerType === "touch" && !view.inspect) {
      if (pointers.size === 2) {
        pair = touchPair();
        pointers.forEach((_, id) => {
          try {
            canvas.setPointerCapture(id);
          } catch {
            /* The browser may already own a page-scroll gesture. */
          }
        });
        e.preventDefault();
      }
      return;
    }
    dragging = true;
    pan = e.button === 2 || e.button === 1 || e.shiftKey;
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = "grabbing";
    e.preventDefault();
  };
  const move = (e: PointerEvent) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (e.pointerType === "touch" && pointers.size === 2) {
      const next = touchPair();
      if (pair) {
        const scale = 0.015 * view.zoom;
        view.panX -= (next.x - pair.x) * scale;
        view.panY += (next.y - pair.y) * scale;
        view.zoom = MathUtils.clamp(
          (view.zoom * pair.distance) / Math.max(8, next.distance),
          0.65,
          1.65,
        );
        view.yaw -=
          MathUtils.euclideanModulo(
            next.angle - pair.angle + Math.PI,
            Math.PI * 2,
          ) - Math.PI;
        dragDistance += Math.abs(next.x - pair.x) + Math.abs(next.y - pair.y);
      }
      pair = next;
      e.preventDefault();
      invalidate();
      return;
    }
    if (!dragging) return;
    const dx = e.clientX - lastX,
      dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    dragDistance += Math.abs(dx) + Math.abs(dy);
    if (pan) {
      view.panX -= dx * 0.012 * view.zoom;
      view.panY += dy * 0.012 * view.zoom;
    } else {
      view.yaw -= dx * 0.006;
      view.pitch = MathUtils.clamp(view.pitch + dy * 0.006, -1.42, 1.42);
    }
    e.preventDefault();
    invalidate();
  };
  const up = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) pair = null;
    if (!pointers.size) {
      dragging = false;
      canvas.style.cursor = "grab";
    }
    try {
      canvas.releasePointerCapture(e.pointerId);
    } catch {
      /* Cancelled gestures have already released capture. */
    }
  };
  const wheel = (e: WheelEvent) => {
    if (!e.ctrlKey && !e.metaKey && !e.altKey) return;
    e.preventDefault();
    view.zoom = MathUtils.clamp(
      view.zoom * Math.exp(e.deltaY * 0.004),
      0.65,
      1.65,
    );
    invalidate();
  };
  const click = (e: MouseEvent) => {
    if (dragDistance > 5) {
      e.stopImmediatePropagation();
      e.preventDefault();
      dragDistance = 0;
    }
  };
  const context = (e: MouseEvent) => e.preventDefault();
  const key = (e: KeyboardEvent) => {
    if (
      [
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "+",
        "=",
        "-",
        "_",
        "Home",
      ].includes(e.key)
    ) {
      e.preventDefault();
      if (e.key === "Home") Object.assign(view, defaultView());
      else if (e.key === "+" || e.key === "=")
        view.zoom = Math.max(0.65, view.zoom * 0.85);
      else if (e.key === "-" || e.key === "_")
        view.zoom = Math.min(1.65, view.zoom / 0.85);
      else if (e.shiftKey) {
        view.panX +=
          e.key === "ArrowLeft" ? 0.25 : e.key === "ArrowRight" ? -0.25 : 0;
        view.panY +=
          e.key === "ArrowUp" ? -0.25 : e.key === "ArrowDown" ? 0.25 : 0;
      } else {
        view.yaw +=
          e.key === "ArrowLeft" ? 0.14 : e.key === "ArrowRight" ? -0.14 : 0;
        view.pitch = MathUtils.clamp(
          view.pitch +
            (e.key === "ArrowUp" ? -0.12 : e.key === "ArrowDown" ? 0.12 : 0),
          -1.15,
          1.42,
        );
      }
      invalidate();
    }
  };
  const command = (event: Event) => {
    const { type, value } = (
      event as CustomEvent<{ type: string; value?: boolean }>
    ).detail;
    if (type === "in") view.zoom = Math.max(0.65, view.zoom * 0.8);
    if (type === "out") view.zoom = Math.min(1.65, view.zoom / 0.8);
    if (type === "reset")
      Object.assign(view, { ...defaultView(), inspect: view.inspect });
    if (type === "inspect") {
      view.inspect = Boolean(value);
      canvas.style.touchAction = view.inspect ? "none" : "pan-y";
    }
    invalidate();
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move, { passive: false });
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  canvas.addEventListener("wheel", wheel, { passive: false });
  canvas.addEventListener("click", click, true);
  canvas.addEventListener("contextmenu", context);
  canvas.addEventListener("keydown", key);
  window.addEventListener("scene-view", command);
  return () => {
    canvas.removeEventListener("pointerdown", down);
    canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("pointerup", up);
    canvas.removeEventListener("pointercancel", up);
    canvas.removeEventListener("wheel", wheel);
    canvas.removeEventListener("click", click, true);
    canvas.removeEventListener("contextmenu", context);
    canvas.removeEventListener("keydown", key);
    window.removeEventListener("scene-view", command);
    pointers.clear();
  };
}
const spherical = new Spherical(),
  offset = new Vec3(),
  right = new Vec3(),
  up = new Vec3(),
  direction = new Vec3();
export function applyInspection(
  camera: Camera,
  lookAt: Vector3,
  target: ViewInput,
  current: ViewInput,
  dt: number,
  instant = false,
) {
  const blend = instant ? 1 : 1 - Math.exp(-12 * dt);
  let moving = false;
  for (const field of ["yaw", "pitch", "zoom", "panX", "panY"] as const) {
    current[field] += (target[field] - current[field]) * blend;
    if (Math.abs(target[field] - current[field]) < 0.0001)
      current[field] = target[field];
    moving ||= Math.abs(target[field] - current[field]) > 0.0001;
  }
  offset.copy(camera.position).sub(lookAt);
  spherical.setFromVector3(offset);
  spherical.theta += current.yaw;
  spherical.phi = MathUtils.clamp(
    spherical.phi + current.pitch,
    0.12,
    Math.PI - 0.12,
  );
  spherical.radius *= current.zoom;
  offset.setFromSpherical(spherical);
  direction.copy(offset).normalize();
  right.crossVectors(new Vec3(0, 1, 0), direction).normalize();
  up.crossVectors(direction, right).normalize();
  lookAt.addScaledVector(right, current.panX).addScaledVector(up, current.panY);
  camera.position.copy(lookAt).add(offset);
  camera.lookAt(lookAt);
  (camera as PerspectiveCamera).updateMatrixWorld();
  return moving;
}
export function markView(renderer: WebGLRenderer, current: ViewInput) {
  renderer.domElement.dataset.viewYaw = current.yaw.toFixed(3);
  renderer.domElement.dataset.viewZoom = current.zoom.toFixed(3);
  renderer.domElement.dataset.viewPan = `${current.panX.toFixed(3)},${current.panY.toFixed(3)}`;
}
