export function buildDeterministicQrMatrix(seedHex: string, size = 21): boolean[][] {
  const grid: boolean[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => false)
  );

  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        if (r0 + r < size && c0 + c < size) {
          grid[r0 + r][c0 + c] = isBorder || isCenter;
        }
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    grid[6][i] = i % 2 === 0;
    grid[i][6] = i % 2 === 0;
  }

  // Deterministic pseudo-random fill from verification hash
  const bytes: number[] = [];
  for (let i = 0; i < seedHex.length; i += 2) {
    const parsed = parseInt(seedHex.slice(i, i + 2), 16);
    bytes.push(Number.isNaN(parsed) ? 0x5a : parsed);
  }
  if (bytes.length === 0) bytes.push(0x3c, 0xa5, 0x99);

  let cursor = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= size - 8;
      const inBottomLeft = r >= size - 8 && c < 8;
      const isTiming = r === 6 || c === 6;
      if (inTopLeft || inTopRight || inBottomLeft || isTiming) continue;

      const byte = bytes[cursor % bytes.length];
      const bit = (byte >> (cursor % 8)) & 1;
      grid[r][c] = ((bit ^ ((r * 3 + c * 5) & 1)) & 1) === 1;
      cursor++;
    }
  }

  return grid;
}
