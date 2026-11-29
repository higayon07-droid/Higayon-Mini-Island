// Biblical Regions / Islands from the Time of Jesus + Stone & Cedar Causeway Bridges.
// Shared geometry/margin helpers ensure terrain mesh, ocean shader, walk physics,
// villager clamping, and camera region navigation stay 100% aligned.

import * as THREE from "three";
import { PALETTE, Vox, buildVoxelMesh, mergeVoxelMeshInstances } from "./vox.js";

export const MAIN_ISLAND_HALF_EXTENT = 163.5;
export const MAIN_ISLAND_SUPERELLIPSE_EXP = 3.1;

export const BIBLICAL_REGIONS = Object.freeze([
  Object.freeze({
    id: "yudea",
    name: "Yerusalem & Yudea",
    shortLabel: "Yerusalem",
    subtitle: "Bait Suci Salomo, Kota Daud & Bukit Zaitun",
    cx: 0,
    cz: 0,
    rx: MAIN_ISLAND_HALF_EXTENT,
    rz: MAIN_ISLAND_HALF_EXTENT,
    exp: MAIN_ISLAND_SUPERELLIPSE_EXP,
    warpPhase: 0,
    focusX: 0,
    focusZ: -6,
    focusZoom: 0.96,
    walkX: 2.4,
    walkZ: -15.5,
    walkYaw: 0,
  }),
  Object.freeze({
    id: "galilea",
    name: "Galilea & Kapernaum",
    shortLabel: "Galilea",
    subtitle: "Danau Galilea, Sinagoga Kapernaum & Bukit Sabda Bahagia",
    cx: 258,
    cz: 0,
    rx: 60,
    rz: 64,
    exp: 2.8,
    warpPhase: 1.1,
    focusX: 258,
    focusZ: 0,
    focusZoom: 1.02,
    walkX: 212,
    walkZ: 0,
    walkYaw: -Math.PI / 2,
  }),
  Object.freeze({
    id: "samaria",
    name: "Nazaret & Samaria",
    shortLabel: "Nazaret & Samaria",
    subtitle: "Bengkel Tukang Kayu Nazaret, Sumur Yakub & Penginapan Samaria",
    cx: 0,
    cz: -258,
    rx: 64,
    rz: 60,
    exp: 2.8,
    warpPhase: 2.3,
    focusX: 0,
    focusZ: -258,
    focusZoom: 1.02,
    walkX: 0,
    walkZ: -212,
    walkYaw: 0,
  }),
  Object.freeze({
    id: "betlehem",
    name: "Betlehem & Efrata",
    shortLabel: "Betlehem",
    subtitle: "Kandang Palungan Betlehem, Menara Gembala & Ladang Jelai Rut",
    cx: -258,
    cz: 0,
    rx: 60,
    rz: 64,
    exp: 2.8,
    warpPhase: 3.7,
    focusX: -258,
    focusZ: 0,
    focusZoom: 1.02,
    walkX: -212,
    walkZ: 0,
    walkYaw: Math.PI / 2,
  }),
  Object.freeze({
    id: "yordan",
    name: "Sungai Yordan & Yerikho",
    shortLabel: "Yordan & Yerikho",
    subtitle: "Tepian Pembaptisan Yordan, Pohon Ara Zakeus & Kota Korma",
    cx: 0,
    cz: 258,
    rx: 64,
    rz: 60,
    exp: 2.8,
    warpPhase: 4.9,
    focusX: 0,
    focusZ: 258,
    focusZoom: 1.02,
    walkX: 0,
    walkZ: 212,
    walkYaw: Math.PI,
  }),
  Object.freeze({
    id: "sinai",
    name: "Padang Gurun Sinai & Horeb",
    shortLabel: "Sinai & Horeb",
    subtitle: "Gunung Horeb, Semak Berapi & Kemah Suci Sinai",
    cx: 226,
    cz: -226,
    rx: 58,
    rz: 58,
    exp: 2.8,
    warpPhase: 1.7,
    focusX: 226,
    focusZ: -226,
    focusZoom: 1.0,
    walkX: 192,
    walkZ: -192,
    walkYaw: -Math.PI * 0.75,
  }),
  Object.freeze({
    id: "ninewe",
    name: "Pesisir Tarsis & Ninewe",
    shortLabel: "Ninewe & Tarsis",
    subtitle: "Istana Pertobatan Ninewe, Seruan Yunus & Pohon Jarak",
    cx: -226,
    cz: 226,
    rx: 58,
    rz: 58,
    exp: 2.8,
    warpPhase: 3.1,
    focusX: -226,
    focusZ: 226,
    focusZoom: 1.0,
    walkX: -192,
    walkZ: 192,
    walkYaw: Math.PI * 0.25,
  }),
  Object.freeze({
    id: "hebron",
    name: "Betel, Hebron & Mamre",
    shortLabel: "Betel & Hebron",
    subtitle: "Tangga Surga Betel, Perkemahan Mamre & Sumur Ribka",
    cx: -226,
    cz: -226,
    rx: 58,
    rz: 58,
    exp: 2.8,
    warpPhase: 4.4,
    focusX: -226,
    focusZ: -226,
    focusZoom: 1.0,
    walkX: -192,
    walkZ: -192,
    walkYaw: Math.PI * 0.75,
  }),
]);

export function getRegionById(id) {
  return BIBLICAL_REGIONS.find((r) => r.id === id) || BIBLICAL_REGIONS[0];
}

export function getMainIslandCoastWarp(theta) {
  return (
    9.2 * Math.cos(2 * theta + 1.55) +
    7.8 * Math.sin(3 * theta + 0.75) +
    5.6 * Math.cos(4 * theta + 3.08) +
    4.1 * Math.sin(5 * theta - 0.85) +
    2.6 * Math.cos(7 * theta + 0.4)
  );
}

export function getSatelliteCoastWarp(theta, phase = 0) {
  return (
    4.2 * Math.cos(2 * theta + phase) +
    3.1 * Math.sin(3 * theta - phase * 0.7) +
    1.8 * Math.cos(5 * theta + phase * 1.3)
  );
}

export function getIslandCliffFactor(theta) {
  return Math.max(
    0,
    Math.min(1, 0.48 + 0.58 * Math.sin(3 * theta - 0.4) + 0.34 * Math.cos(5 * theta + 1.1)),
  );
}

function singleIslandMargin(x, z, region) {
  const dx = x - region.cx;
  const dz = z - region.cz;
  const ax = Math.abs(dx) / region.rx;
  const az = Math.abs(dz) / region.rz;
  const p = region.exp;
  const superNorm = Math.pow(Math.pow(ax, p) + Math.pow(az, p), 1 / p);
  const avgR = (region.rx + region.rz) * 0.5;
  const theta = Math.atan2(dz, dx);
  const warp =
    region.id === "yudea"
      ? getMainIslandCoastWarp(theta)
      : getSatelliteCoastWarp(theta, region.warpPhase);
  return (1 - superNorm) * avgR + warp;
}

export function getArchipelagoCoastInfo(x, z) {
  let bestMargin = -Infinity;
  let bestRegion = BIBLICAL_REGIONS[0];
  let bestTheta = 0;

  for (let i = 0; i < BIBLICAL_REGIONS.length; i++) {
    const reg = BIBLICAL_REGIONS[i];
    const m = singleIslandMargin(x, z, reg);
    if (m > bestMargin) {
      bestMargin = m;
      bestRegion = reg;
      bestTheta = Math.atan2(z - reg.cz, x - reg.cx);
    }
  }

  return {
    margin: bestMargin,
    region: bestRegion,
    theta: bestTheta,
    cliffFactor: getIslandCliffFactor(bestTheta),
  };
}

export function getArchipelagoInlandMargin(x, z) {
  let best = -Infinity;
  for (let i = 0; i < BIBLICAL_REGIONS.length; i++) {
    const m = singleIslandMargin(x, z, BIBLICAL_REGIONS[i]);
    if (m > best) best = m;
  }
  return best;
}

export function getArchipelagoGroundHeight(x, z) {
  const info = getArchipelagoCoastInfo(x, z);
  if (info.margin >= 0) return 0;
  const out = -info.margin;
  const tBeach = Math.min(1, out / 22.0);
  const beachY = -2.95 * Math.pow(tBeach, 1.12);
  const rawCliff = -3.2 * Math.pow(Math.min(1, out / 13.5), 0.82);
  const terracedCliff = Math.round(rawCliff / 0.42) * 0.42;
  return beachY * (1 - info.cliffFactor * 0.72) + terracedCliff * (info.cliffFactor * 0.72);
}

