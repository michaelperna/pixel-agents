import { TileType } from './types';

export function isWalkable(col: number, row: number, tiles: TileType[][]): boolean {
  const rows = tiles.length;
  const cols = rows > 0 ? tiles[0].length : 0;
  if (row < 0 || row >= rows || col < 0 || col >= cols) return false;
  return tiles[row][col] === TileType.FLOOR;
}

export function getWalkableTiles(tiles: TileType[][]): Array<{ col: number; row: number }> {
  const result: Array<{ col: number; row: number }> = [];
  for (let r = 0; r < tiles.length; r++) {
    for (let c = 0; c < tiles[0].length; c++) {
      if (tiles[r][c] === TileType.FLOOR) result.push({ col: c, row: r });
    }
  }
  return result;
}

export function findPath(
  startCol: number, startRow: number,
  endCol: number, endRow: number,
  tiles: TileType[][],
): Array<{ col: number; row: number }> {
  if (startCol === endCol && startRow === endRow) return [];

  const key = (c: number, r: number) => `${c},${r}`;
  const visited = new Set<string>();
  visited.add(key(startCol, startRow));

  const parent = new Map<string, string>();
  const queue: Array<{ col: number; row: number }> = [{ col: startCol, row: startRow }];
  const endKey = key(endCol, endRow);
  const startKey = key(startCol, startRow);

  const dirs = [{ dc: 0, dr: -1 }, { dc: 0, dr: 1 }, { dc: -1, dr: 0 }, { dc: 1, dr: 0 }];

  while (queue.length > 0) {
    const curr = queue.shift()!;
    const currKey = key(curr.col, curr.row);

    if (currKey === endKey) {
      const path: Array<{ col: number; row: number }> = [];
      let k = endKey;
      while (k !== startKey) {
        const [c, r] = k.split(',').map(Number);
        path.unshift({ col: c, row: r });
        k = parent.get(k)!;
      }
      return path;
    }

    for (const d of dirs) {
      const nc = curr.col + d.dc;
      const nr = curr.row + d.dr;
      const nk = key(nc, nr);
      if (visited.has(nk)) continue;
      if (!isWalkable(nc, nr, tiles)) continue;
      visited.add(nk);
      parent.set(nk, currKey);
      queue.push({ col: nc, row: nr });
    }
  }

  return [];
}
