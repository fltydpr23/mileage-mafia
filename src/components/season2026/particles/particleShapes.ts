/**
 * High-Precision Ordered Halftone Dot-Matrix & Machined Ring-Lattice 3D Sculptures.
 * Instead of noisy random point clouds, shapes are rasterized onto a crisp hexagonal
 * halftone dot-matrix lattice (with 3D volumetric edge-distance relief) or ordered
 * geometric latitude/longitude rings—giving a Nothing OS / Linear / Buttermax finish.
 */

export type ParticleShapeId =
  | "ambient_nebula"
  | "india_map"
  | "marathon_runner"
  | "runner_stride"
  | "boat"
  | "track_oval"
  | "question_mark"
  | "sixty_nine"
  | "lightning_bolt"
  | "podium_crown"
  | "trophy"
  | "locomotive"
  | "mountain_peak"
  | "sun_metronome"
  | "bullseye"
  | "negative_split"
  | "rupee_coin"
  | "hibernation"
  | "crooked_crown"
  | "flatline"
  | "race_stream"
  | "standings_dust";

export type GeneratedPointCloud = {
  positions: Float32Array;
  meta: Float32Array; // [phase (0..1), role (0=lattice, 1=animated stream/spark), brightness]
  spinMode: "orbit" | "gentle" | "static" | "pendulum";
};

function createRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 34-point geographic contour of India in normalized [-1..1, -1..1] (North = +Y, South = -Y)
const INDIA_POLY: readonly [number, number][] = [
  [-0.14, 1.02],
  [0.08, 1.00],
  [0.16, 0.86],
  [0.04, 0.74],
  [0.14, 0.61],
  [0.32, 0.49],
  [0.48, 0.45],
  [0.54, 0.54],
  [0.62, 0.47],
  [0.82, 0.57],
  [0.92, 0.47],
  [0.80, 0.33],
  [0.72, 0.17],
  [0.64, 0.29],
  [0.52, 0.27],
  [0.46, 0.11],
  [0.32, -0.04],
  [0.18, -0.22],
  [0.10, -0.48],
  [0.04, -0.76],
  [-0.04, -1.00],
  [-0.13, -0.80],
  [-0.22, -0.51],
  [-0.32, -0.18],
  [-0.36, 0.06],
  [-0.54, 0.02],
  [-0.64, 0.14],
  [-0.48, 0.24],
  [-0.68, 0.30],
  [-0.56, 0.42],
  [-0.42, 0.46],
  [-0.38, 0.66],
  [-0.24, 0.83],
  [-0.22, 0.95],
];

const K2K_SPINE: readonly [number, number][] = [
  [-0.06, 0.96],
  [-0.08, 0.66],
  [-0.09, 0.36],
  [-0.10, 0.05],
  [-0.11, -0.28],
  [-0.09, -0.63],
  [-0.04, -0.98],
];

function samplePolyline(
  pts: readonly [number, number][],
  t: number
): [number, number] {
  const segs = pts.length - 1;
  const scaled = Math.max(0, Math.min(0.99999, t)) * segs;
  const idx = Math.floor(scaled);
  const f = scaled - idx;
  const a = pts[idx];
  const b = pts[idx + 1];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
}

type HalftoneDot = {
  x: number; // -1..1
  y: number; // -1..1
  isEdge: boolean;
  relief: number; // 0..1
};

/**
 * Rasterizes crisp 2D vector art / typography on an offscreen HTML5 canvas
 * into an ordered hexagonal halftone dot-matrix lattice with 3D relief depth!
 */
