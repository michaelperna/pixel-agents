import { TileType, Direction, type Office } from './types';

// Default office: 10x8 grid with 4 workstations
// W = wall, F = floor
const DEFAULT_LAYOUT = [
  'WWWWWWWWWW',
  'WFFFFFFFFW',
  'WFFFFFFFFW',
  'WFFFFFFFFW',
  'WFFFFFFFFW',
  'WFFFFFFFFW',
  'WFFFFFFFFW',
  'WWWWWWWWWW',
];

export function createDefaultOffice(): Office {
  const rows = DEFAULT_LAYOUT.length;
  const cols = DEFAULT_LAYOUT[0].length;
  const tiles: TileType[][] = [];

  for (let r = 0; r < rows; r++) {
    tiles[r] = [];
    for (let c = 0; c < cols; c++) {
      tiles[r][c] = DEFAULT_LAYOUT[r][c] === 'W' ? TileType.WALL : TileType.FLOOR;
    }
  }

  return { cols, rows, tiles };
}

// Predefined seat positions (col, row, facing direction)
export const SEAT_POSITIONS = [
  { col: 2, row: 2, dir: Direction.DOWN },
  { col: 5, row: 2, dir: Direction.DOWN },
  { col: 2, row: 5, dir: Direction.UP },
  { col: 5, row: 5, dir: Direction.UP },
  { col: 7, row: 3, dir: Direction.LEFT },
  { col: 7, row: 5, dir: Direction.LEFT },
];

// Furniture positions for rendering (desk positions relative to seats)
export interface FurnitureItem {
  type: 'desk' | 'pc';
  col: number;
  row: number;
}

export const FURNITURE: FurnitureItem[] = [
  { type: 'desk', col: 2, row: 3 },
  { type: 'desk', col: 5, row: 3 },
  { type: 'desk', col: 2, row: 4 },
  { type: 'desk', col: 5, row: 4 },
  { type: 'desk', col: 8, row: 3 },
  { type: 'desk', col: 8, row: 5 },
];
