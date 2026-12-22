import "./styles.css";
import { Game } from "./core/Game";

const canvas = document.querySelector<HTMLCanvasElement>("#game-canvas");
const status = document.querySelector<HTMLDivElement>("#status");

if (!canvas || !status) {
  throw new Error("REDLINE could not find its required HTML elements.");
}

const speedValue = document.querySelector<HTMLSpanElement>("#speed-value");
const cameraValue = document.querySelector<HTMLElement>("#camera-value");

window.addEventListener("redline-telemetry", (event) => {
  const detail = (event as CustomEvent<{ speed: number; camera: string }>).detail;
  if (speedValue) speedValue.textContent = Math.round(detail.speed).toString().padStart(3, "0");
  if (cameraValue) cameraValue.textContent = detail.camera;
});

canvas.addEventListener("pointerdown", () => canvas.focus({ preventScroll: true }));

const game = new Game(canvas);

game.start()
  .then(() => {
    status.textContent = "SYSTEMS ONLINE · PROTOTYPE ENVIRONMENT";
    status.classList.add("status-ready");
  })
  .catch((error: unknown) => {
    console.error("REDLINE startup failed:", error);
    status.textContent = "STARTUP ERROR · CHECK CONSOLE";
    status.classList.add("status-error");
  });