// 7 Stone & Cedar Causeway Bridges connecting Yerusalem (0,0) to all 7 Biblical regions
export const REGION_BRIDGES = Object.freeze([
  Object.freeze({
    id: "bridge-galilea",
    regionId: "galilea",
    label: "Jembatan Laut Galilea",
    startX: 155,
    startZ: 0,
    endX: 204,
    endZ: 0,
    halfWidth: 3.1,
  }),
  Object.freeze({
    id: "bridge-betlehem",
    regionId: "betlehem",
    label: "Jembatan Bukit Efrata",
    startX: -155,
    startZ: 0,
    endX: -204,
    endZ: 0,
    halfWidth: 3.1,
  }),
  Object.freeze({
    id: "bridge-samaria",
    regionId: "samaria",
    label: "Jembatan Jalan Samaria",
    startX: 0,
    startZ: -155,
    endX: 0,
    endZ: -204,
    halfWidth: 3.1,
  }),
  Object.freeze({
    id: "bridge-yordan",
    regionId: "yordan",
    label: "Jembatan Sungai Yordan",
    startX: 0,
    startZ: 155,
    endX: 0,
    endZ: 204,
    halfWidth: 3.1,
  }),
  Object.freeze({
    id: "bridge-sinai",
    regionId: "sinai",
    label: "Jembatan Padang Gurun Sinai",
    startX: 135,
    startZ: -135,
    endX: 183,
    endZ: -183,
    halfWidth: 3.1,
  }),
  Object.freeze({
    id: "bridge-ninewe",
    regionId: "ninewe",
    label: "Jembatan Pesisir Tarsis & Ninewe",
    startX: -140,
    startZ: 140,
    endX: -182,
    endZ: 182,
    halfWidth: 3.1,
  }),
  Object.freeze({
    id: "bridge-hebron",
    regionId: "hebron",
    label: "Jembatan Betel & Mamre",
    startX: -121,
    startZ: -121,
    endX: -185,
    endZ: -185,
    halfWidth: 3.1,
  }),
]);

export function getBridgeDeckInfo(x, z) {
  for (let i = 0; i < REGION_BRIDGES.length; i++) {
    const b = REGION_BRIDGES[i];
    const dx = b.endX - b.startX;
    const dz = b.endZ - b.startZ;
    const len = Math.hypot(dx, dz);
    if (len < 0.01) continue;
    const ux = dx / len;
    const uz = dz / len;
    const rx = x - b.startX;
    const rz = z - b.startZ;
    const along = rx * ux + rz * uz;
    const across = -rx * uz + rz * ux;
    if (along >= 0 && along <= len && Math.abs(across) <= b.halfWidth + 0.55) {
      const rampLen = 4.5;
      let t = 1;
      if (along < rampLen) {
        t = Math.max(0, along / rampLen);
      } else if (along > len - rampLen) {
        t = Math.max(0, (len - along) / rampLen);
      }
      const deckY = 0.28 * (t * t * (3 - 2 * t));
      const clampedAcross = Math.max(-b.halfWidth, Math.min(b.halfWidth, across));
      return {
        onBridge: true,
        bridge: b,
        deckY,
        clampX: b.startX + along * ux - clampedAcross * uz,
        clampZ: b.startZ + along * uz + clampedAcross * ux,
      };
    }
  }
  return { onBridge: false, bridge: null, deckY: 0, clampX: x, clampZ: z };
}

export function clampPointToArchipelago(x, z, minInlandMargin = 3.0) {
  if (minInlandMargin <= -2.0) {
    const br = getBridgeDeckInfo(x, z);
    if (br.onBridge) {
      return [br.clampX, br.clampZ];
    }
  }
  if (getArchipelagoInlandMargin(x, z) >= minInlandMargin) {
    return [x, z];
  }

  // Pick nearest island by normalized distance so satellite-island residents clamp to their own shore
  let targetRegion = BIBLICAL_REGIONS[0];
  let bestNorm = Infinity;
  for (let i = 0; i < BIBLICAL_REGIONS.length; i++) {
    const reg = BIBLICAL_REGIONS[i];
    const norm = Math.hypot((x - reg.cx) / reg.rx, (z - reg.cz) / reg.rz);
    if (norm < bestNorm) {
      bestNorm = norm;
      targetRegion = reg;
    }
  }

  const dx = x - targetRegion.cx;
  const dz = z - targetRegion.cz;
  const r = Math.hypot(dx, dz);
  if (r < 0.001) return [targetRegion.cx, targetRegion.cz];

  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) * 0.5;
    const cx = targetRegion.cx + dx * mid;
    const cz = targetRegion.cz + dz * mid;
    if (singleIslandMargin(cx, cz, targetRegion) >= minInlandMargin) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return [targetRegion.cx + dx * lo, targetRegion.cz + dz * lo];
}

export function findRegionAtPoint(x, z) {
  let best = BIBLICAL_REGIONS[0];
  let bestMargin = -Infinity;
  for (let i = 0; i < BIBLICAL_REGIONS.length; i++) {
    const m = singleIslandMargin(x, z, BIBLICAL_REGIONS[i]);
    if (m > bestMargin) {
      bestMargin = m;
      best = BIBLICAL_REGIONS[i];
    }
  }
  if (bestMargin >= -14) return best;

  let nearest = BIBLICAL_REGIONS[0];
  let bestDist = Infinity;
  for (let i = 0; i < BIBLICAL_REGIONS.length; i++) {
    const reg = BIBLICAL_REGIONS[i];
    const d = Math.hypot(x - reg.cx, z - reg.cz);
    if (d < bestDist) {
      bestDist = d;
      nearest = reg;
    }
  }
  return nearest;
}

// ─── Procedural 3D Causeway Bridges & Regional Natural Landmarks ─────────────
function buildSingleBridgeMesh(bridge) {
  const scale = 0.4;
  const dx = bridge.endX - bridge.startX;
  const dz = bridge.endZ - bridge.startZ;
  const len = Math.max(20, Math.hypot(dx, dz));
  const v = new Vox(7101 + bridge.regionId.length * 19);
  const halfLenVox = Math.max(30, Math.round(len / (2 * scale)) + 1);
  const halfWVox = 8; // 8 * 0.4 = 3.2m half-width

  v.box(-halfWVox, 0, -halfLenVox, halfWVox, 1, halfLenVox, (x, _y, z) => {
    if (Math.abs(x) >= halfWVox - 1) return "limestone";
    return Math.abs(z) % 4 === 0 ? "woodDark" : "oak";
  });

  // Low limestone & cedar safety parapets along outer edges
  for (let z = -halfLenVox + 4; z <= halfLenVox - 4; z += 12) {
    v.box(-halfWVox, 1, z - 1, -halfWVox + 1, 4, z + 1, "limestone");
    v.box(halfWVox - 1, 1, z - 1, halfWVox, 4, z + 1, "limestone");
    v.box(-halfWVox, 4, z, -halfWVox + 1, 5, z + 1, "warmGlow", 1.15);
    v.box(halfWVox - 1, 4, z, halfWVox, 5, z + 1, "warmGlow", 1.15);
  }
  v.box(-halfWVox, 2, -halfLenVox + 4, -halfWVox + 1, 3, halfLenVox - 4, "cedar");
  v.box(halfWVox - 1, 2, -halfLenVox + 4, halfWVox, 3, halfLenVox - 4, "cedar");

  // Stone piers extending deep beneath the sea surface
  const pierLimit = Math.max(20, halfLenVox - 16);
  for (let pz = -pierLimit; pz <= pierLimit; pz += 22) {
    v.box(-halfWVox + 1, -6, pz - 2, halfWVox - 1, 0, pz + 2, "stone");
    v.box(-halfWVox, -6, pz - 3, -halfWVox + 2, 1, pz + 3, "limestone");
    v.box(halfWVox - 2, -6, pz - 3, halfWVox, 1, pz + 3, "limestone");
  }

  const mesh = buildVoxelMesh(v, {
    scale,
    castShadow: true,
    receiveShadow: true,
    depthLayer: 0,
  });
  mesh.position.set((bridge.startX + bridge.endX) * 0.5, -0.12, (bridge.startZ + bridge.endZ) * 0.5);
  mesh.rotation.y = Math.atan2(dx, dz);
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return mesh;
}

function buildDatePalmMesh(seedOffset = 0) {
  const v = new Vox(7200 + seedOffset * 17);
  v.box(-1, 0, -1, 1, 3, 1, "woodDark");
  v.box(0, 3, 0, 1, 10, 1, "oak");
  v.box(0, 10, 1, 2, 17, 2, "wood");
  // Fronds radiating outward
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
    for (let step = 1; step <= 5; step++) {
      const fx = Math.round(1 + dx * step);
      const fz = Math.round(1 + dz * step);
      const fy = 17 - Math.floor(step * 0.45);
      v.box(fx, fy, fz, fx + 1, fy + 1, fz + 1, step % 2 === 0 ? "leaf" : "leafLight");
    }
  }
  return buildVoxelMesh(v, { scale: 0.34, castShadow: true, receiveShadow: true, depthLayer: 0 });
}

function buildSycamoreTreeMesh() {
  const v = new Vox(7290);
  v.cylinderAxis("y", 0, 0, 0, 11, 2.5, "woodDark");
  v.box(-4, 7, -1, -1, 11, 1, "woodDark");
  v.box(1, 8, -1, 4, 12, 1, "woodDark");
  v.sphere(0, 14, 0, 7.2, 4.8, 7.2, "leaf");
  v.sphere(-3.2, 13.5, 2.2, 4.4, 3.2, 4.4, "leafLight");
  v.sphere(3.5, 13.0, -2.0, 4.2, 3.0, 4.2, "leafDark");
  return buildVoxelMesh(v, { scale: 0.36, castShadow: true, receiveShadow: true, depthLayer: 0 });
}

