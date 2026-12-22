import { GameLoop } from "./GameLoop";
import { Renderer } from "./Renderer";
import { SceneManager } from "./SceneManager";

export class Game {
  private readonly renderer: Renderer;
  private readonly sceneManager: SceneManager;
  private readonly loop: GameLoop;
  private resizeObserver?: ResizeObserver;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = new Renderer(canvas);
    this.sceneManager = new SceneManager();
    this.loop = new GameLoop((deltaSeconds) => {
      this.sceneManager.update(deltaSeconds);
      this.renderer.render(this.sceneManager.scene, this.sceneManager.camera);
    });
  }

  async start(): Promise<void> {
    await this.sceneManager.initialize();
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.canvas.parentElement ?? this.canvas);
    this.resize();
    this.loop.start();
  }

  private resize(): void {
    const width = this.canvas.clientWidth;
    const height = this.canvas.clientHeight;
    if (width <= 0 || height <= 0) return;

    this.renderer.resize(width, height);
    this.sceneManager.resize(width / height);
  }

  dispose(): void {
    this.loop.stop();
    this.resizeObserver?.disconnect();
    this.renderer.dispose();
    this.sceneManager.dispose();
  }
}