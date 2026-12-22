export type CameraMode = "CHASE" | "HOOD" | "COCKPIT" | "CINEMATIC";

export class InputController {
  private readonly pressed = new Set<string>();
  private dragActive = false;
  private lastX = 0;
  private lastY = 0;
  orbitDeltaX = 0;
  orbitDeltaY = 0;
  zoomDelta = 0;
  cameraMode: CameraMode = "CHASE";

  constructor() {
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.clear);
    window.addEventListener("pointerdown", this.onPointerDown);
    window.addEventListener("pointerup", this.onPointerUp);
    window.addEventListener("pointermove", this.onPointerMove);
    window.addEventListener("wheel", this.onWheel, { passive: true });
  }

  isDown(...keys: string[]): boolean {
    return keys.some((key) => this.pressed.has(key));
  }

  consumePointerDeltas(): { x: number; y: number; zoom: number } {
    const result = { x: this.orbitDeltaX, y: this.orbitDeltaY, zoom: this.zoomDelta };
    this.orbitDeltaX = 0;
    this.orbitDeltaY = 0;
    this.zoomDelta = 0;
    return result;
  }

  dispose(): void {
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("blur", this.clear);
    window.removeEventListener("pointerdown", this.onPointerDown);
    window.removeEventListener("pointerup", this.onPointerUp);
    window.removeEventListener("pointermove", this.onPointerMove);
    window.removeEventListener("wheel", this.onWheel);
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    const key = event.key.toLowerCase();
    if (["w", "a", "s", "d", " ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) {
      event.preventDefault();
    }
    this.pressed.add(key);
    if (!event.repeat && key >= "1" && key <= "4") {
      const modes: CameraMode[] = ["CHASE", "HOOD", "COCKPIT", "CINEMATIC"];
      this.cameraMode = modes[Number(key) - 1];
      window.dispatchEvent(new CustomEvent("redline-camera-mode", { detail: this.cameraMode }));
    }
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.pressed.delete(event.key.toLowerCase());
  };

  private readonly clear = (): void => {
    this.pressed.clear();
    this.dragActive = false;
  };

  private readonly onPointerDown = (event: PointerEvent): void => {
    if (event.button !== 0) return;
    this.dragActive = true;
    this.lastX = event.clientX;
    this.lastY = event.clientY;
  };

  private readonly onPointerUp = (): void => {
    this.dragActive = false;
  };

  private readonly onPointerMove = (event: PointerEvent): void => {
    if (!this.dragActive) return;
    this.orbitDeltaX += event.clientX - this.lastX;
    this.orbitDeltaY += event.clientY - this.lastY;
    this.lastX = event.clientX;
    this.lastY = event.clientY;
  };

  private readonly onWheel = (event: WheelEvent): void => {
    this.zoomDelta += event.deltaY;
  };
}