function buildGalileeBoatMesh() {
  const v = new Vox(7310);
  v.box(-3, 0, -8, 3, 2, 8, "woodDark");
  v.box(-4, 2, -9, -3, 4, 9, "oak");
  v.box(3, 2, -9, 4, 4, 9, "oak");
  v.box(-3, 2, -9, 3, 4, -8, "oak");
  v.box(-3, 2, 8, 3, 4, 9, "oak");
  v.box(0, 2, 0, 1, 14, 1, "cedar");
  v.box(-5, 7, 1, 5, 13, 2, "cream");
  return buildVoxelMesh(v, { scale: 0.28, castShadow: true, receiveShadow: true, depthLayer: 0 });
}

function buildSheepClusterMesh(seedOffset = 0) {
  const v = new Vox(7350 + seedOffset * 13);
  v.box(-2, 0, -2, -1, 2, -1, "charcoal");
  v.box(1, 0, -2, 2, 2, -1, "charcoal");
  v.box(-2, 0, 1, -1, 2, 2, "charcoal");
  v.box(1, 0, 1, 2, 2, 2, "charcoal");
  v.box(-2, 2, -3, 2, 5, 3, "white");
  v.box(-1, 3, 3, 1, 5, 5, "charcoal");
  return buildVoxelMesh(v, { scale: 0.22, castShadow: true, receiveShadow: true, depthLayer: 0 });
}

function buildJonahShipMesh() {
  const v = new Vox(7410);
  // Larger wooden Tarsis merchant ship with cabin, cargo barrels & billowing sail
  v.box(-5, 0, -12, 5, 2, 12, "woodDark");
  v.box(-6, 2, -13, -5, 5, 13, "cedar");
  v.box(5, 2, -13, 6, 5, 13, "cedar");
  v.box(-5, 2, -13, 5, 5, -12, "cedar");
  v.box(-5, 2, 12, 5, 5, 13, "cedar");
  // Bow & stern curve
  v.box(-4, 4, 13, 4, 7, 15, "oak");
  v.box(-4, 4, -15, 4, 8, -12, "woodDark");
  v.box(-3, 5, -11, 3, 9, -7, "oak"); // Rear deck cabin
  v.box(0, 2, 0, 1, 20, 1, "cedar"); // Main mast
  v.box(-7, 10, 1, 7, 18, 2, "cream"); // Large linen sail
  v.box(-2, 12, 2, 2, 16, 2, "#c86d49"); // Crimson stripe emblem on sail
  v.box(2, 3, 3, 4, 5, 5, "amber"); // Cargo amphora/barrel
  return buildVoxelMesh(v, { scale: 0.34, castShadow: true, receiveShadow: true, depthLayer: 0 });
}

function buildJonahWhaleMesh() {
  const v = new Vox(7445);
  // Friendly giant Biblical sea creature / ikan besar Yunus rising above the waves
  v.sphere(0, 2.2, 0, 5.2, 4.0, 10.5, "#235c82");
  v.box(-3, 0, -8, 3, 2, 7, "#cfe8f5"); // Pale belly
  v.box(-1, 5, 3, 1, 7, 5, "#194361"); // Dorsal ridge
  v.box(-7, 1, 2, -4, 2, 5, "#235c82"); // Left pectoral fin
  v.box(4, 1, 2, 7, 2, 5, "#235c82"); // Right pectoral fin
  // Tail fluke rising playfully
  v.box(-2, 2, -14, 2, 5, -9, "#1d4f73");
  v.box(-5, 4, -17, 5, 6, -13, "#2b6e99");
  // Friendly eyes
  v.put(-4, 4, 6, "white");
  v.put(4, 4, 6, "white");
  // Water spout mist at top
  v.box(-1, 6, 5, 0, 10, 6, "#d9f3ff", 0.35);
  v.box(-2, 10, 4, 1, 11, 7, "#ffffff", 0.35);
  return buildVoxelMesh(v, { scale: 0.38, castShadow: true, receiveShadow: true, depthLayer: 0 });
}

function buildLionMesh() {
  const v = new Vox(7480);
  // Golden Biblical lion (for Gua Singa Daniel)
  v.box(-2, 0, -4, -1, 3, -3, "#d99d3b");
  v.box(1, 0, -4, 2, 3, -3, "#d99d3b");
  v.box(-2, 0, 2, -1, 3, 3, "#d99d3b");
  v.box(1, 0, 2, 2, 3, 3, "#d99d3b");
  v.box(-2, 3, -4, 2, 6, 3, "#e5ad48"); // Body
  v.box(-3, 3, 2, 3, 8, 6, "#8c4a1e"); // Rich mane
  v.box(-1, 4, 6, 1, 7, 8, "#e5ad48"); // Face
  v.box(0, 4, -6, 0, 6, -4, "#8c4a1e"); // Tail
  return buildVoxelMesh(v, { scale: 0.25, castShadow: true, receiveShadow: true, depthLayer: 0 });
}

function buildCamelMesh() {
  const v = new Vox(7515);
  // Caravan camel (Kafilah Unta Abraham & Orang Majus)
  v.box(-2, 0, -4, -1, 5, -3, "#c4945a");
  v.box(1, 0, -4, 2, 5, -3, "#c4945a");
  v.box(-2, 0, 2, -1, 5, 3, "#c4945a");
  v.box(1, 0, 2, 2, 5, 3, "#c4945a");
  v.box(-2, 5, -4, 2, 8, 4, "#d4a66a"); // Torso
  v.box(-1, 8, -2, 1, 11, 1, "#b58246"); // Hump
  v.box(-2, 6, -3, 2, 9, 0, "#9a363c"); // Woven saddle rug
  v.box(-1, 6, 4, 1, 11, 6, "#d4a66a"); // Neck
  v.box(-1, 10, 6, 1, 12, 9, "#c4945a"); // Head
  return buildVoxelMesh(v, { scale: 0.27, castShadow: true, receiveShadow: true, depthLayer: 0 });
}

function buildGiraffeMesh() {
  const v = new Vox(7550);
  // Noah's Ark pair animal — giraffe standing beside the covenant waters
  v.box(-2, 0, -3, -1, 6, -2, "#e8b654");
  v.box(1, 0, -3, 2, 6, -2, "#e8b654");
  v.box(-2, 0, 2, -1, 6, 3, "#e8b654");
  v.box(1, 0, 2, 2, 6, 3, "#e8b654");
  v.box(-2, 6, -3, 2, 9, 3, "#f0c25c");
  v.box(-1, 8, 2, 1, 17, 4, "#f0c25c"); // Tall neck
  v.box(-1, 16, 4, 1, 18, 6, "#8c5630"); // Head & spots
  v.put(0, 7, 0, "#8c5630");
  v.put(0, 12, 3, "#8c5630");
  return buildVoxelMesh(v, { scale: 0.25, castShadow: true, receiveShadow: true, depthLayer: 0 });
}

