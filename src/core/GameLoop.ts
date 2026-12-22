export class GameLoop {
  private frameId = 0;
  private previousTime = 0;
  private running = false;

  constructor(private readonly onFrame: (deltaSeconds: number) => void) {}

  start(): void {
    if (this.running) return;
    this.running = true;
    this.previousTime = performance.now();
    this.frameId = requestAnimationFrame(this.tick);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.frameId);
  }

  private readonly tick = (time: number): void => {
    if (!this.running) return;

    // Clamp long frames so a stalled tab cannot produce a huge simulation step.
    const deltaSeconds = Math.min((time - this.previousTime) / 1000, 0.05);
    this.previousTime = time;

    this.onFrame(deltaSeconds);
    this.frameId = requestAnimationFrame(this.tick);
  };
}