import { CHAR_FRAME_W, CHAR_FRAME_H, CHAR_FRAMES_PER_ROW, CHAR_DIRECTIONS, CHAR_COUNT, Direction } from './types';

/**
 * Character spritesheets are PNG files with layout:
 * Row 0: down  (7 frames: walk0, walk1, walk2, type0, type1, read0, read1)
 * Row 1: up    (7 frames)
 * Row 2: right (7 frames) — left is horizontally flipped
 */
export class SpriteSheet {
  private img: HTMLImageElement;
  private loaded = false;

  constructor(src: string) {
    this.img = new Image();
    this.img.src = src;
    this.img.onload = () => { this.loaded = true; };
  }

  isLoaded(): boolean { return this.loaded; }

  drawFrame(
    ctx: CanvasRenderingContext2D,
    direction: Direction,
    frameIndex: number,
    x: number,
    y: number,
    scale: number,
  ): void {
    if (!this.loaded) return;

    const flip = direction === Direction.LEFT;
    const row = flip ? 2 : direction; // LEFT uses RIGHT row, flipped

    const sx = frameIndex * CHAR_FRAME_W;
    const sy = row * CHAR_FRAME_H;
    const dw = CHAR_FRAME_W * scale;
    const dh = CHAR_FRAME_H * scale;

    if (flip) {
      ctx.save();
      ctx.translate(x + dw, y);
      ctx.scale(-1, 1);
      ctx.drawImage(this.img, sx, sy, CHAR_FRAME_W, CHAR_FRAME_H, 0, 0, dw, dh);
      ctx.restore();
    } else {
      ctx.drawImage(this.img, sx, sy, CHAR_FRAME_W, CHAR_FRAME_H, x, y, dw, dh);
    }
  }
}

export class SpriteManager {
  private sheets: SpriteSheet[] = [];

  loadAll(basePath: string): void {
    for (let i = 0; i < CHAR_COUNT; i++) {
      this.sheets.push(new SpriteSheet(`${basePath}/characters/char_${i}.png`));
    }
  }

  getSheet(paletteIndex: number): SpriteSheet {
    return this.sheets[paletteIndex % this.sheets.length];
  }

  allLoaded(): boolean {
    return this.sheets.length > 0 && this.sheets.every(s => s.isLoaded());
  }
}