export function buildRegionBridgesAndDecor() {
  const group = new THREE.Group();
  group.name = "biblical-regions-bridges-and-decor";

  for (const bridge of REGION_BRIDGES) {
    group.add(buildSingleBridgeMesh(bridge));
  }

  // Batched natural date palms, sycamore, Bethlehem sheep, Daniel's lions, Abraham's camels & Noah's animals
  const palmProto0 = buildDatePalmMesh(0);
  const palmProto1 = buildDatePalmMesh(1);
  const sycamoreProto = buildSycamoreTreeMesh();
  const sheepProto = buildSheepClusterMesh(0);
  const lionProto = buildLionMesh();
  const camelProto = buildCamelMesh();
  const giraffeProto = buildGiraffeMesh();

  const staticInstances = [
    // Galilea palm & lakeside trees + dove/sheep life
    { mesh: palmProto0, x: 242, y: 0, z: -38, rotY: 0.4, scale: 1.0 },
    { mesh: palmProto1, x: 282, y: 0, z: -34, rotY: 1.7, scale: 1.1 },
    { mesh: palmProto0, x: 294, y: 0, z: 6, rotY: 2.3, scale: 0.95 },
    { mesh: palmProto1, x: 236, y: 0, z: 36, rotY: 0.9, scale: 1.05 },
    { mesh: sheepProto, x: 242, y: 0, z: -12, rotY: 1.1, scale: 0.96 },
    // Nazaret & Samaria olive/palm trees
    { mesh: palmProto0, x: -38, y: 0, z: -244, rotY: 1.1, scale: 0.95 },
    { mesh: palmProto1, x: 38, y: 0, z: -278, rotY: 2.6, scale: 1.05 },
    { mesh: palmProto0, x: -24, y: 0, z: -286, rotY: 0.2, scale: 1.0 },
    // Betlehem shepherd flocks, Abraham's camel caravan & palms
    { mesh: sheepProto, x: -248, y: 0, z: 32, rotY: 0.6, scale: 1.0 },
    { mesh: sheepProto, x: -253, y: 0, z: 36, rotY: -0.9, scale: 0.92 },
    { mesh: sheepProto, x: -244, y: 0, z: 38, rotY: 2.1, scale: 0.96 },
    { mesh: sheepProto, x: -264, y: 0, z: 35, rotY: 1.4, scale: 0.98 },
    { mesh: camelProto, x: -288, y: 0, z: -32, rotY: 0.5, scale: 1.02 },
    { mesh: camelProto, x: -292, y: 0, z: -24, rotY: 0.85, scale: 0.95 },
    { mesh: palmProto0, x: -292, y: 0, z: -12, rotY: 0.8, scale: 1.0 },
    { mesh: palmProto1, x: -246, y: 0, z: -42, rotY: 2.4, scale: 0.95 },
    // Yudea southwest coast animals (Noah pair animals near Ararat/Yope coast)
    { mesh: giraffeProto, x: -46, y: 0, z: 126, rotY: 0.7, scale: 1.04 },
    { mesh: giraffeProto, x: -50, y: 0, z: 129, rotY: -0.5, scale: 0.92 },
    { mesh: sheepProto, x: -120, y: 0, z: 112, rotY: 1.2, scale: 1.0 },
    { mesh: camelProto, x: -126, y: 0, z: 96, rotY: -2.2, scale: 1.0 },
    // Sungai Yordan & Yerikho (Kota Korma + Pohon Ara Zakeus + Singa Gua Daniel)
    { mesh: sycamoreProto, x: 14, y: 0, z: 248, rotY: 0.3, scale: 1.08 },
    { mesh: lionProto, x: 34, y: 0, z: 286, rotY: -2.4, scale: 1.05 },
    { mesh: lionProto, x: 18, y: 0, z: 288, rotY: -1.6, scale: 0.96 },
    { mesh: palmProto0, x: -36, y: 0, z: 266, rotY: 1.2, scale: 1.08 },
    { mesh: palmProto1, x: 36, y: 0, z: 274, rotY: 2.8, scale: 1.12 },
    { mesh: palmProto0, x: -28, y: 0, z: 226, rotY: 0.5, scale: 1.0 },
    { mesh: palmProto1, x: 28, y: 0, z: 224, rotY: 2.0, scale: 1.02 },
    // Padang Gurun Sinai & Horeb (camels & desert palms)
    { mesh: camelProto, x: 196, y: 0, z: -222, rotY: 0.8, scale: 1.04 },
    { mesh: camelProto, x: 203, y: 0, z: -228, rotY: 1.2, scale: 0.96 },
    { mesh: palmProto0, x: 248, y: 0, z: -248, rotY: 1.5, scale: 1.02 },
    { mesh: palmProto1, x: 212, y: 0, z: -196, rotY: 2.4, scale: 0.96 },
    // Pesisir Tarsis & Ninewe (palms & penitent flocks)
    { mesh: sheepProto, x: -214, y: 0, z: 204, rotY: 0.4, scale: 1.0 },
    { mesh: sheepProto, x: -219, y: 0, z: 209, rotY: -1.1, scale: 0.94 },
    { mesh: palmProto0, x: -252, y: 0, z: 246, rotY: 0.9, scale: 1.06 },
    { mesh: palmProto1, x: -198, y: 0, z: 248, rotY: 2.1, scale: 1.0 },
    // Betel, Hebron & Mamre (camels at Ribka well, sheep flocks & Mamre trees)
    { mesh: camelProto, x: -252, y: 0, z: -242, rotY: 0.6, scale: 1.04 },
    { mesh: camelProto, x: -258, y: 0, z: -236, rotY: 0.9, scale: 0.95 },
    { mesh: sheepProto, x: -206, y: 0, z: -204, rotY: 1.3, scale: 1.0 },
    { mesh: sycamoreProto, x: -242, y: 0, z: -248, rotY: 0.7, scale: 1.02 },
  ];

  const batchedDecor = mergeVoxelMeshInstances(staticInstances, {
    depthLayer: 0,
    castShadow: true,
    receiveShadow: true,
  });
  if (batchedDecor) {
    group.add(batchedDecor);
  }

  // Animated Galilee fishing boats floating just off Galilea harbor & Jordan shore
  const boat1 = buildGalileeBoatMesh();
  boat1.position.set(194, -0.35, 19);
  boat1.rotation.y = 0.38;
  group.add(boat1);

  const boat2 = buildGalileeBoatMesh();
  boat2.position.set(324, -0.35, -18);
  boat2.rotation.y = -0.82;
  group.add(boat2);

  // Perahu Tarsis Nabi Yunus & Ikan Besar Yunus di Teluk Barat Daya (lepas pantai Pelabuhan Yope)
  const jonahBoat = buildJonahShipMesh();
  jonahBoat.position.set(-174, -0.35, 146);
  jonahBoat.rotation.y = -0.65;
  group.add(jonahBoat);

  const jonahWhale = buildJonahWhaleMesh();
  jonahWhale.position.set(-183, -0.35, 138);
  jonahWhale.rotation.y = 0.52;
  group.add(jonahWhale);

  return {
    group,
    step(t) {
      boat1.position.y = -0.35 + Math.sin(t * 1.6) * 0.08;
      boat1.rotation.z = Math.sin(t * 1.2) * 0.04;
      boat2.position.y = -0.35 + Math.sin(t * 1.45 + 1.8) * 0.08;
      boat2.rotation.z = Math.sin(t * 1.1 + 1.4) * 0.04;
      jonahBoat.position.y = -0.35 + Math.sin(t * 1.35 + 0.7) * 0.11;
      jonahBoat.rotation.z = Math.sin(t * 1.05 + 0.4) * 0.055;
      jonahBoat.rotation.x = Math.cos(t * 0.85) * 0.03;
      jonahWhale.position.y = -0.35 + Math.sin(t * 1.2 + 2.1) * 0.24;
      jonahWhale.rotation.x = Math.sin(t * 1.2 + 2.1) * 0.08;
      jonahWhale.rotation.y = 0.52 + Math.sin(t * 0.4) * 0.14;
    },
  };
}

// ─── Regional Landmarks (14 Enterable Biblical Buildings + Paths + Props + Villagers) ─
function makeRegionBuilding({
  id,
  name,
  description,
  activity,
  x,
  z,
  yaw = 0,
  scaleClass = "medium",
  palette,
  ops,
  parts = [],
  hx = 10,
  hz = 10,
  h = 12,
}) {
  return {
    id,
    name,
    description,
    creatorPrompt: "biblical_story_building_v1",
    category: "building",
    scaleClass,
    x,
    z,
    yaw,
    isSeed: true,
    integratedLevel: 2,
    createdAt: 1744400000000,
    blueprint: {
      name,
      description,
      category: "building",
      scaleClass,
      palette,
      ops,
      parts,
      stats: {
        footprintX: hx * 2,
        footprintZ: hz * 2,
        heightVoxels: h,
      },
    },
    behavior: {
      type: "landmark",
      facingYaw: yaw,
      activity,
      statusLine: activity,
    },
  };
}

function buildSimpleSanctuaryOps(wallCol, trimCol, roofCol, accentCol, h = 11) {
  return [
    { op: "box", x0: -9, y0: 0, z0: -8, x1: 9, y1: 1, z1: 8, color: "stone" },
    { op: "roundedBox", x0: -8, y0: 1, z0: -7, x1: 8, y1: h, z1: 6, radius: 1, color: wallCol },
    { op: "box", x0: -9, y0: h, z0: -8, x1: 9, y1: h + 1, z1: 7, color: trimCol },
    { op: "roofGable", x0: -8, yBase: h + 1, z0: -7, x1: 8, z1: 6, rise: 3, axis: "x", color: roofCol, trim: trimCol },
    { op: "cylinder", axis: "y", cx: -4, y0: 1, y1: h, cz: 7, radius: 1.0, color: trimCol },
    { op: "cylinder", axis: "y", cx: 4, y0: 1, y1: h, cz: 7, radius: 1.0, color: trimCol },
    { op: "box", x0: -2, y0: 1, z0: 5, x1: 2, y1: 6, z1: 7, color: "glow", emit: 0.9 },
    { op: "box", x0: -6, y0: 4, z0: -7, x1: -5, y1: 7, z1: -6, color: accentCol },
  ];
}

function buildMonumentalSanctuaryOps(wallCol, trimCol, roofCol, accentCol, pillarCol = "gold", h = 16) {
  return [
    { op: "box", x0: -17, y0: 0, z0: -15, x1: 17, y1: 1, z1: 15, color: "stone" },
    { op: "box", x0: -15, y0: 1, z0: -13, x1: 15, y1: 3, z1: 13, color: trimCol },
    { op: "box", x0: -7, y0: 1, z0: 13, x1: 7, y1: 2, z1: 16, color: "stone" },
    { op: "roundedBox", x0: -14, y0: 3, z0: -12, x1: 14, y1: h, z1: 11, radius: 1, color: wallCol },
    { op: "box", x0: -15, y0: h, z0: -13, x1: 15, y1: h + 2, z1: 12, color: trimCol },
    { op: "roofGable", x0: -14, yBase: h + 2, z0: -12, x1: 14, z1: 11, rise: 5, axis: "x", color: roofCol, trim: pillarCol },
    { op: "cylinder", axis: "y", cx: -7, y0: 3, y1: h, cz: 12, radius: 1.3, color: pillarCol },
    { op: "cylinder", axis: "y", cx: 7, y0: 3, y1: h, cz: 12, radius: 1.3, color: pillarCol },
    { op: "box", x0: -3, y0: 3, z0: 10, x1: 3, y1: 10, z1: 12, color: "glow", emit: 0.95 },
    { op: "box", x0: -11, y0: 6, z0: -12, x1: -9, y1: 11, z1: -11, color: accentCol, mirrorX: true },
  ];
}