function sampleCanvasHalftone(
  draw: (ctx: CanvasRenderingContext2D, size: number) => void,
  gridCols = 56
): HalftoneDot[] {
  if (typeof document === "undefined") return [];
  const size = 256;
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  if (!ctx) return [];

  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#ffffff";
  draw(ctx, size);

  const img = ctx.getImageData(0, 0, size, size).data;
  const alphaAt = (px: number, py: number): number => {
    const ix = Math.max(0, Math.min(size - 1, Math.round(px)));
    const iy = Math.max(0, Math.min(size - 1, Math.round(py)));
    return img[(iy * size + ix) * 4 + 3];
  };

  const dots: HalftoneDot[] = [];
  const stepX = size / gridCols;
  const stepY = stepX * 0.866; // True equilateral hexagonal dot-matrix packing!
  const rows = Math.floor(size / stepY);

  for (let r = 0; r < rows; r++) {
    const py = (r + 0.5) * stepY;
    const rowOffset = (r % 2) * (stepX * 0.5);
    for (let col = 0; col < gridCols; col++) {
      const px = (col + 0.5) * stepX + rowOffset;
      if (px >= size - 2) continue;
      const a = alphaAt(px, py);
      if (a > 96) {
        // Check 4 neighbors to detect crisp silhouette rim vs deeper 3D interior
        const n1 = alphaAt(px - stepX, py) > 96;
        const n2 = alphaAt(px + stepX, py) > 96;
        const n3 = alphaAt(px, py - stepY) > 96;
        const n4 = alphaAt(px, py + stepY) > 96;
        const isEdge = !(n1 && n2 && n3 && n4);

        const nFar =
          alphaAt(px - stepX * 2, py) > 96 &&
          alphaAt(px + stepX * 2, py) > 96 &&
          alphaAt(px, py - stepY * 2) > 96 &&
          alphaAt(px, py + stepY * 2) > 96;

        const nx = (px / size) * 2 - 1;
        const ny = 1 - (py / size) * 2; // +Y up
        dots.push({
          x: nx,
          y: ny,
          isEdge,
          relief: isEdge ? 0.15 : nFar ? 1.0 : 0.58,
        });
      }
    }
  }
  return dots;
}

/**
 * Populates a full `count`-particle 3D volumetric double-shell sculpture from ordered halftone dots,
 * reserving `sparkQuota` particles for ambient/dynamic motion.
 */
function fillFromHalftone(
  dots: HalftoneDot[],
  count: number,
  thickness: number,
  scaleXY: number,
  rand: () => number,
  setPt: (
    i: number,
    x: number,
    y: number,
    z: number,
    role: number,
    bright: number
  ) => void,
  startIdx = 0
) {
  if (dots.length === 0) {
    for (let i = startIdx; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      setPt(i, Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0, 0, 0.8);
    }
    return;
  }

  const remaining = count - startIdx;
  for (let k = 0; k < remaining; k++) {
    const i = startIdx + k;
    const d = dots[k % dots.length];
    // First pass = front relief face (+z), second pass = rear relief face (-z) for true 3D thickness!
    const pass = Math.floor(k / dots.length);
    const side = pass % 2 === 0 ? 1 : -1;
    const z = d.isEdge
      ? (pass % 2 === 0 ? 0.25 : -0.25) * thickness
      : side * d.relief * thickness;
    const bright = d.isEdge ? 1.0 : pass === 0 ? 0.82 : 0.52;
    setPt(i, d.x * scaleXY, d.y * scaleXY, z, 0, bright);
  }
}

const cache = new Map<string, GeneratedPointCloud>();

