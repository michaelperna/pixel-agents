import { type Character, type Office, CharacterState, TileType, TILE_SIZE, CHAR_FRAME_H, CHAR_FRAME_W } from './types';
import { SpriteManager } from './sprites';
import { getFrameIndex } from './character';

const WALL_COLOR = '#2d2d4e';
const FLOOR_COLOR_1 = '#3a3a5c';
const FLOOR_COLOR_2 = '#343454';
const DESK_COLOR = '#6b5b3a';
const PC_SCREEN_ON = '#4af';
const PC_SCREEN_OFF = '#234';
const PC_BODY = '#555';
const LABEL_FONT = '8px monospace';
const LABEL_COLOR = '#fff';
const LABEL_BG = 'rgba(0,0,0,0.6)';

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private sprites: SpriteManager;
  private zoom: number;

  constructor(ctx: CanvasRenderingContext2D, sprites: SpriteManager, zoom = 3) {
    this.ctx = ctx;
    this.sprites = sprites;
    this.zoom = zoom;
  }

  setZoom(z: number): void { this.zoom = z; }

  renderFrame(
    office: Office,
    characters: Character[],
    canvasW: number,
    canvasH: number,
    desks: Array<{ col: number; row: number }>,
  ): void {
    const ctx = this.ctx;
    const z = this.zoom;
    const s = TILE_SIZE * z;

    // Center office in canvas
    const mapW = office.cols * s;
    const mapH = office.rows * s;
    const ox = Math.floor((canvasW - mapW) / 2);
    const oy = Math.floor((canvasH - mapH) / 2);

    // Clear
    ctx.clearRect(0, 0, canvasW, canvasH);

    // Draw tiles
    for (let r = 0; r < office.rows; r++) {
      for (let c = 0; c < office.cols; c++) {
        const tile = office.tiles[r][c];
        if (tile === TileType.WALL) {
          ctx.fillStyle = WALL_COLOR;
        } else {
          ctx.fillStyle = (r + c) % 2 === 0 ? FLOOR_COLOR_1 : FLOOR_COLOR_2;
        }
        ctx.fillRect(ox + c * s, oy + r * s, s, s);
      }
    }

    // Draw desks (simple rectangles)
    for (const desk of desks) {
      const dx = ox + desk.col * s + 2 * z;
      const dy = oy + desk.row * s + 2 * z;
      const dw = s - 4 * z;
      const dh = s - 4 * z;
      ctx.fillStyle = DESK_COLOR;
      ctx.fillRect(dx, dy, dw, dh);

      // PC on desk
      const pcW = 6 * z;
      const pcH = 4 * z;
      const pcX = dx + (dw - pcW) / 2;
      const pcY = dy + 1 * z;
      ctx.fillStyle = PC_BODY;
      ctx.fillRect(pcX, pcY, pcW, pcH);
      ctx.fillStyle = PC_SCREEN_OFF;
      ctx.fillRect(pcX + z, pcY + z, pcW - 2 * z, pcH - 2 * z);
    }

    // Light up PCs for active characters
    for (const ch of characters) {
      if (ch.isActive || ch.state === CharacterState.TYPE || ch.state === CharacterState.READ) {
        // Find nearest desk
        for (const desk of desks) {
          const dist = Math.abs(desk.col - ch.seatCol) + Math.abs(desk.row - ch.seatRow);
          if (dist <= 1) {
            const dx = ox + desk.col * s + 2 * z;
            const dy = oy + desk.row * s + 2 * z;
            const dw = s - 4 * z;
            const pcW = 6 * z;
            const pcH = 4 * z;
            const pcX = dx + (dw - pcW) / 2;
            const pcY = dy + 1 * z;
            ctx.fillStyle = PC_SCREEN_ON;
            ctx.fillRect(pcX + z, pcY + z, pcW - 2 * z, pcH - 2 * z);
            break;
          }
        }
      }
    }

    // Sort characters by Y for depth
    const sorted = [...characters].sort((a, b) => a.y - b.y);

    // Draw characters
    ctx.imageSmoothingEnabled = false;
    for (const ch of sorted) {
      const sheet = this.sprites.getSheet(ch.palette);
      const frameIdx = getFrameIndex(ch);

      // Sitting offset
      const sittingOff = (ch.state === CharacterState.TYPE || ch.state === CharacterState.READ) ? 2 : 0;

      // Anchor at bottom-center
      const drawX = Math.round(ox + ch.x * z - (CHAR_FRAME_W * z) / 2);
      const drawY = Math.round(ox + (ch.y + sittingOff) * z - CHAR_FRAME_H * z);

      sheet.drawFrame(ctx, ch.dir, frameIdx, drawX, drawY, z);

      // Label above character
      if (ch.label) {
        const labelY = drawY - 4 * z;
        const labelX = drawX + (CHAR_FRAME_W * z) / 2;
        ctx.font = LABEL_FONT;
        ctx.textAlign = 'center';
        const metrics = ctx.measureText(ch.label);
        const pad = 2;
        ctx.fillStyle = LABEL_BG;
        ctx.fillRect(
          labelX - metrics.width / 2 - pad,
          labelY - 8,
          metrics.width + pad * 2,
          12,
        );
        ctx.fillStyle = LABEL_COLOR;
        ctx.fillText(ch.label, labelX, labelY);
      }

      // Tool indicator
      if (ch.currentTool && ch.isActive) {
        const toolY = drawY - 4 * z - 14;
        const toolX = drawX + (CHAR_FRAME_W * z) / 2;
        ctx.font = '7px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#4af';
        ctx.fillText(ch.currentTool, toolX, toolY);
      }
    }
  }
}
