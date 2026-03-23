import {
  Character, CharacterState, Direction, TileType,
  TILE_SIZE, WALK_SPEED, WALK_FRAME_DURATION, TYPE_FRAME_DURATION,
  IDLE_TIMEOUT, WANDER_PAUSE_MIN, WANDER_PAUSE_MAX,
  READING_TOOLS, TYPING_TOOLS,
} from './types';
import { findPath, getWalkableTiles } from './pathfinding';

function randomRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function directionBetween(fc: number, fr: number, tc: number, tr: number): Direction {
  const dc = tc - fc;
  const dr = tr - fr;
  if (dc > 0) return Direction.RIGHT;
  if (dc < 0) return Direction.LEFT;
  if (dr > 0) return Direction.DOWN;
  return Direction.UP;
}

export function createCharacter(
  id: string,
  label: string,
  palette: number,
  seatCol: number,
  seatRow: number,
  seatDir: Direction,
): Character {
  return {
    id, label, palette,
    state: CharacterState.IDLE,
    dir: seatDir,
    x: seatCol * TILE_SIZE + TILE_SIZE / 2,
    y: seatRow * TILE_SIZE + TILE_SIZE / 2,
    tileCol: seatCol,
    tileRow: seatRow,
    path: [],
    moveProgress: 0,
    frame: 0,
    frameTimer: 0,
    wanderTimer: randomRange(WANDER_PAUSE_MIN, WANDER_PAUSE_MAX),
    wanderCount: 0,
    isActive: false,
    seatCol, seatRow, seatDir,
    currentTool: null,
    lastActivity: 0,
  };
}

export function setCharacterActivity(ch: Character, tool: string | null): void {
  ch.currentTool = tool;
  ch.lastActivity = Date.now();

  if (tool && !ch.isActive) {
    ch.isActive = true;
  }

  if (tool && READING_TOOLS.has(tool)) {
    ch.state = CharacterState.READ;
    ch.frame = 0;
    ch.frameTimer = 0;
  } else if (tool && TYPING_TOOLS.has(tool)) {
    ch.state = CharacterState.TYPE;
    ch.frame = 0;
    ch.frameTimer = 0;
  } else if (tool) {
    // Default to typing for unknown tools
    ch.state = CharacterState.TYPE;
    ch.frame = 0;
    ch.frameTimer = 0;
  }
}

export function updateCharacter(ch: Character, dt: number, tiles: TileType[][]): void {
  ch.frameTimer += dt;

  // Check idle timeout
  if (ch.isActive && ch.state !== CharacterState.WALK) {
    const elapsed = (Date.now() - ch.lastActivity) / 1000;
    if (elapsed > IDLE_TIMEOUT) {
      ch.isActive = false;
      ch.currentTool = null;
      ch.state = CharacterState.IDLE;
      ch.frame = 0;
      ch.frameTimer = 0;
      ch.wanderTimer = randomRange(WANDER_PAUSE_MIN, WANDER_PAUSE_MAX);
      ch.wanderCount = 0;
    }
  }

  switch (ch.state) {
    case CharacterState.TYPE:
    case CharacterState.READ: {
      const dur = TYPE_FRAME_DURATION;
      if (ch.frameTimer >= dur) {
        ch.frameTimer -= dur;
        ch.frame = (ch.frame + 1) % 2;
      }
      break;
    }

    case CharacterState.IDLE: {
      ch.frame = 0;

      // If active, walk to seat
      if (ch.isActive) {
        const path = findPath(ch.tileCol, ch.tileRow, ch.seatCol, ch.seatRow, tiles);
        if (path.length > 0) {
          ch.path = path;
          ch.moveProgress = 0;
          ch.state = CharacterState.WALK;
          ch.frame = 0;
          ch.frameTimer = 0;
        } else {
          // Already at seat
          ch.state = CharacterState.TYPE;
          ch.dir = ch.seatDir;
          ch.frame = 0;
          ch.frameTimer = 0;
        }
        break;
      }

      // Wander
      ch.wanderTimer -= dt;
      if (ch.wanderTimer <= 0) {
        const walkable = getWalkableTiles(tiles);
        if (walkable.length > 0) {
          const target = walkable[Math.floor(Math.random() * walkable.length)];
          const path = findPath(ch.tileCol, ch.tileRow, target.col, target.row, tiles);
          if (path.length > 0) {
            ch.path = path;
            ch.moveProgress = 0;
            ch.state = CharacterState.WALK;
            ch.frame = 0;
            ch.frameTimer = 0;
            ch.wanderCount++;
          }
        }
        ch.wanderTimer = randomRange(WANDER_PAUSE_MIN, WANDER_PAUSE_MAX);
      }
      break;
    }

    case CharacterState.WALK: {
      if (ch.frameTimer >= WALK_FRAME_DURATION) {
        ch.frameTimer -= WALK_FRAME_DURATION;
        ch.frame = (ch.frame + 1) % 4;
      }

      if (ch.path.length === 0) {
        const cx = ch.tileCol * TILE_SIZE + TILE_SIZE / 2;
        const cy = ch.tileRow * TILE_SIZE + TILE_SIZE / 2;
        ch.x = cx;
        ch.y = cy;

        if (ch.isActive && ch.tileCol === ch.seatCol && ch.tileRow === ch.seatRow) {
          ch.state = ch.currentTool && READING_TOOLS.has(ch.currentTool)
            ? CharacterState.READ : CharacterState.TYPE;
          ch.dir = ch.seatDir;
        } else {
          ch.state = CharacterState.IDLE;
          ch.wanderTimer = randomRange(WANDER_PAUSE_MIN, WANDER_PAUSE_MAX);
        }
        ch.frame = 0;
        ch.frameTimer = 0;
        break;
      }

      const next = ch.path[0];
      ch.dir = directionBetween(ch.tileCol, ch.tileRow, next.col, next.row);
      ch.moveProgress += (WALK_SPEED / TILE_SIZE) * dt;

      const fromX = ch.tileCol * TILE_SIZE + TILE_SIZE / 2;
      const fromY = ch.tileRow * TILE_SIZE + TILE_SIZE / 2;
      const toX = next.col * TILE_SIZE + TILE_SIZE / 2;
      const toY = next.row * TILE_SIZE + TILE_SIZE / 2;
      const t = Math.min(ch.moveProgress, 1);
      ch.x = fromX + (toX - fromX) * t;
      ch.y = fromY + (toY - fromY) * t;

      if (ch.moveProgress >= 1) {
        ch.tileCol = next.col;
        ch.tileRow = next.row;
        ch.x = toX;
        ch.y = toY;
        ch.path.shift();
        ch.moveProgress = 0;
      }
      break;
    }
  }
}

/** Get the spritesheet frame index for the current state */
export function getFrameIndex(ch: Character): number {
  switch (ch.state) {
    case CharacterState.WALK:
      // walk frames: 0, 1, 2 — cycle: 0,1,2,1
      return [0, 1, 2, 1][ch.frame % 4];
    case CharacterState.TYPE:
      return 3 + (ch.frame % 2); // frames 3,4
    case CharacterState.READ:
      return 5 + (ch.frame % 2); // frames 5,6
    case CharacterState.IDLE:
      return 1; // standing frame
    default:
      return 1;
  }
}