export function getParticleShape(
  shapeId: ParticleShapeId,
  count: number
): GeneratedPointCloud {
  const key = `${shapeId}:${count}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const positions = new Float32Array(count * 3);
  const meta = new Float32Array(count * 3);
  const rand = createRng(shapeId.length * 7919 + count * 31);

  let spinMode: GeneratedPointCloud["spinMode"] = "gentle";

  const setPt = (
    i: number,
    x: number,
    y: number,
    z: number,
    role = 0,
    bright = 0.85
  ) => {
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    meta[i * 3] = rand();
    meta[i * 3 + 1] = role;
    meta[i * 3 + 2] = bright;
  };

  switch (shapeId) {
    case "ambient_nebula": {
      spinMode = "orbit";
      // Ordered Fibonacci Sphere Shell — machined planetary constellation!
      const goldenAngle = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < count; i++) {
        const y = 1 - (i / (count - 1)) * 2;
        const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = goldenAngle * i;
        const r = 0.88;
        setPt(
          i,
          Math.cos(theta) * radiusAtY * r,
          y * r,
          Math.sin(theta) * radiusAtY * r,
          0,
          0.55 + 0.45 * Math.abs(y)
        );
      }
      break;
    }

    case "india_map": {
      spinMode = "gentle";
      // Animated Kashmir -> Kanyakumari comet stream + Ordered Hexagonal Dot-Matrix India Map!
      const cometQuota = Math.floor(count * 0.11);
      for (let i = 0; i < cometQuota; i++) {
        const t = i / cometQuota;
        const [sx, sy] = samplePolyline(K2K_SPINE, t);
        setPt(i, sx * 0.86, sy * 0.86, 0.14, 1, 1.0);
      }

      const dots = sampleCanvasHalftone((ctx, s) => {
        ctx.beginPath();
        INDIA_POLY.forEach(([nx, ny], idx) => {
          const px = ((nx + 1) * 0.5) * s;
          const py = ((1 - ny) * 0.5) * s;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.fill();
      }, 60);

      fillFromHalftone(dots, count, 0.11, 0.88, rand, setPt, cometQuota);
      break;
    }

    case "marathon_runner": {
      spinMode = "gentle";
      // Crisp Winged Running Shoe Profile in Ordered Halftone Relief + Speed Sparks!
      const sparks = Math.floor(count * 0.12);
      for (let i = 0; i < sparks; i++) {
        setPt(i, -1.05 + rand() * 0.75, -0.35 + rand() * 0.65, (rand() - 0.5) * 0.18, 1, 0.95);
      }

      const dots = sampleCanvasHalftone((ctx, s) => {
        // Sleek modern carbon-plate racing shoe + swept wing
        ctx.beginPath();
        ctx.moveTo(s * 0.16, s * 0.66); // Heel midsole bottom
        ctx.quadraticCurveTo(s * 0.52, s * 0.70, s * 0.88, s * 0.60); // Rockered carbon forefoot!
        ctx.quadraticCurveTo(s * 0.92, s * 0.53, s * 0.83, s * 0.49); // Toe bumper
        ctx.quadraticCurveTo(s * 0.64, s * 0.45, s * 0.50, s * 0.33); // Tongue / laces instep
        ctx.lineTo(s * 0.42, s * 0.36);
        ctx.quadraticCurveTo(s * 0.34, s * 0.46, s * 0.22, s * 0.40); // Ankle collar
        ctx.quadraticCurveTo(s * 0.14, s * 0.48, s * 0.16, s * 0.66);
        ctx.closePath();
        ctx.fill();

        // Swept Hermes speed wing rising from heel
        ctx.beginPath();
        ctx.moveTo(s * 0.26, s * 0.44);
        ctx.quadraticCurveTo(s * 0.10, s * 0.22, s * 0.08, s * 0.18);
        ctx.quadraticCurveTo(s * 0.28, s * 0.22, s * 0.42, s * 0.33);
        ctx.closePath();
        ctx.fill();
      }, 58);

      fillFromHalftone(dots, count, 0.15, 0.95, rand, setPt, sparks);
      break;
    }

    case "track_oval": {
      spinMode = "gentle";
      // Strictly Ordered 5-Ring 3D Tilted 400m Olympic Track Oval (zero random jitter!)
      const sparks = Math.floor(count * 0.12);
      const trackDots = count - sparks;
      const lanes = 5;
      const dotsPerLane = Math.floor(trackDots / lanes);

      for (let i = 0; i < count; i++) {
        const isSpark = i < sparks;
        const lane = isSpark ? i % 4 : Math.min(lanes - 1, Math.floor((i - sparks) / dotsPerLane));
        const u = isSpark
          ? (i / sparks)
          : ((i - sparks) % dotsPerLane) / dotsPerLane;

        const laneOffset = lane * 0.072;
        const straightHalf = 0.48;
        const turnR = 0.30 + laneOffset;
        const perim = 4 * straightHalf + 2 * Math.PI * turnR;
        const d = u * perim;

        let tx = 0;
        let tz = 0;
        const s1 = 2 * straightHalf;
        const c1 = s1 + Math.PI * turnR;
        const s2 = c1 + 2 * straightHalf;

        if (d < s1) {
          tx = -straightHalf + d;
          tz = turnR;
        } else if (d < c1) {
          const a = ((d - s1) / (Math.PI * turnR)) * Math.PI;
          tx = straightHalf + Math.sin(a) * turnR;
          tz = Math.cos(a) * turnR;
        } else if (d < s2) {
          tx = straightHalf - (d - c1);
          tz = -turnR;
        } else {
          const a = ((d - s2) / (Math.PI * turnR)) * Math.PI;
          tx = -straightHalf - Math.sin(a) * turnR;
          tz = -Math.cos(a) * turnR;
        }

        const tilt = 0.86;
        const y = tz * Math.sin(tilt) + (isSpark ? 0.025 : 0);
        const z = tz * Math.cos(tilt);
        setPt(i, tx, y, z, isSpark ? 1 : 0, isSpark ? 1.0 : lane === 0 || lane === 4 ? 0.94 : 0.68);
      }
      break;
    }

    case "question_mark": {
      spinMode = "orbit";
      const dots = sampleCanvasHalftone((ctx, s) => {
        ctx.font = `700 ${Math.round(s * 0.82)}px Georgia, serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("?", s * 0.5, s * 0.53);
      }, 52);
      fillFromHalftone(dots, count, 0.16, 0.92, rand, setPt);
      break;
    }

    case "sixty_nine": {
      spinMode = "gentle";
      const dots = sampleCanvasHalftone((ctx, s) => {
        ctx.font = `700 ${Math.round(s * 0.64)}px system-ui, -apple-system, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("69", s * 0.5, s * 0.53);
      }, 56);
      fillFromHalftone(dots, count, 0.15, 0.95, rand, setPt);
      break;
    }

    case "lightning_bolt": {
      spinMode = "gentle";
      // Crisp 3D halftone lightning bolt + electric surge sparks around the edges
      const sparks = Math.floor(count * 0.14);
      for (let i = 0; i < sparks; i++) {
        const ang = rand() * Math.PI * 2;
        const rad = 0.56 + rand() * 0.34;
        setPt(
          i,
          Math.cos(ang) * rad * 0.72,
          Math.sin(ang) * rad * 0.92,
          (rand() - 0.5) * 0.42,
          1,
          0.78 + rand() * 0.22
        );
      }

      const dots = sampleCanvasHalftone((ctx, s) => {
        ctx.beginPath();
        ctx.moveTo(s * 0.59, s * 0.08);
        ctx.lineTo(s * 0.22, s * 0.54);
        ctx.lineTo(s * 0.48, s * 0.54);
        ctx.lineTo(s * 0.39, s * 0.93);
        ctx.lineTo(s * 0.78, s * 0.43);
        ctx.lineTo(s * 0.52, s * 0.43);
        ctx.closePath();
        ctx.fill();
      }, 54);
      fillFromHalftone(dots, count - sparks, 0.16, 0.96, rand, (idx, x, y, z, r, b) =>
        setPt(sparks + idx, x, y, z, r, b)
      );
      break;
    }

    case "podium_crown":
    case "crooked_crown": {
      spinMode = "gentle";
      const isCrooked = shapeId === "crooked_crown";
      const sparks = isCrooked ? Math.floor(count * 0.12) : 0;
      for (let i = 0; i < sparks; i++) {
        setPt(i, (rand() - 0.5) * 1.2, -0.85 + rand() * 0.7, (rand() - 0.5) * 0.3, 1, 0.95);
      }

      const dots = sampleCanvasHalftone((ctx, s) => {
        ctx.save();
        if (isCrooked) {
          ctx.translate(s * 0.5, s * 0.5);
          ctx.rotate(-0.38);
          ctx.translate(-s * 0.5, -s * 0.5);
        }
        // Classic crisp 3-peak championship crown + base band
        ctx.beginPath();
        ctx.moveTo(s * 0.16, s * 0.72);
        ctx.lineTo(s * 0.12, s * 0.32);
        ctx.lineTo(s * 0.32, s * 0.50);
        ctx.lineTo(s * 0.50, s * 0.20);
        ctx.lineTo(s * 0.68, s * 0.50);
        ctx.lineTo(s * 0.88, s * 0.32);
        ctx.lineTo(s * 0.84, s * 0.72);
        ctx.closePath();
        ctx.fill();

        // Jewel spheres at the 3 spire tips
        [
          [0.12, 0.25],
          [0.50, 0.13],
          [0.88, 0.25],
        ].forEach(([jx, jy]) => {
          ctx.beginPath();
          ctx.arc(s * jx, s * jy, s * 0.042, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      }, 56);

      fillFromHalftone(dots, count, 0.15, 0.92, rand, setPt, sparks);
      break;
    }

    case "trophy": {
      spinMode = "orbit";
      // Ordered Machined Latitude/Longitude Ring-Lattice 3D Trophy Chalice!
      const sparkles = Math.floor(count * 0.10);
      const handles = Math.floor(count * 0.18);
      let idx = 0;

      for (let i = 0; i < sparkles; i++, idx++) {
        const a = (i / sparkles) * Math.PI * 2;
        const r = 0.08 + (i % 5) * 0.06;
        setPt(idx, Math.cos(a) * r, 0.58 + (i % 7) * 0.06, Math.sin(a) * r, 1, 1.0);
      }

      // Clean ordered twin handles
      for (let i = 0; i < handles; i++, idx++) {
        const side = i % 2 === 0 ? 1 : -1;
        const ring = i % 3;
        const t = Math.floor(i / 6) / Math.max(1, Math.floor(handles / 6));
        const a = -0.44 * Math.PI + t * 0.92 * Math.PI;
        const hx = side * (0.34 + Math.cos(a) * 0.25);
        const hy = 0.20 + Math.sin(a) * 0.27;
        const hz = (ring - 1) * 0.025;
        setPt(idx, hx, hy, hz, 0, 0.95);
      }

      // 38 crisp horizontal lathe rings from plinth base (-0.80) to chalice lip (+0.52)
      const bodyDots = count - idx;
      const numRings = 38;
      const dotsPerRing = Math.max(8, Math.floor(bodyDots / numRings));
      for (let rIdx = 0; rIdx < numRings && idx < count; rIdx++) {
        const v = rIdx / (numRings - 1);
        const y = -0.80 + v * 1.32;
        let rad = 0.1;
        if (y < -0.66) rad = 0.38;
        else if (y < -0.56) rad = 0.27;
        else if (y < -0.18) rad = 0.082 + 0.045 * Math.exp(-Math.pow((y + 0.38) * 10, 2));
        else {
          const u = (y + 0.18) / 0.70;
          rad = 0.10 + 0.33 * Math.pow(u, 0.58);
          if (u > 0.94) rad += 0.025;
        }
        const ringN = rIdx === numRings - 1 ? count - idx : Math.min(dotsPerRing, count - idx);
        const phaseShift = (rIdx % 2) * (Math.PI / ringN);
        for (let k = 0; k < ringN; k++) {
          const ang = (k / ringN) * Math.PI * 2 + phaseShift;
          setPt(
            idx++,
            Math.cos(ang) * rad,
            y,
            Math.sin(ang) * rad,
            0,
            rIdx >= numRings - 2 || rIdx <= 2 ? 1.0 : 0.80
          );
        }
      }
      break;
    }

    case "locomotive": {
      spinMode = "gentle";
      // Sleek Shinkansen Bullet-Train Silhouette in Ordered Hexagonal Halftone + Speed Slipstream!
      const slipstream = Math.floor(count * 0.16);
      for (let i = 0; i < slipstream; i++) {
        setPt(i, -1.2 + rand() * 2.3, -0.36 + (i % 7) * 0.11, (rand() - 0.5) * 0.25, 1, 0.95);
      }

      const dots = sampleCanvasHalftone((ctx, s) => {
        // Bullet train body pointing right
        ctx.beginPath();
        ctx.moveTo(s * 0.06, s * 0.62);
        ctx.lineTo(s * 0.94, s * 0.62); // Nose tip!
        ctx.quadraticCurveTo(s * 0.84, s * 0.40, s * 0.56, s * 0.36); // Swept aerodynamic nose
        ctx.lineTo(s * 0.06, s * 0.36);
        ctx.closePath();
        ctx.fill();

        // Cut out sleek cockpit & passenger window band for crisp architectural detail!
        ctx.globalCompositeOperation = "destination-out";
        ctx.beginPath();
        ctx.moveTo(s * 0.58, s * 0.42);
        ctx.quadraticCurveTo(s * 0.74, s * 0.44, s * 0.80, s * 0.51);
        ctx.lineTo(s * 0.58, s * 0.51);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(s * 0.12, s * 0.43, s * 0.38, s * 0.075);

        // Rail line below
        ctx.globalCompositeOperation = "source-over";
        ctx.fillRect(s * 0.04, s * 0.70, s * 0.92, s * 0.032);
      }, 62);

      fillFromHalftone(dots, count, 0.16, 1.02, rand, setPt, slipstream);
      break;
    }

    case "mountain_peak": {
      spinMode = "gentle";
      // Ordered Topographic Contour Ridge Rings (clean architectural laser-scan mountain!)
      const numContours = 24;
      const dotsPerContour = Math.floor(count / numContours);
      let idx = 0;
      for (let c = 0; c < numContours; c++) {
        const u = c / (numContours - 1); // 0 (summit) -> 1 (base)
        const y = 0.68 - u * 1.24;
        const baseR = 0.04 + u * 0.92;
        const n = c === numContours - 1 ? count - idx : dotsPerContour;
        for (let k = 0; k < n && idx < count; k++) {
          const a = (k / n) * Math.PI * 2;
          // Sculpted 4-ridge alpine peak cross-section
          const ridgeMod = 1 + 0.22 * Math.cos(a * 3) + 0.12 * Math.sin(a * 2);
          const rx = Math.cos(a) * baseR * ridgeMod;
          const rz = Math.sin(a) * baseR * 0.68 * ridgeMod;
          setPt(idx++, rx, y, rz, c <= 2 ? 1 : 0, 1.0 - u * 0.42);
        }
      }
      break;
    }

    case "sun_metronome": {
      spinMode = "pendulum";
      // Ordered Radial Sunburst + Crisp Metronome A-Frame + Real-Time Sweeping Pendulum!
      const pendulumQuota = Math.floor(count * 0.20);
      let idx = 0;

      // Sweeping pendulum rod + weight disc (role = 1)
      for (let i = 0; i < pendulumQuota; i++, idx++) {
        const t = i / pendulumQuota;
        const y = -0.54 + t * 1.16;
        const isWeight = Math.abs(t - 0.68) < 0.08;
        const x = isWeight ? ((i % 9) - 4) * 0.025 : ((i % 3) - 1) * 0.012;
        setPt(idx, x, y, 0.12, 1, 1.0);
      }

      const dots = sampleCanvasHalftone((ctx, s) => {
        ctx.lineWidth = s * 0.042;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        // Tapered Metronome A-frame triangle
        ctx.beginPath();
        ctx.moveTo(s * 0.26, s * 0.82);
        ctx.lineTo(s * 0.45, s * 0.18);
        ctx.lineTo(s * 0.55, s * 0.18);
        ctx.lineTo(s * 0.74, s * 0.82);
        ctx.closePath();
        ctx.stroke();

        // Base plinth bar
        ctx.fillRect(s * 0.22, s * 0.78, s * 0.56, s * 0.07);

        // Outer sunburst rays
        for (let r = 0; r < 16; r++) {
          const a = (r / 16) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(s * (0.5 + Math.cos(a) * 0.37), s * (0.5 + Math.sin(a) * 0.37));
          ctx.lineTo(s * (0.5 + Math.cos(a) * 0.46), s * (0.5 + Math.sin(a) * 0.46));
          ctx.lineWidth = s * 0.022;
          ctx.stroke();
        }
      }, 56);

      fillFromHalftone(dots, count, 0.12, 0.92, rand, setPt, idx);
      break;
    }

    case "bullseye": {
      spinMode = "gentle";
      // Strictly Ordered Concentric Target Rings + Crosshair Lines!
      const radii = [0.08, 0.26, 0.46, 0.68, 0.90];
      const crossQuota = Math.floor(count * 0.16);
      let idx = 0;

      for (let i = 0; i < crossQuota; i++, idx++) {
        const t = (i / crossQuota) * 2.0 - 1.0;
        if (i % 2 === 0) setPt(idx, t * 1.02, 0, 0.04, 1, 0.95);
        else setPt(idx, 0, t * 1.02, 0.04, 1, 0.95);
      }

      const ringTotal = count - idx;
      for (let r = 0; r < radii.length; r++) {
        const rad = radii[r];
        const share =
          r === radii.length - 1
            ? count - idx
            : Math.floor((ringTotal * (r + 1.5)) / 17.5);
        for (let k = 0; k < share && idx < count; k++) {
          const a = (k / share) * Math.PI * 2;
          const z = (k % 2 === 0 ? 1 : -1) * 0.04;
          setPt(idx++, Math.cos(a) * rad, Math.sin(a) * rad, z, r === 0 ? 1 : 0, r === 0 ? 1.0 : 0.88);
        }
      }
      break;
    }

    case "negative_split": {
      spinMode = "gentle";
      const dots = sampleCanvasHalftone((ctx, s) => {
        ctx.strokeStyle = "#ffffff";
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        // Crisp L-shaped chart axes
        ctx.lineWidth = s * 0.055;
        ctx.beginPath();
        ctx.moveTo(s * 0.14, s * 0.16);
        ctx.lineTo(s * 0.14, s * 0.84);
        ctx.lineTo(s * 0.86, s * 0.84);
        ctx.stroke();

        // Bold zig-zag upward stock trend line
        ctx.lineWidth = s * 0.085;
        ctx.beginPath();
        ctx.moveTo(s * 0.22, s * 0.70);
        ctx.lineTo(s * 0.39, s * 0.50);
        ctx.lineTo(s * 0.53, s * 0.60);
        ctx.lineTo(s * 0.80, s * 0.24);
        ctx.stroke();

        // Crisp arrowhead pointing up-right
        ctx.lineWidth = s * 0.075;
        ctx.beginPath();
        ctx.moveTo(s * 0.63, s * 0.24);
        ctx.lineTo(s * 0.80, s * 0.24);
        ctx.lineTo(s * 0.80, s * 0.41);
        ctx.stroke();
      }, 56);
      const total = Math.max(1, dots.length);
      let idx = 0;
      for (let i = 0; i < count; i++) {
        const d = dots[i % total];
        const z = ((i % 3) - 1) * 0.05;
        setPt(idx++, d.x * 1.15, d.y * 1.15, z, d.y > 0.15 ? 1 : 0, 0.7 + 0.3 * Math.max(0, d.x + 0.5));
      }
      break;
    }

    case "rupee_coin": {
      spinMode = "orbit";
      const dots = sampleCanvasHalftone((ctx, s) => {
        // Outer & inner coin bezel rings
        ctx.lineWidth = s * 0.055;
        ctx.beginPath();
        ctx.arc(s * 0.5, s * 0.5, s * 0.42, 0, Math.PI * 2);
        ctx.stroke();

        ctx.font = `700 ${Math.round(s * 0.50)}px system-ui, -apple-system, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("₹", s * 0.5, s * 0.53);
      }, 56);

      fillFromHalftone(dots, count, 0.14, 0.90, rand, setPt);
      break;
    }

    case "hibernation": {
      spinMode = "gentle";
      const dots = sampleCanvasHalftone((ctx, s) => {
        // Crisp crescent moon
        ctx.beginPath();
        ctx.arc(s * 0.44, s * 0.54, s * 0.34, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalCompositeOperation = "destination-out";
        ctx.beginPath();
        ctx.arc(s * 0.58, s * 0.42, s * 0.30, 0, Math.PI * 2);
        ctx.fill();

        // Crisp ascending "Z z" glyphs
        ctx.globalCompositeOperation = "source-over";
        ctx.font = `700 ${Math.round(s * 0.20)}px Georgia, serif`;
        ctx.fillText("Z", s * 0.64, s * 0.38);
        ctx.font = `700 ${Math.round(s * 0.14)}px Georgia, serif`;
        ctx.fillText("z", s * 0.79, s * 0.22);
      }, 56);

      fillFromHalftone(dots, count, 0.13, 0.92, rand, setPt);
      break;
    }

    case "runner_stride": {
      spinMode = "gentle";
      // Dynamic mid-stride runner silhouette on an ordered halftone lattice
      const dots = sampleCanvasHalftone((ctx, s) => {
        ctx.fillStyle = "#fff";
        ctx.strokeStyle = "#fff";
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        // Speed / momentum trail strokes behind the runner
        ctx.lineWidth = s * 0.024;
        const trails: [number, number, number][] = [
          [0.10, 0.28, 0.24],
          [0.06, 0.42, 0.28],
          [0.12, 0.56, 0.26],
          [0.08, 0.70, 0.22],
        ];
        for (const [x1, y, x2] of trails) {
          ctx.beginPath();
          ctx.moveTo(s * x1, s * y);
          ctx.lineTo(s * x2, s * y);
          ctx.stroke();
        }

        // Head
        ctx.beginPath();
        ctx.arc(s * 0.62, s * 0.19, s * 0.075, 0, Math.PI * 2);
        ctx.fill();

        // Forward-leaning athletic torso
        ctx.lineWidth = s * 0.105;
        ctx.beginPath();
        ctx.moveTo(s * 0.57, s * 0.30);
        ctx.lineTo(s * 0.44, s * 0.54);
        ctx.stroke();

        // Front arm (bent, driving forward)
        ctx.lineWidth = s * 0.062;
        ctx.beginPath();
        ctx.moveTo(s * 0.55, s * 0.33);
        ctx.lineTo(s * 0.68, s * 0.42);
        ctx.lineTo(s * 0.79, s * 0.34);
        ctx.stroke();

        // Back arm (swung behind torso)
        ctx.beginPath();
        ctx.moveTo(s * 0.53, s * 0.33);
        ctx.lineTo(s * 0.38, s * 0.38);
        ctx.lineTo(s * 0.28, s * 0.48);
        ctx.stroke();

        // Front leg (high knee drive)
        ctx.lineWidth = s * 0.078;
        ctx.beginPath();
        ctx.moveTo(s * 0.46, s * 0.54);
        ctx.lineTo(s * 0.65, s * 0.60);
        ctx.lineTo(s * 0.61, s * 0.81);
        ctx.stroke();

        // Back leg (full push-off extension)
        ctx.beginPath();
        ctx.moveTo(s * 0.43, s * 0.54);
        ctx.lineTo(s * 0.29, s * 0.68);
        ctx.lineTo(s * 0.17, s * 0.82);
        ctx.stroke();

        // Subtle stride ground arc
        ctx.lineWidth = s * 0.022;
        ctx.beginPath();
        ctx.moveTo(s * 0.12, s * 0.88);
        ctx.lineTo(s * 0.78, s * 0.88);
        ctx.stroke();
      }, 64);

      fillFromHalftone(dots, count, 0.11, 0.92, rand, setPt);
      break;
    }

    case "boat": {
      spinMode = "gentle";
      // Bold, iconic racing / crew boat silhouette with sails & water wake
      const dots = sampleCanvasHalftone((ctx, s) => {
        ctx.fillStyle = "#fff";
        ctx.strokeStyle = "#fff";
        ctx.lineCap = "round";
        ctx.lineJoin = "round";

        // Hull (sleek tapered boat body)
        ctx.beginPath();
        ctx.moveTo(s * 0.12, s * 0.62);
        ctx.lineTo(s * 0.90, s * 0.62);
        ctx.lineTo(s * 0.78, s * 0.77);
        ctx.lineTo(s * 0.22, s * 0.77);
        ctx.closePath();
        ctx.fill();

        // Main mast
        ctx.lineWidth = s * 0.036;
        ctx.beginPath();
        ctx.moveTo(s * 0.48, s * 0.62);
        ctx.lineTo(s * 0.48, s * 0.12);
        ctx.stroke();

        // Large main sail (left triangular sweep)
        ctx.beginPath();
        ctx.moveTo(s * 0.45, s * 0.14);
        ctx.lineTo(s * 0.45, s * 0.56);
        ctx.lineTo(s * 0.18, s * 0.56);
        ctx.closePath();
        ctx.fill();

        // Front jib sail (right triangular sweep)
        ctx.beginPath();
        ctx.moveTo(s * 0.52, s * 0.20);
        ctx.lineTo(s * 0.52, s * 0.56);
        ctx.lineTo(s * 0.80, s * 0.56);
        ctx.closePath();
        ctx.fill();

        // Clean waterline wave
        ctx.lineWidth = s * 0.028;
        ctx.beginPath();
        ctx.moveTo(s * 0.10, s * 0.84);
        ctx.quadraticCurveTo(s * 0.30, s * 0.80, s * 0.50, s * 0.84);
        ctx.quadraticCurveTo(s * 0.70, s * 0.88, s * 0.90, s * 0.84);
        ctx.stroke();
      }, 64);

      fillFromHalftone(dots, count, 0.11, 0.95, rand, setPt);
      break;
    }

    case "flatline": {
      spinMode = "gentle";
      // Ordered Multi-Row ECG Oscilloscope Trace (1 lazy blip -> flatline!)
      const cols = Math.floor(count / 5);
      let idx = 0;
      for (let c = 0; c < cols && idx < count; c++) {
        const u = c / Math.max(1, cols - 1);
        const x = -1.06 + u * 2.12;
        let y = 0;
        if (x > -0.66 && x < -0.56) {
          y = 0.12 * Math.sin(((x + 0.66) / 0.10) * Math.PI);
        } else if (x >= -0.56 && x < -0.42) {
          const s = (x + 0.56) / 0.14;
          y = s < 0.35 ? (s / 0.35) * 0.72 : s < 0.7 ? 0.72 - ((s - 0.35) / 0.35) * 1.05 : -0.33 + ((s - 0.7) / 0.3) * 0.33;
        }
        for (let r = 0; r < 5 && idx < count; r++) {
          const z = (r - 2) * 0.04;
          setPt(idx++, x, y, z, Math.abs(x + 0.5) < 0.08 ? 1 : 0, r === 2 ? 1.0 : 0.68);
        }
      }
      while (idx < count) setPt(idx++, 1.06, 0, 0, 0, 0.8);
      break;
    }

    case "race_stream": {
      spinMode = "static";
      for (let i = 0; i < count; i++) {
        setPt(
          i,
          (rand() - 0.5) * 2.6,
          (rand() - 0.5) * 1.9,
          (rand() - 0.5) * 0.9,
          1,
          0.35 + 0.55 * rand()
        );
      }
      break;
    }

    case "standings_dust":
    default: {
      spinMode = "gentle";
      for (let i = 0; i < count; i++) {
        setPt(
          i,
          (rand() - 0.5) * 2.5,
          0.18 + (rand() - 0.35) * 1.7,
          (rand() - 0.5) * 1.2,
          0,
          0.28 + 0.48 * rand()
        );
      }
      break;
    }
  }

  const out: GeneratedPointCloud = { positions, meta, spinMode };
  cache.set(key, out);
  return out;
}
