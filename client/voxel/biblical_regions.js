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

// 4 Stone & Cedar Causeway Bridges connecting Yerusalem (0,0) to the 4 Jesus-era regions
export const REGION_BRIDGES = Object.freeze([
  Object.freeze({
    id: "bridge-galilea",
    regionId: "galilea",
    label: "Jembatan Laut Galilea",
    axis: "x",
    sign: 1,
    startDist: 155,
    endDist: 204,
    halfWidth: 3.1,
  }),
  Object.freeze({
    id: "bridge-betlehem",
    regionId: "betlehem",
    label: "Jembatan Bukit Efrata",
    axis: "x",
    sign: -1,
    startDist: 155,
    endDist: 204,
    halfWidth: 3.1,
  }),
  Object.freeze({
    id: "bridge-samaria",
    regionId: "samaria",
    label: "Jembatan Jalan Samaria",
    axis: "z",
    sign: -1,
    startDist: 155,
    endDist: 204,
    halfWidth: 3.1,
  }),
  Object.freeze({
    id: "bridge-yordan",
    regionId: "yordan",
    label: "Jembatan Sungai Yordan",
    axis: "z",
    sign: 1,
    startDist: 155,
    endDist: 204,
    halfWidth: 3.1,
  }),
]);

export function getBridgeDeckInfo(x, z) {
  for (let i = 0; i < REGION_BRIDGES.length; i++) {
    const b = REGION_BRIDGES[i];
    const along = (b.axis === "x" ? x : z) * b.sign;
    const across = b.axis === "x" ? z : x;
    if (along >= b.startDist && along <= b.endDist && Math.abs(across) <= b.halfWidth + 0.55) {
      const rampLen = 4.5;
      let t = 1;
      if (along < b.startDist + rampLen) {
        t = Math.max(0, (along - b.startDist) / rampLen);
      } else if (along > b.endDist - rampLen) {
        t = Math.max(0, (b.endDist - along) / rampLen);
      }
      const deckY = 0.28 * (t * t * (3 - 2 * t));
      const clampedAcross = Math.max(-b.halfWidth, Math.min(b.halfWidth, across));
      return {
        onBridge: true,
        bridge: b,
        deckY,
        clampX: b.axis === "x" ? x : clampedAcross,
        clampZ: b.axis === "z" ? z : clampedAcross,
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
  // Build along +Z in Vox units (scale = 0.25m per voxel -> length 49m = 196 vox? Keep compact 0.4m scale -> 124 vox)
  const scale = 0.4;
  const v = new Vox(7101 + bridge.regionId.length * 19);
  const halfLenVox = 62; // 62 * 0.4 * 2 = 49.6m spanning [155..204] around center dist = 179.5m
  const halfWVox = 8; // 8 * 0.4 = 3.2m half-width

  // Continuous cedar plank & limestone border deck at y = 0..1 (top at y = 0.40m? Keep deck y = 0 -> top 0.28m with offset)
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
  for (let pz = -44; pz <= 44; pz += 22) {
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
  const midDist = (bridge.startDist + bridge.endDist) * 0.5;
  if (bridge.axis === "x") {
    mesh.position.set(bridge.sign * midDist, -0.12, 0);
    mesh.rotation.y = bridge.sign > 0 ? Math.PI / 2 : -Math.PI / 2;
  } else {
    mesh.position.set(0, -0.12, bridge.sign * midDist);
    mesh.rotation.y = bridge.sign > 0 ? 0 : Math.PI;
  }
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

export function buildRegionBridgesAndDecor() {
  const group = new THREE.Group();
  group.name = "biblical-regions-bridges-and-decor";

  for (const bridge of REGION_BRIDGES) {
    group.add(buildSingleBridgeMesh(bridge));
  }

  // Batched natural date palms, sycamore, and Bethlehem sheep flocks across satellite islands
  const palmProto0 = buildDatePalmMesh(0);
  const palmProto1 = buildDatePalmMesh(1);
  const sycamoreProto = buildSycamoreTreeMesh();
  const sheepProto = buildSheepClusterMesh(0);

  const staticInstances = [
    // Galilea palm & lakeside trees
    { mesh: palmProto0, x: 242, y: 0, z: -38, rotY: 0.4, scale: 1.0 },
    { mesh: palmProto1, x: 282, y: 0, z: -34, rotY: 1.7, scale: 1.1 },
    { mesh: palmProto0, x: 294, y: 0, z: 6, rotY: 2.3, scale: 0.95 },
    { mesh: palmProto1, x: 236, y: 0, z: 36, rotY: 0.9, scale: 1.05 },
    // Nazaret & Samaria olive/palm trees
    { mesh: palmProto0, x: -38, y: 0, z: -244, rotY: 1.1, scale: 0.95 },
    { mesh: palmProto1, x: 38, y: 0, z: -278, rotY: 2.6, scale: 1.05 },
    { mesh: palmProto0, x: -24, y: 0, z: -286, rotY: 0.2, scale: 1.0 },
    // Betlehem shepherd flocks & trees
    { mesh: sheepProto, x: -248, y: 0, z: 32, rotY: 0.6, scale: 1.0 },
    { mesh: sheepProto, x: -253, y: 0, z: 36, rotY: -0.9, scale: 0.92 },
    { mesh: sheepProto, x: -244, y: 0, z: 38, rotY: 2.1, scale: 0.96 },
    { mesh: palmProto0, x: -292, y: 0, z: -24, rotY: 0.8, scale: 1.0 },
    { mesh: palmProto1, x: -246, y: 0, z: -42, rotY: 2.4, scale: 0.95 },
    // Sungai Yordan & Yerikho (Kota Korma + Pohon Ara Zakeus)
    { mesh: sycamoreProto, x: 14, y: 0, z: 248, rotY: 0.3, scale: 1.08 },
    { mesh: palmProto0, x: -36, y: 0, z: 266, rotY: 1.2, scale: 1.08 },
    { mesh: palmProto1, x: 36, y: 0, z: 274, rotY: 2.8, scale: 1.12 },
    { mesh: palmProto0, x: -28, y: 0, z: 226, rotY: 0.5, scale: 1.0 },
    { mesh: palmProto1, x: 28, y: 0, z: 224, rotY: 2.0, scale: 1.02 },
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

  return {
    group,
    step(t) {
      boat1.position.y = -0.35 + Math.sin(t * 1.6) * 0.08;
      boat1.rotation.z = Math.sin(t * 1.2) * 0.04;
      boat2.position.y = -0.35 + Math.sin(t * 1.45 + 1.8) * 0.08;
      boat2.rotation.z = Math.sin(t * 1.1 + 1.4) * 0.04;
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
  ];

  const terrainZones = [
    { id: "zone-reg-galilea", biome: "meadow_clover", x: 258, z: 0, radius: 44, intensity: 0.85 },
    { id: "zone-reg-samaria", biome: "stone_plaza", x: 0, z: -258, radius: 36, intensity: 0.75 },
    { id: "zone-reg-betlehem", biome: "autumn_grove", x: -258, z: 0, radius: 42, intensity: 0.78 },
    { id: "zone-reg-yordan", biome: "sandy_shore", x: 0, z: 258, radius: 40, intensity: 0.72 },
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
  ];

  return { creations, paths, props, terrainZones, villagers };
}