export function getRegionSatelliteData() {
  const creations = [
    // ── Galilea (East, center 258, 0) ──
    makeRegionBuilding({
      id: "reg-galilea-synagogue",
      name: "Sinagoga Kapernaum Galilea",
      description: "Sinagoga batu kapur putih di tepi Danau Galilea tempat Yesus mengajar dan menyembuhkan.",
      activity: "Pengajaran Firman di Kapernaum",
      x: 258,
      z: -24,
      yaw: 0,
      scaleClass: "large",
      hx: 10,
      hz: 9,
      h: 15,
      palette: {
        stone: "#d8cdb4",
        limestone: "#f2ece0",
        cedar: "#8c5630",
        gold: "#f4c44e",
        crimson: "#9a363c",
        glow: "#ffe29a",
      },
      ops: buildSimpleSanctuaryOps("limestone", "cedar", "cedar", "crimson", 11),
    }),
    makeRegionBuilding({
      id: "reg-galilea-harbor",
      name: "Rumah Perahu Nelayan Petrus",
      description: "Rumah kayu nelayan Galilea milik Simon Petrus dan Andreas di pelabuhan ikan.",
      activity: "Menjala Ikan & Mengikut Yesus",
      x: 230,
      z: 20,
      yaw: 0.45,
      scaleClass: "medium",
      hx: 9,
      hz: 8,
      h: 13,
      palette: {
        stone: "#9a9688",
        oak: "#a87444",
        cedar: "#6d4423",
        blue: "#4c82d4",
        glow: "#ffe29a",
      },
      ops: buildSimpleSanctuaryOps("oak", "cedar", "cedar", "blue", 10),
    }),
    makeRegionBuilding({
      id: "reg-galilea-kana",
      name: "Balai Perjamuan Kana",
      description: "Rumah pesta di Kana Galilea dengan enam tempayan batu tempat mukjizat air menjadi anggur.",
      activity: "Mukjizat Pertama di Kana Galilea",
      x: 286,
      z: 18,
      yaw: -0.5,
      scaleClass: "medium",
      hx: 9,
      hz: 8,
      h: 13,
      palette: {
        stone: "#cfc3aa",
        plaster: "#f5efe2",
        terracotta: "#c86d49",
        purple: "#7a56b8",
        glow: "#ffe29a",
      },
      ops: buildSimpleSanctuaryOps("plaster", "terracotta", "terracotta", "purple", 10),
    }),
    makeRegionBuilding({
      id: "reg-galilea-beatitudes",
      name: "Mezbah Bukit Sabda Bahagia",
      description: "Pelataran batu tenang di perbukitan Galilea yang mengenang Khotbah di Bukit.",
      activity: "Merenungkan Sabda Bahagia",
      x: 262,
      z: 32,
      yaw: Math.PI,
      scaleClass: "medium",
      hx: 9,
      hz: 8,
      h: 13,
      palette: {
        stone: "#b6ad98",
        cream: "#f6f0e4",
        gold: "#f4c44e",
        leaf: "#58ad52",
        glow: "#ffe29a",
      },
      ops: buildSimpleSanctuaryOps("cream", "gold", "stone", "leaf", 10),
    }),

    // ── Nazaret & Samaria (North, center 0, -258) ──
    makeRegionBuilding({
      id: "reg-nazaret-carpenter",
      name: "Rumah Tukang Kayu Nazaret",
      description: "Bengkel kerja kayu aras sederhana milik Yusuf di perbukitan Nazaret.",
      activity: "Karya Kayu Yusuf di Nazaret",
      x: -22,
      z: -256,
      yaw: 0.35,
      scaleClass: "medium",
      hx: 9,
      hz: 8,
      h: 13,
      palette: {
        stone: "#c7b899",
        plaster: "#f3e7d0",
        oak: "#9e6938",
        cedar: "#6d4423",
        glow: "#ffe29a",
      },
      ops: buildSimpleSanctuaryOps("plaster", "oak", "cedar", "oak", 10),
    }),
    makeRegionBuilding({
      id: "reg-samaria-well",
      name: "Pelataran Sumur Yakub Sikhar",
      description: "Rumah sumur batu kuno di Samaria tempat Yesus bercakap tentang Air Hidup.",
      activity: "Menimba Air Hidup di Samaria",
      x: 0,
      z: -236,
      yaw: 0,
      scaleClass: "large",
      hx: 10,
      hz: 9,
      h: 14,
      palette: {
        stone: "#b8aa90",
        limestone: "#efe6d2",
        water: "#4fa8de",
        terracotta: "#c86d49",
        glow: "#ffe29a",
      },
      ops: buildSimpleSanctuaryOps("limestone", "terracotta", "stone", "water", 11),
    }),
    makeRegionBuilding({
      id: "reg-samaria-inn",
      name: "Penginapan Orang Samaria",
      description: "Penginapan di jalur Yerikho-Samaria yang melambangkan kasih sesama manusia.",
      activity: "Melayani Sesama dengan Kasih",
      x: 24,
      z: -262,
      yaw: -0.45,
      scaleClass: "medium",
      hx: 9,
      hz: 8,
      h: 13,
      palette: {
        stone: "#cfc3aa",
        cream: "#f3ead8",
        terracotta: "#b8583c",
        gold: "#d9a74a",
        glow: "#ffe29a",
      },
      ops: buildSimpleSanctuaryOps("cream", "terracotta", "terracotta", "gold", 10),
    }),

    // ── Betlehem & Efrata (West, center -258, 0) ──
    makeRegionBuilding({
      id: "reg-betlehem-manger",
      name: "Kandang Palungan Betlehem",
      description: "Gua kandang batu hangat di Betlehem Yudea tempat kelahiran Sang Juruselamat.",
      activity: "Cahaya Bintang di Atas Palungan",
      x: -258,
      z: -22,
      yaw: 0,
      scaleClass: "large",
      hx: 10,
      hz: 9,
      h: 14,
      palette: {
        stone: "#b8ab92",
        sand: "#dfd3bc",
        cedar: "#6e4423",
        gold: "#ffe894",
        glow: "#ffe894",
      },
      ops: buildSimpleSanctuaryOps("sand", "cedar", "cedar", "gold", 10),
    }),
    makeRegionBuilding({
      id: "reg-betlehem-tower",
      name: "Menara Gembala Efrata",
      description: "Menara batu penjaga kawanan domba di padang Efrata dekat Betlehem.",
      activity: "Menjaga Kawanan Domba Efrata",
      x: -234,
      z: 20,
      yaw: -2.4,
      scaleClass: "medium",
      hx: 9,
      hz: 8,
      h: 16,
      palette: {
        stone: "#9c8d74",
        limestone: "#e2d7c2",
        cedar: "#6d4423",
        gold: "#d9a74a",
        glow: "#ffe29a",
      },
      ops: buildSimpleSanctuaryOps("limestone", "stone", "cedar", "gold", 13),
    }),
    makeRegionBuilding({
      id: "reg-betlehem-rut",
      name: "Lumbung Jelai Boas & Rut",
      description: "Lumbung gandum dan roti Betlehem dari kisah kesetiaan Rut dan kemurahan Boas.",
      activity: "Menuai Berkat di Ladang Betlehem",
      x: -282,
      z: 14,
      yaw: 2.4,
      scaleClass: "medium",
      hx: 9,
      hz: 8,
      h: 13,
      palette: {
        stone: "#b8aa90",
        cream: "#f3e7d0",
        amber: "#e2a254",
        cedar: "#8c5630",
        glow: "#ffe29a",
      },
      ops: buildSimpleSanctuaryOps("cream", "amber", "cedar", "amber", 10),
    }),

    // ── Sungai Yordan & Yerikho (South, center 0, 258) ──
    makeRegionBuilding({
      id: "reg-yordan-baptism",
      name: "Kemah Pembaptisan Sungai Yordan",
      description: "Kemah batu dan buluh di tepian Sungai Yordan tempat Yohanes Pembaptis berseru.",
      activity: "Bertobat & Bersiap di Sungai Yordan",
      x: -22,
      z: 242,
      yaw: 0.35,
      scaleClass: "large",
      hx: 10,
      hz: 9,
      h: 13,
      palette: {
        stone: "#b8aa90",
        sand: "#dec698",
        cedar: "#6e4726",
        blue: "#3d8fc4",
        glow: "#ffe29a",
      },
      ops: buildSimpleSanctuaryOps("sand", "cedar", "cedar", "blue", 10),
    }),
    makeRegionBuilding({
      id: "reg-yerikho-zakeus",
      name: "Rumah Zakeus di Yerikho",
      description: "Rumah berpelataran teduh di bawah pohon ara Yerikho yang dikunjungi Yesus.",
      activity: "Sukacita Keselamatan di Rumah Zakeus",
      x: 24,
      z: 254,
      yaw: -0.4,
      scaleClass: "medium",
      hx: 9,
      hz: 8,
      h: 13,
      palette: {
        stone: "#cfc3aa",
        marble: "#f6f0e4",
        gold: "#f2c144",
        terracotta: "#c86d49",
        glow: "#ffe29a",
      },
      ops: buildSimpleSanctuaryOps("marble", "terracotta", "terracotta", "gold", 11),
    }),
    makeRegionBuilding({
      id: "reg-yerikho-gate",
      name: "Gerbang Kota Korma Yerikho",
      description: "Gerbang batu tua di kota korma Yerikho dengan kisah iman Rahab dan Yosua.",
      activity: "Penjagaan Gerbang Kota Korma",
      x: 0,
      z: 282,
      yaw: Math.PI,
      scaleClass: "large",
      hx: 10,
      hz: 9,
      h: 15,
      palette: {
        stone: "#9c8d74",
        limestone: "#e8dfc8",
        crimson: "#be3438",
        gold: "#d9a74a",
        glow: "#ffe29a",
      },
      ops: buildSimpleSanctuaryOps("limestone", "stone", "cedar", "crimson", 12),
    }),

    // ── Pelabuhan Yope Nabi Yunus (Pesisir Barat Daya Yudea, menghadap Perahu & Ikan Besar Yunus) ──
    makeRegionBuilding({
      id: "reg-yudea-yope-yunus",
      name: "Pelabuhan Yope Nabi Yunus",
      description: "Rumah pelabuhan batu dan dermaga kayu aras di Yope tempat Yunus menaiki perahu ke Tarsis di dekat ikan besar.",
      activity: "Mendengar Panggilan Tuhan di Yope",
      x: -136,
      z: 114,
      yaw: -0.78,
      scaleClass: "large",
      hx: 10,
      hz: 9,
      h: 14,
      palette: {
        stone: "#9a9688",
        oak: "#a87444",
        cedar: "#6d4423",
        blue: "#2f5696",
        glow: "#ffe29a",
      },
      ops: buildSimpleSanctuaryOps("oak", "cedar", "cedar", "blue", 11),
    }),

    // ── Tambahan Bangunan Alkitab Galilea: Magdala & Betsaida ──
    makeRegionBuilding({
      id: "reg-galilea-magdala",
      name: "Rumah Maria Magdalena di Magdala",
      description: "Rumah batu kapur berpelataran zaitun di kota nelayan Magdala tepi Danau Galilea.",
      activity: "Menyambut Kabar Kebangkitan di Magdala",
      x: 234,
      z: -26,
      yaw: 0.3,
      scaleClass: "medium",
      hx: 9,
      hz: 8,
      h: 13,
      palette: {
        stone: "#cfc3aa",
        cream: "#f5efe2",
        terracotta: "#c86d49",
        purple: "#7a56b8",
        glow: "#ffe29a",
      },
      ops: buildSimpleSanctuaryOps("cream", "terracotta", "terracotta", "purple", 10),
    }),
    makeRegionBuilding({
      id: "reg-galilea-betsaida",
      name: "Bukit Lima Roti & Dua Ikan Betsaida",
      description: "Balai lumbung pengucapan syukur di Betsaida Galilea mengenang mukjizat lima roti jelai dan dua ikan.",
      activity: "Mengucap Syukur & Memberi Makan Lima Ribu Orang",
      x: 282,
      z: -22,
      yaw: -0.4,
      scaleClass: "medium",
      hx: 9,
      hz: 8,
      h: 13,
      palette: {
        stone: "#c7b899",
        plaster: "#f3e7d0",
        amber: "#e2a254",
        cedar: "#6d4423",
        glow: "#ffe29a",
      },
      ops: buildSimpleSanctuaryOps("plaster", "amber", "cedar", "amber", 10),
    }),

    // ── Tambahan Bangunan Alkitab Nazaret & Karmel ──
    makeRegionBuilding({
      id: "reg-nazaret-synagogue",
      name: "Sinagoga Bukit Nazaret",
      description: "Sinagoga tempat Yesus membaca gulungan Kitab Yesaya tentang tahun rahmat Tuhan.",
      activity: "Membaca Gulungan Kitab Yesaya",
      x: -24,
      z: -280,
      yaw: 0.15,
      scaleClass: "medium",
      hx: 9,
      hz: 8,
      h: 13,
      palette: {
        stone: "#d8cdb4",
        limestone: "#f2ece0",
        cedar: "#8c5630",
        crimson: "#9a363c",
        glow: "#ffe29a",
      },
      ops: buildSimpleSanctuaryOps("limestone", "cedar", "cedar", "crimson", 11),
    }),
    makeRegionBuilding({
      id: "reg-samaria-karmel",
      name: "Mezbah Elia Gunung Karmel",
      description: "Mezbah dua belas batu dan tempat doa Nabi Elia memanggil api Tuhan di Gunung Karmel.",
      activity: "Doa Penuh Iman di Mezbah Karmel",
      x: 24,
      z: -282,
      yaw: -0.25,
      scaleClass: "medium",
      hx: 9,
      hz: 8,
      h: 14,
      palette: {
        stone: "#9c8d74",
        sand: "#e2d4b8",
        terracotta: "#d66036",
        gold: "#f0c24c",
        glow: "#ffe29a",
      },
      ops: buildSimpleSanctuaryOps("sand", "stone", "terracotta", "gold", 11),
    }),

    // ── Tambahan Bangunan Alkitab Betlehem & Bersyeba ──
    makeRegionBuilding({
      id: "reg-betlehem-abraham",
      name: "Kemah Abraham & Kafilah Bersyeba",
      description: "Kemah bapa orang beriman Abraham di dekat pohon tarbantin Mamre dan sumur Bersyeba.",
      activity: "Menyambut Tamu & Memandang Bintang Janji",
      x: -280,
      z: -22,
      yaw: 0.45,
      scaleClass: "medium",
      hx: 9,
      hz: 8,
      h: 13,
      palette: {
        stone: "#b8aa90",
        sand: "#dec698",
        cedar: "#6e4726",
        crimson: "#be3438",
        glow: "#ffe29a",
      },
      ops: buildSimpleSanctuaryOps("sand", "cedar", "crimson", "cedar", 10),
    }),
    makeRegionBuilding({
      id: "reg-betlehem-adulam",
      name: "Gua Pengungsian Daud Adulam",
      description: "Tempat perlindungan batu tempat Daud menggubah mazmur pengharapan bersama para pahlawannya.",
      activity: "Menggubah Mazmur Pengharapan",
      x: -234,
      z: -22,
      yaw: -0.4,
      scaleClass: "medium",
      hx: 9,
      hz: 8,
      h: 13,
      palette: {
        stone: "#9c8d74",
        limestone: "#dfd3bc",
        cedar: "#6d4423",
        blue: "#4c82d4",
        glow: "#ffe29a",
      },
      ops: buildSimpleSanctuaryOps("limestone", "stone", "stone", "blue", 10),
    }),

    // ── Tambahan Bangunan Alkitab Yordan & Babel/Yerikho ──
    makeRegionBuilding({
      id: "reg-yordan-daniel",
      name: "Gua Singa & Ruang Doa Daniel",
      description: "Ruang doa menghadap Yerusalem dan tugu pembebasan Daniel di tengah singa-singa yang tenang.",
      activity: "Setia Berdoa Tiga Kali Sehari",
      x: 26,
      z: 278,
      yaw: -2.7,
      scaleClass: "medium",
      hx: 9,
      hz: 8,
      h: 14,
      palette: {
        stone: "#9c8d74",
        cream: "#efe6d2",
        blue: "#2f5696",
        gold: "#f4c44e",
        glow: "#ffe29a",
      },
      ops: buildSimpleSanctuaryOps("cream", "blue", "stone", "gold", 11),
    }),
    makeRegionBuilding({
      id: "reg-yordan-gilgal",
      name: "Mezbah Dua Belas Batu Gilgal",
      description: "Tugu perkemahan Yosua dari dua belas batu Sungai Yordan sebagai peringatan kesetiaan Tuhan.",
      activity: "Peringatan Mukjizat Menyeberangi Yordan",
      x: -26,
      z: 274,
      yaw: 2.6,
      scaleClass: "medium",
      hx: 9,
      hz: 8,
      h: 13,
      palette: {
        stone: "#b6ad98",
        limestone: "#ebe3cf",
        crimson: "#be3438",
        cedar: "#8c5630",
        glow: "#ffe29a",
      },
      ops: buildSimpleSanctuaryOps("limestone", "cedar", "stone", "crimson", 10),
    }),

    // ── Padang Gurun Sinai & Horeb (Northeast, center 226, -226) ──
    makeRegionBuilding({
      id: "reg-sinai-tabernacle",
      name: "Kemah Suci Padang Gurun Sinai",
      description: "Kemah Suci agung berlapiskan kain ungu tua, kirmizi, dan kayu penaga tempat Tuhan berfirman kepada Musa dan Harun.",
      activity: "Menyimpan Dua Loh Batu di Kemah Suci Sinai",
      x: 214,
      z: -238,
      yaw: -0.78,
      scaleClass: "colossal",
      hx: 18,
      hz: 16,
      h: 24,
      palette: {
        stone: "#bfa87e",
        sand: "#dec698",
        cedar: "#6e4726",
        blue: "#3a5b94",
        crimson: "#be3438",
        gold: "#f4c44e",
        glow: "#ffe29a",
      },
      ops: buildMonumentalSanctuaryOps("sand", "cedar", "blue", "crimson", "gold", 16),
    }),
    makeRegionBuilding({
      id: "reg-sinai-horeb",
      name: "Puncak Gunung Horeb & Semak Berapi",
      description: "Tempat kudus di Gunung Horeb tempat Musa memandang semak yang menyala tanpa terbakar dan menerima panggilan Tuhan.",
      activity: "Mendengar Suara Tuhan dari Semak Berapi",
      x: 244,
      z: -214,
      yaw: -2.2,
      scaleClass: "large",
      hx: 10,
      hz: 9,
      h: 15,
      palette: {
        stone: "#9c8d74",
        sand: "#d8bd8c",
        terracotta: "#d66036",
        gold: "#f4c44e",
        glow: "#ffb84d",
      },
      ops: buildSimpleSanctuaryOps("sand", "stone", "terracotta", "gold", 12),
    }),

    // ── Pesisir Tarsis & Ninewe (Southwest, center -226, 226) ──
    makeRegionBuilding({
      id: "reg-ninewe-palace",
      name: "Istana & Balai Pertobatan Ninewe",
      description: "Balai besar kota Ninewe tempat raja dan segenap rakyat mengenakan kain kabung dan berbalik kepada Tuhan setelah mendengar seruan Yunus.",
      activity: "Pertobatan Besar Rakyat dan Raja Ninewe",
      x: -214,
      z: 240,
      yaw: 2.35,
      scaleClass: "colossal",
      hx: 18,
      hz: 16,
      h: 24,
      palette: {
        stone: "#b8ab92",
        limestone: "#eee3ca",
        terracotta: "#b8583c",
        bronze: "#c9853b",
        gold: "#f2c144",
        glow: "#ffe29a",
      },
      ops: buildMonumentalSanctuaryOps("limestone", "terracotta", "stone", "bronze", "gold", 16),
    }),
    makeRegionBuilding({
      id: "reg-ninewe-booth",
      name: "Bukit Pohon Jarak & Pondokan Yunus",
      description: "Pondok teduh di timur kota Ninewe tempat Nabi Yunus belajar tentang luasnya belas kasihan Allah atas kota besar.",
      activity: "Belajar Belas Kasihan Allah di Pondok Pohon Jarak",
      x: -244,
      z: 212,
      yaw: 0.78,
      scaleClass: "large",
      hx: 10,
      hz: 9,
      h: 13,
      palette: {
        stone: "#a69c84",
        sand: "#e2d4b8",
        leaf: "#58ad52",
        cedar: "#6e4726",
        glow: "#ffe29a",
      },
      ops: buildSimpleSanctuaryOps("sand", "cedar", "leaf", "cedar", 10),
    }),

    // ── Betel, Hebron & Mamre (Northwest, center -226, -226) ──
    makeRegionBuilding({
      id: "reg-hebron-betel",
      name: "Tugu Betel & Tangga Surga Yakub",
      description: "Rumah Allah dan tugu batu terurap minyak tempat Yakub bermimpi melihat tangga emas menghubungkan bumi dan surga.",
      activity: "Memandang Tangga Surga & Janji di Betel",
      x: -214,
      z: -240,
      yaw: 0.78,
      scaleClass: "large",
      hx: 10,
      hz: 9,
      h: 15,
      palette: {
        stone: "#9c8d74",
        limestone: "#f2ece0",
        gold: "#f4c44e",
        blue: "#4c82d4",
        glow: "#ffe29a",
      },
      ops: buildSimpleSanctuaryOps("limestone", "gold", "stone", "blue", 12),
    }),
    makeRegionBuilding({
      id: "reg-hebron-mamre",
      name: "Perkemahan Mamre & Gua Makhpela",
      description: "Kemah ramah dan mezbah kuno Abraham serta Ibu Sara di bawah pohon tarbantin Mamre yang teduh.",
      activity: "Menyambut Tamu Tuhan & Menjaga Janji di Mamre",
      x: -244,
      z: -212,
      yaw: -0.78,
      scaleClass: "large",
      hx: 10,
      hz: 9,
      h: 13,
      palette: {
        stone: "#b8aa90",
        sand: "#dec698",
        cedar: "#6e4726",
        crimson: "#be3438",
        glow: "#ffe29a",
      },
      ops: buildSimpleSanctuaryOps("sand", "cedar", "crimson", "cedar", 10),
    }),
  ];

  const paths = [
    // Bridges & arrival promenades
    {
      id: "path-reg-galilea",
      kind: "cobblestone",
      points: [
        [204, 0],
        [232, 0],
        [258, -12],
        [258, 16],
        [282, 12],
      ],
    },
    {
      id: "path-reg-samaria",
      kind: "cobblestone",
      points: [
        [0, -204],
        [0, -226],
        [-16, -248],
        [16, -254],
      ],
    },
    {
      id: "path-reg-betlehem",
      kind: "cobblestone",
      points: [
        [-204, 0],
        [-232, 0],
        [-258, -10],
        [-274, 8],
        [-242, 14],
      ],
    },
    {
      id: "path-reg-yordan",
      kind: "cobblestone",
      points: [
        [0, 204],
        [0, 232],
        [-14, 248],
        [14, 256],
        [0, 270],
      ],
    },
    {
      id: "path-reg-sinai",
      kind: "dirt_trail",
      points: [
        [183, -183],
        [206, -206],
        [226, -224],
        [238, -216],
      ],
    },
    {
      id: "path-reg-sinai-temple",
      kind: "cobblestone",
      points: [
        [206, -206],
        [214, -224],
      ],
    },
    {
      id: "path-reg-ninewe",
      kind: "cobblestone",
      points: [
        [-182, 182],
        [-204, 204],
        [-224, 224],
        [-216, 230],
      ],
    },
    {
      id: "path-reg-ninewe-booth",
      kind: "dirt_trail",
      points: [
        [-204, 204],
        [-234, 210],
      ],
    },
    {
      id: "path-reg-hebron",
      kind: "cobblestone",
      points: [
        [-185, -185],
        [-208, -208],
        [-226, -226],
        [-216, -234],
      ],
    },
    {
      id: "path-reg-hebron-mamre",
      kind: "dirt_trail",
      points: [
        [-208, -208],
        [-236, -212],
      ],
    },
  ];

  const props = [
    { id: "prop-reg-galilea-pond", kind: "pond", x: 256, z: 6, radius: 5.5, label: "Telaga Air Galilea" },
    { id: "prop-reg-galilea-bench", kind: "bench", x: 249, z: 6, yaw: Math.PI / 2 },
    { id: "prop-reg-samaria-bench", kind: "bench", x: 9, z: -244, yaw: -Math.PI / 2 },
    { id: "prop-reg-betlehem-bench", kind: "bench", x: -252, z: -8, yaw: 0 },
    { id: "prop-reg-yordan-pond", kind: "pond", x: -4, z: 256, radius: 5.2, label: "Aliran Sungai Yordan" },
    { id: "prop-reg-yordan-bench", kind: "bench", x: 4, z: 256, yaw: -Math.PI / 2 },
    { id: "prop-reg-galilea-lamp", kind: "lamp_post", x: 212, z: -4, yaw: 0 },
    { id: "prop-reg-samaria-lamp", kind: "lamp_post", x: -4, z: -212, yaw: 0 },
    { id: "prop-reg-betlehem-lamp", kind: "lamp_post", x: -212, z: 4, yaw: 0 },
    { id: "prop-reg-yordan-lamp", kind: "lamp_post", x: 4, z: 212, yaw: 0 },
    { id: "prop-reg-sinai-bench", kind: "bench", x: 230, z: -222, yaw: -Math.PI * 0.75 },
    { id: "prop-reg-sinai-lamp", kind: "lamp_post", x: 194, z: -198, yaw: 0 },
    { id: "prop-reg-ninewe-pond", kind: "pond", x: -230, z: 228, radius: 4.5, label: "Kolam Kota Ninewe" },
    { id: "prop-reg-ninewe-bench", kind: "bench", x: -222, z: 222, yaw: Math.PI * 0.25 },
    { id: "prop-reg-ninewe-lamp", kind: "lamp_post", x: -194, z: 198, yaw: 0 },
    { id: "prop-reg-hebron-pond", kind: "pond", x: -228, z: -224, radius: 4.5, label: "Sumur Mamre & Ribka" },
    { id: "prop-reg-hebron-bench", kind: "bench", x: -220, z: -226, yaw: Math.PI * 0.75 },
    { id: "prop-reg-hebron-lamp", kind: "lamp_post", x: -198, z: -194, yaw: 0 },
  ];

  const terrainZones = [
    { id: "zone-reg-galilea", biome: "meadow_clover", x: 258, z: 0, radius: 44, intensity: 0.85 },
    { id: "zone-reg-samaria", biome: "stone_plaza", x: 0, z: -258, radius: 36, intensity: 0.75 },
    { id: "zone-reg-betlehem", biome: "autumn_grove", x: -258, z: 0, radius: 42, intensity: 0.78 },
    { id: "zone-reg-yordan", biome: "sandy_shore", x: 0, z: 258, radius: 40, intensity: 0.72 },
    { id: "zone-reg-sinai", biome: "desert_mesa", x: 226, z: -226, radius: 44, intensity: 0.88 },
    { id: "zone-reg-ninewe", biome: "sandy_shore", x: -226, z: 226, radius: 40, intensity: 0.78 },
    { id: "zone-reg-hebron", biome: "autumn_grove", x: -226, z: -226, radius: 42, intensity: 0.8 },
  ];

  const villagers = [
    {
      id: "reg-villager-petrus",
      name: "Petrus",
      biblicalKey: "petrus",
      role: "apostle",
      title: "Nelayan Galilea",
      story: "Penjala ikan dari Betsaida yang dipanggil Yesus menjadi penjala manusia.",
      hatColor: "#2f5696",
      shirtColor: "#4c82d4",
      homeX: 238,
      homeZ: 6,
      stops: [
        [238, 6],
        [258, -12],
        [274, 14],
        [216, 0],
      ],
      usesTransit: false,
    },
    {
      id: "reg-villager-paulus-samaria",
      name: "Paulus",
      biblicalKey: "paulus",
      role: "apostle",
      title: "Musafir Injil",
      story: "Rasul yang melintasi Galilea, Samaria, dan seluruh Yudea memberitakan kabar baik.",
      hatColor: "#f2eadb",
      shirtColor: "#7a3b34",
      homeX: 6,
      homeZ: -246,
      stops: [
        [6, -246],
        [-14, -248],
        [14, -256],
        [0, -216],
      ],
      usesTransit: false,
    },
    {
      id: "reg-villager-daud-betlehem",
      name: "Daud",
      biblicalKey: "daud",
      role: "shepherd",
      title: "Gembala Betlehem",
      story: "Dilahirkan di kota Daud Betlehem, tempat gembala menjaga domba di padang Efrata.",
      hatColor: "#be3438",
      shirtColor: "#4c82d4",
      homeX: -248,
      homeZ: 4,
      stops: [
        [-248, 4],
        [-258, -10],
        [-272, 10],
        [-216, 0],
      ],
      usesTransit: false,
    },
    {
      id: "reg-villager-zakeus-yordan",
      name: "Zakeus",
      biblicalKey: "zakeus",
      role: "citizen",
      title: "Warga Kota Korma Yerikho",
      story: "Memanjat pohon ara di Yerikho untuk melihat Yesus dan bertobat dengan sukacita.",
      hatColor: "#d9a74a",
      shirtColor: "#c86d49",
      homeX: 12,
      homeZ: 256,
      stops: [
        [12, 256],
        [-12, 248],
        [0, 270],
        [0, 216],
      ],
      usesTransit: false,
    },
    {
      id: "reg-villager-yunus-yope",
      name: "Yunus",
      biblicalKey: "yunus",
      role: "prophet",
      title: "Nabi di Pelabuhan Yope",
      story: "Dilepaskan Tuhan dari perut ikan besar setelah berdoa, lalu taat mewartakan belas kasihan Allah.",
      hatColor: "#4c82d4",
      shirtColor: "#4c82d4",
      homeX: -124,
      homeZ: 102,
      stops: [
        [-124, 102],
        [-132, 108],
        [-114, 96],
        [-104, 88],
      ],
      usesTransit: false,
    },
    {
      id: "reg-villager-abraham-betlehem",
      name: "Abraham",
      biblicalKey: "abraham",
      role: "patriarch",
      title: "Bapa Orang Beriman",
      story: "Berjalan dengan iman memandang bintang-bintang janji Tuhan di antara kemah dan kafilah unta.",
      hatColor: "#d9a74a",
      shirtColor: "#be3438",
      homeX: -272,
      homeZ: -14,
      stops: [
        [-272, -14],
        [-280, -10],
        [-258, -10],
        [-238, -14],
      ],
      usesTransit: false,
    },
    {
      id: "reg-villager-magdalena-galilea",
      name: "Maria Magdalena",
      biblicalKey: "maria_magdalena",
      role: "disciple",
      title: "Saksi Kebangkitan Galilea",
      story: "Murid setia dari Magdala di tepi Danau Galilea yang pertama menyaksikan Kristus bangkit.",
      hatColor: "#7a56b8",
      shirtColor: "#7a56b8",
      homeX: 242,
      homeZ: -16,
      stops: [
        [242, -16],
        [258, -12],
        [272, -14],
        [236, 4],
      ],
      usesTransit: false,
    },
    {
      id: "reg-villager-daniel-yordan",
      name: "Daniel",
      biblicalKey: "daniel",
      role: "prophet",
      title: "Nabi Doa & Gua Singa",
      story: "Berdoa tiga kali sehari menghadap Yerusalem dan diluputkan Allah dari mulut singa.",
      hatColor: "#2f5696",
      shirtColor: "#2f5696",
      homeX: 20,
      homeZ: 270,
      stops: [
        [20, 270],
        [10, 260],
        [-14, 264],
        [0, 270],
      ],
      usesTransit: false,
    },
    {
      id: "reg-villager-musa-sinai",
      name: "Nabi Musa",
      biblicalKey: "musa",
      role: "prophet",
      title: "Pembawa Loh Batu Sinai",
      story: "Menerima Sepuluh Perintah Allah di puncak Gunung Horeb dan membimbing umat menuju Kemah Suci.",
      hatColor: "#f2eadb",
      shirtColor: "#be3438",
      homeX: 218,
      homeZ: -214,
      stops: [
        [218, -214],
        [226, -224],
        [214, -226],
        [236, -216],
      ],
      usesTransit: false,
    },
    {
      id: "reg-villager-harun-sinai",
      name: "Imam Besar Harun",
      biblicalKey: "harun",
      role: "priest",
      title: "Pelayan Kemah Suci Sinai",
      story: "Mengucapkan berkat imam atas umat dan menyalakan pelita kudus di Kemah Pertemuan.",
      hatColor: "#f4c44e",
      shirtColor: "#f2eadb",
      homeX: 212,
      homeZ: -222,
      stops: [
        [212, -222],
        [206, -206],
        [224, -222],
        [216, -228],
      ],
      usesTransit: false,
    },
    {
      id: "reg-villager-raja-ninewe",
      name: "Raja Ninewe",
      biblicalKey: "raja_ninewe",
      role: "king",
      title: "Raja dalam Kain Kabung",
      story: "Turun dari takhtanya dan memimpin pertobatan seluruh kota Ninewe setelah mendengar seruan Nabi Yunus.",
      hatColor: "#7a5e48",
      shirtColor: "#7a5e48",
      homeX: -218,
      homeZ: 224,
      stops: [
        [-218, 224],
        [-214, 232],
        [-224, 218],
        [-204, 206],
      ],
      usesTransit: false,
    },
    {
      id: "reg-villager-nahum-ninewe",
      name: "Nabi Nahum",
      biblicalKey: "nahum",
      role: "prophet",
      title: "Pembawa Kabar Penghiburan",
      story: "Menyatakan bahwa Tuhan adalah gunung batu pengungsian pada waktu kesusahan.",
      hatColor: "#e6dcc8",
      shirtColor: "#3d6b5e",
      homeX: -232,
      homeZ: 214,
      stops: [
        [-232, 214],
        [-224, 224],
        [-212, 210],
        [-236, 208],
      ],
      usesTransit: false,
    },
    {
      id: "reg-villager-sara-hebron",
      name: "Ibu Sara",
      biblicalKey: "sara",
      role: "matriarch",
      title: "Ibu Bangsa-Bangsa Mamre",
      story: "Mengalami mukjizat lahirnya Ishak di masa tua dan menanti janji Tuhan di perkemahan Mamre.",
      hatColor: "#f2eadb",
      shirtColor: "#be3438",
      homeX: -232,
      homeZ: -216,
      stops: [
        [-232, -216],
        [-224, -224],
        [-236, -212],
        [-214, -218],
      ],
      usesTransit: false,
    },
    {
      id: "reg-villager-ribka-hebron",
      name: "Ribka",
      biblicalKey: "ribka",
      role: "matriarch",
      title: "Penimba Air Sumur Mamre",
      story: "Melayani musafir dan sepuluh unta dengan ketulusan hati dan iman kepada pimpinan Tuhan.",
      hatColor: "#4c82d4",
      shirtColor: "#4c82d4",
      homeX: -216,
      homeZ: -226,
      stops: [
        [-216, -226],
        [-226, -228],
        [-216, -234],
        [-208, -210],
      ],
      usesTransit: false,
    },
  ];

  return { creations, paths, props, terrainZones, villagers };
}
