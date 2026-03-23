export const TILE_SIZE = 16;
export const CHAR_FRAME_W = 16;
export const CHAR_FRAME_H = 32;
export const CHAR_FRAMES_PER_ROW = 7; // walk x3, type x2, read x2
export const CHAR_DIRECTIONS = 3; // down, up, right (left = flipped right)
export const CHAR_COUNT = 6;

export const enum CharacterState {
  IDLE = 0,
  WALK = 1,
  TYPE = 2,
  READ = 3,
  THINK = 4,
}

export const enum Direction {
  DOWN = 0,
  UP = 1,
  RIGHT = 2,
  LEFT = 3,
}

export const enum TileType {
  WALL = 0,
  FLOOR = 1,
  VOID = 255,
}

export interface Character {
  id: string;
  label: string;
  state: CharacterState;
  dir: Direction;
  x: number;
  y: number;
  tileCol: number;
  tileRow: number;
  path: Array<{ col: number; row: number }>;
  moveProgress: number;
  palette: number;
  frame: number;
  frameTimer: number;
  wanderTimer: number;
  wanderCount: number;
  isActive: boolean;
  seatCol: number;
  seatRow: number;
  seatDir: Direction;
  currentTool: string | null;
  lastActivity: number;
}

export interface Office {
  cols: number;
  rows: number;
  tiles: TileType[][];
}

export const READING_TOOLS = new Set(['Read', 'Grep', 'Glob', 'WebFetch', 'WebSearch']);
export const TYPING_TOOLS = new Set(['Write', 'Edit', 'Bash', 'NotebookEdit']);

export const WALK_SPEED = 48; // px/sec
export const WALK_FRAME_DURATION = 0.15;
export const TYPE_FRAME_DURATION = 0.4;
export const IDLE_TIMEOUT = 5; // seconds before going idle
export const WANDER_PAUSE_MIN = 1.5;
export const WANDER_PAUSE_MAX = 4.0;
