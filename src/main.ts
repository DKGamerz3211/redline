import "./styles.css";
import { Game } from "./core/Game";

const canvas = document.querySelector<HTMLCanvasElement>("#game-canvas");
const status = document.querySelector<HTMLDivElement>("#status");

if (!canvas || !status) {
  throw new Error("REDLINE could not find its required HTML elements.");
}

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