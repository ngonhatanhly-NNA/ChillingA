export interface PixelSpriteDefinition {
  matrix: readonly string[];
  palette: Record<string, string>;
}

/**
 * Distinct 8x8 pixel-art matrices for all 10 Pocket Map creatures.
 */
export const CREATURE_PIXEL_SPRITES: Record<string, PixelSpriteDefinition> = {
  mam_xanh: {
    matrix: [
      '...GG...',
      '..GLLG..',
      '...TT...',
      '.BBBBBB.',
      'BBWBBWBB',
      'BBBBBBBB',
      '.BBSSBB.',
      '..B..B..',
    ],
    palette: {
      G: '#16a34a',
      L: '#86efac',
      T: '#22c55e',
      B: '#4ade80',
      W: '#0f172a',
      S: '#bbf7d0',
    },
  },
  giot_suong: {
    matrix: [
      '...HH...',
      '..HBBH..',
      '.BBBBBB.',
      'BBWBBWBB',
      'BBBBBBSB',
      'BBBBSSBB',
      '.BBBBBB.',
      '..BBBB..',
    ],
    palette: {
      H: '#bae6fd',
      B: '#38bdf8',
      W: '#0f172a',
      S: '#e0f2fe',
    },
  },
  dom_nang: {
    matrix: [
      '.F....F.',
      'FFOOOOFF',
      '.OOOOOO.',
      'OOWOOWOO',
      'OOYOOYOO',
      '.OOOOOO.',
      '..OYYO.F',
      '..O..OFF',
    ],
    palette: {
      F: '#facc15',
      O: '#fb923c',
      W: '#0f172a',
      Y: '#fef08a',
    },
  },
  cao_gio: {
    matrix: [
      'A......A',
      'AA....AA',
      '.AAAAAA.',
      'AAWAAWAA',
      'AAASSAAA',
      '.AAAAAA.',
      '..A..AAA',
      '..A..A..',
    ],
    palette: {
      A: '#6ee7b7',
      W: '#0f172a',
      S: '#ecfdf5',
    },
  },
  rua_reu: {
    matrix: [
      '..GGGG..',
      '.GMGGMG.',
      'GGGGGGGG',
      'LLBBBBLL',
      'LWBBBBBB',
      '.BBBBBB.',
      '.BB..BB.',
      '........',
    ],
    palette: {
      G: '#65a30d',
      M: '#bef264',
      L: '#84cc16',
      B: '#a3e635',
      W: '#0f172a',
    },
  },
  ho_ly_bang: {
    matrix: [
      'C......C',
      'CC....CC',
      '.CCCCCC.',
      'CCWCCWCC',
      'CCCSSCCC',
      '.CCCCCC.',
      '..CCCCSS',
      '..C..CSS',
    ],
    palette: {
      C: '#67e8f9',
      S: '#f0fdfa',
      W: '#0f172a',
    },
  },
  cu_rung: {
    matrix: [
      '.B....B.',
      'BBBBBBBB',
      'BBYWWYBB',
      'BBWWWWBB',
      '.BBSSBB.',
      'BBBBBBBB',
      '.BBBBBB.',
      '..Y..Y..',
    ],
    palette: {
      B: '#a16207',
      Y: '#facc15',
      W: '#fef3c7',
      S: '#fde68a',
    },
  },
  ech_sen: {
    matrix: [
      '.PP..PP.',
      '.GW..WG.',
      'GGGGGGGG',
      'GSSSSSSG',
      '.GGGGGG.',
      'GG....GG',
      'G......G',
      '........',
    ],
    palette: {
      P: '#f472b6',
      G: '#10b981',
      W: '#0f172a',
      S: '#d1fae5',
    },
  },
  sao_dem: {
    matrix: [
      '...YY...',
      '...YY...',
      '.YYYYYY.',
      'YYWYYWYY',
      '.YYYYYY.',
      '..YYYY..',
      '.YY..YY.',
      'Y......Y',
    ],
    palette: {
      Y: '#facc15',
      W: '#0f172a',
    },
  },
  lan_anh_trang: {
    matrix: [
      '..M..G..',
      '.MMGGMM.',
      '.PPPPPP.',
      'PPWPPWPP',
      'PPSSSSPP',
      '.PPPPPP.',
      '..PPPP.G',
      '..P..P..',
    ],
    palette: {
      M: '#e9d5ff',
      G: '#facc15',
      P: '#c084fc',
      W: '#0f172a',
      S: '#faf5ff',
    },
  },
};
