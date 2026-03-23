import { ItemView, WorkspaceLeaf } from 'obsidian';
import { SpriteManager } from './sprites';
import { Renderer } from './renderer';
import { createCharacter, updateCharacter, setCharacterActivity } from './character';
import { createDefaultOffice, SEAT_POSITIONS, FURNITURE } from './office';
import { AgentTracker, type AgentActivity } from './agent-tracker';
import type { Character, Office } from './types';

export const VIEW_TYPE_PIXEL_AGENTS = 'pixel-agents-view';

export class PixelAgentsView extends ItemView {
  private canvas: HTMLCanvasElement | null = null;
  private renderer: Renderer | null = null;
  private sprites: SpriteManager;
  private office: Office;
  private characters: Map<string, Character> = new Map();
  private tracker: AgentTracker;
  private stopLoop: (() => void) | null = null;
  private lastTime = 0;
  private paletteCounter = 0;
  private assetBasePath: string;

  constructor(leaf: WorkspaceLeaf, assetBasePath: string) {
    super(leaf);
    this.assetBasePath = assetBasePath;
    this.sprites = new SpriteManager();
    this.office = createDefaultOffice();
    this.tracker = new AgentTracker((activity) => this.onActivity(activity));
  }

  getViewType(): string { return VIEW_TYPE_PIXEL_AGENTS; }
  getDisplayText(): string { return 'Pixel Agents'; }
  getIcon(): string { return 'monitor'; }

  async onOpen(): Promise<void> {
    const container = this.contentEl;
    container.empty();
    container.addClass('pixel-agents-container');

    this.canvas = document.createElement('canvas');
    container.appendChild(this.canvas);

    this.sprites.loadAll(this.assetBasePath);

    const ctx = this.canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    this.renderer = new Renderer(ctx, this.sprites);

    // Start tracking
    this.tracker.start();

    // Start game loop
    this.startGameLoop();

    // Handle resize
    this.registerEvent(
      this.app.workspace.on('resize', () => this.resizeCanvas()),
    );
    this.resizeCanvas();
  }

  async onClose(): Promise<void> {
    if (this.stopLoop) {
      this.stopLoop();
      this.stopLoop = null;
    }
    this.tracker.stop();
    this.characters.clear();
  }

  private resizeCanvas(): void {
    if (!this.canvas) return;
    const rect = this.contentEl.getBoundingClientRect();
    this.canvas.width = rect.width;
    this.canvas.height = rect.height;
  }

  private onActivity(activity: AgentActivity): void {
    const key = `${activity.projectHash}:${activity.sessionId}`;
    let ch = this.characters.get(key);

    if (!ch) {
      // Create new character for this session
      const seatIdx = this.paletteCounter % SEAT_POSITIONS.length;
      const seat = SEAT_POSITIONS[seatIdx];
      ch = createCharacter(
        key,
        activity.sessionId.substring(0, 6),
        this.paletteCounter % 6,
        seat.col, seat.row, seat.dir,
      );
      this.characters.set(key, ch);
      this.paletteCounter++;
    }

    if (activity.tool) {
      setCharacterActivity(ch, activity.tool);
    }
  }

  private startGameLoop(): void {
    let stopped = false;
    this.lastTime = 0;

    const frame = (time: number) => {
      if (stopped) return;
      const dt = this.lastTime === 0 ? 0 : Math.min((time - this.lastTime) / 1000, 0.1);
      this.lastTime = time;

      // Update all characters
      for (const ch of this.characters.values()) {
        updateCharacter(ch, dt, this.office.tiles);
      }

      // Render
      if (this.canvas && this.renderer) {
        this.renderer.renderFrame(
          this.office,
          Array.from(this.characters.values()),
          this.canvas.width,
          this.canvas.height,
          FURNITURE.filter(f => f.type === 'desk'),
        );
      }

      requestAnimationFrame(frame);
    };

    requestAnimationFrame(frame);
    this.stopLoop = () => { stopped = true; };
  }
}
