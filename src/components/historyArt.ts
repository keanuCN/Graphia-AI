// Original vector plates. The timeline samples their ink into a shared particle field.
type Pen = CanvasRenderingContext2D;
const tau = Math.PI * 2;
export const plateWidth = 620,
  plateHeight = 400;
export function drawPlate(c: Pen, year: number) {
  // Blue and gold are encoded as separate channels rather than baked into the artwork.
  const line = (path: string, gold = false, width = 2) => {
    c.strokeStyle = gold ? 'red' : 'blue';
    c.lineWidth = width;
    c.stroke(new Path2D(path));
  };
  const dot = (x: number, y: number, r = 5, gold = true, solid = false) => {
    c.beginPath();
    c.arc(x, y, r, 0, tau);
    c.fillStyle = c.strokeStyle = gold ? 'red' : 'blue';
    c.lineWidth = 2.3;
    if (solid) c.fill();
    else c.stroke();
  };
  const box = (x: number, y: number, w: number, h: number, gold = false) =>
    line('M' + x + ' ' + y + 'h' + w + 'v' + h + 'h-' + w + 'z', gold);
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.translate(310, 200);
  switch (year) {
    case 1943: {
      // Recursive dendrites, central soma and a small myelinated axon.
      let seed = 1943;
      const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      function branch(x: number, y: number, a: number, len: number, depth: number) {
        const mid = a + (random() - 0.5) * 0.45;
        const ex = x + 1.28 * len * Math.cos(mid),
          ey = y + len * Math.sin(mid);
        const bend = (random() - 0.5) * len * 0.6;
        line(
          'M' + x + ' ' + y + 'Q' + ((x + ex) / 2 + bend) + ' ' + ((y + ey) / 2 - bend) + ' ' + ex + ' ' + ey,
          false,
          depth * 0.77,
        );
        if (depth > 1) {
          branch(ex, ey, mid - 0.24 - random() * 0.62, len * (0.54 + random() * 0.29), depth - 1);
          branch(ex, ey, mid + 0.2 + random() * 0.67, len * (0.51 + random() * 0.3), depth - 1);
        } else if (random() > 0.6) dot(ex, ey, 1 + random() * 2.5, true, true);
      }
      for (let j = 1; j < 11; j++) branch(-42, 0, (tau * j) / 11, 51 + random() * 21, 5);
      for (let j = 0; j < 13; j++) {
        c.save();
        c.translate(-42, 0);
        c.rotate((j * tau) / 13);
        line('M-14 -23 Q0 -43 40 -4 Q12 35 -14 18', false, 1.2);
        c.restore();
      }
      dot(-42, 0, 15);
      dot(-42, 0, 8, true, true);
      line('M-20 0 Q30 -15 78 9 T170 4 T253 -7', true, 3);
      for (let i = 0; i < 4; i++)
        line('M' + (27 + i * 49) + ' ' + [-4, 9, 14, 4][i] + 'l27 ' + [9, 8, -5, -10][i], false, 12);
      branch(240, -6, -0.5, 25, 3);
      branch(240, -6, 0.5, 26, 3);
      break;
    }
    case 1950:
      line('M-90 -65 C-95 -182 100 -186 100 -65 C100 8 0 -2 0 73', true, 14);
      dot(0, 123, 12, true, true);
      for (const s of [-1, 1]) {
        c.save();
        c.scale(s, 1);
        line(
          'M120 95 Q140 67 167 73 L165 43 Q133 46 142 21 L124 12 L144 -19 C142 -104 268 -85 232 -3 L215 36 L241 96 Z',
        );
        dot(162, 0, 4, true, true);
        c.restore();
      }
      break;
    case 1956:
      line('M-247 -72 L0 -157 L247 -72 Z M-211 -72 V-52 H211 V-72', true, 3);
      line('M-175 -85 L0 -143 L175 -85 Z');
      dot(0, -107, 15, true);
      for (let x = -178; x <= 180; x += 71) {
        box(x - 13, -40, 26, 142);
        box(x - 19, -52, 38, 12, true);
        box(x - 19, 102, 38, 11, true);
        line('M' + x + ' -35 V98');
      }
      for (let i = 0; i < 3; i++) box(-213 - i * 13, 113 + i * 12, 426 + i * 26, 12, i === 2);
      break;
    case 1958:
    case 1986: {
      const sizes = year === 1958 ? [5, 1, 2] : [4, 6, 4, 2];
      let previous: number[][] = [];
      sizes.forEach((n, k) => {
        const layer = Array.from({ length: n }, (_, i) => [
          -214 + (428 * k) / (sizes.length - 1),
          (i - (n - 1) / 2) * 54,
        ]);
        layer.forEach(([x, y], j) => {
          previous.forEach(([a, b], i) =>
            line('M' + a + ' ' + b + 'L' + x + ' ' + y, j === 0 && i === 0, 1.2),
          );
          dot(x, y, n === 1 ? 29 : 12, k === 1);
          dot(x, y, 5, k !== 1, true);
        });
        previous = layer;
      });
      if (year === 1986) line('M236 8 C297 179 -103 238 -220 138 l13 31 M-220 138 l35 2', true, 4);
      break;
    }
    case 1966:
      box(-200, -134, 400, 245);
      box(-180, -113, 360, 193);
      line('M-55 111L-66 139H66L55 111M-110 145 H110');
      line('M-137 -59 l29 23 -29 23 M-80 -15 H76 M-80 19 H-4 M18 19 H54', true, 6);
      break;
    case 1973:
      for (let k = 0; k < 6; k++) {
        c.rotate(tau / 6);
        line('M0 0 V-167 M-37 -141 L0 -107 L37 -141 M-57 -105 L0 -55 L57 -105', false, 4);
        line('M0 -70 L35 -20 L0 0 L-35 -20 Z', true);
        dot(0, -168, 4, true, true);
      }
      break;
    case 1997:
      line(
        'M-119 107 C-126 29 -3 2 -38 -63 Q-63 -25 -125 -14 L-150 -49 L-89 -109 L-83 -154 L-49 -128 Q129 -132 127 105 Z',
        false,
        5,
      );
      line(
        'M-42 -106 C24 -89 65 -39 54 69 M0 -115 C75 -82 99 -16 89 78 M-126 115H135 L147 143H-141Z',
        true,
        3,
      );
      dot(-75, -85, 6, true, true);
      break;
    case 2012:
      for (let k = 0; k < 5; k++) {
        const n = 116 - k * 14;
        c.save();
        c.translate(-202 + k * 101, 0);
        c.transform(0.54, -0.22, 0, 1, 0, 0);
        box(-n, -n, 2 * n, 2 * n, k === 4);
        for (let i = -n; i <= n; i += n / 3)
          line('M' + i + ' ' + -n + 'V' + n + 'M' + -n + ' ' + i + 'H' + n, false, 1);
        box(-n / 3, -n / 3, n * 0.67, n * 0.67, true);
        c.restore();
      }
      break;
    case 2016:
      for (let i = -4; i <= 4; i++) line('M' + i * 36 + ' -144 V144 M-144 ' + i * 36 + 'H144', false, 1.2);
      [
        [0, 0],
        [1, 1],
        [-2, 1],
        [-1, -1],
        [0, 2],
        [1, 0],
        [0, -1],
        [2, 1],
        [0, 1],
        [-1, 0],
        [-1, 1],
        [1, 2],
      ].forEach(([x, y], i) => dot(x * 36, y * 36, 14, i % 2 === 0, i % 2 === 0));
      break;
    case 2017:
      for (let k = -3; k <= 3; k++) {
        box(k * 69 - 25, 72, 50, 43, k === 1);
        line(
          'M69 72 Q' + (k * 34 + 35) + ' ' + (-295 + Math.abs(k) * 80) + ' ' + k * 69 + ' 72',
          k === -2 || k === 2,
          k === -2 ? 6 : 2,
        );
        for (let j = 0; j < 5; j++) dot(k * 69 - 17 + j * 8, 139, 2.5, j % 2 === 0, true);
      }
      break;
    case 2018:
      for (const s of [-1, 1]) {
        c.save();
        c.scale(s, 1);
        line('M0 135 Q104 77 220 101 V-114 Q101 -138 0 -75 Z M0 138 Q90 114 241 129 V-99 H222', false, 3);
        for (let i = 0; i < 7; i++) line('M22 ' + (-55 + i * 23) + ' q78 -37 170 -29', i % 3 === 0);
        c.restore();
      }
      break;
    case 2020:
      for (let i = 0; i < 3; i++) {
        const y = i * 93 - 95;
        box(-188, y - 28, 94, 56);
        line('M-58 ' + y + ' h114 l-16 -14 M56 ' + y + 'l-16 14', true, 3);
        if (i < 2) dot(139, y, 28, i === 0);
        else for (let j = 0; j < 3; j++) dot(117 + j * 22, y, 5, true, true);
      }
      break;
    case 2022:
      line('M-212 -117H112V30H-106L-165 73V30H-212Z', false, 4);
      line('M-55 47V96H93L148 144V96H208V-49H132', true, 4);
      for (let i = 0; i < 3; i++) dot(-105 + i * 55, -42, 10, true, true);
      break;
    case 2023:
      line('M-240 0 Q0 -236 240 0 Q0 236 -240 0 Z', false, 4);
      for (let i = 0; i < 64; i++) {
        c.rotate(tau / 64);
        line('M0 51 L4 ' + (74 + 12 * Math.sin(i * 5)), i % 4 === 0);
      }
      dot(0, 0, 93);
      dot(0, 0, 35, false);
      dot(14, -13, 10, true, true);
      break;
    case 2025:
      for (let i = -1; i <= 1; i++) {
        line(
          'M-220 0 C-140 0 -187 ' + i * 110 + ' -90 ' + i * 110 + ' S74 0 132 0',
          i === -1,
          i === -1 ? 4 : 2,
        );
        dot(-90, i * 110, 14, i === -1, true);
      }
      dot(-220, 0, 12);
      dot(175, 0, 44);
      line('M150 0 l18 18 32 -38', true, 5);
      break;
    default:
      for (let i = 0; i < 16; i++) {
        c.rotate(tau / 16);
        line('M0 -43 L25 -131 L0 -165 L-25 -131Z', i % 4 === 0);
        dot(0, -165, 7, i % 2 === 0, true);
      }
      dot(0, 0, 44);
      dot(0, 0, 22, false, true);
  }
  c.restore();
}
