// GeminIsland — Procedural Voxel Building Interiors, Rideable Transit & Contextual Seating/Interactions.
// Pure micro-voxel rooms cached high above the island at INTERIOR_ORIGIN (y = 520) so multiplayer peers
// inside the same creation ID share the exact same physical room with zero exterior light/shadow cost.

import * as THREE from "three";
import {
  INTERACTIVE_HIT_LAYER,
} from "./interactive_games.js";
import {
  buildCharacterAvatarRig,
  sanitizeAppearance,
} from "./character_system.js";
import {
  PALETTE,
  Vox,
  buildVoxelMesh,
  getCreationFootprintRadius,
  getVoxelMaterialForLayer,
} from "./vox.js";

/**
 * Shared pocket-sanctuary world origin high above GeminIsland (`y = 520`).
 * Local interior coordinates `(localX, localY, localZ)` map to
 * `(INTERIOR_ORIGIN.x + localX, INTERIOR_ORIGIN.y + localY, INTERIOR_ORIGIN.z + localZ)`
 * with floor height `localY = 0` (`worldY = 520`) and walkable `localX, localZ` in `[-4.75, 4.75]`.
 */
export const INTERIOR_ORIGIN = Object.freeze({ x: 0, y: 520, z: 0 });

const ROOM_VOX_SCALE = 0.16;
const FINE_VOX_SCALE = 0.08;
const ROOM_HALF_WALK = 4.75;
const PLAYER_INTERIOR_RADIUS = 0.42;
const FP_DEFAULT_EYE_HEIGHT = 1.65;
const SEAT_EYE_OFFSET = 1.24;
const MAX_CACHED_ROOMS = 6;

const ARCHITECTURAL_BUILDING_RE =
  /\b(bait|kemah|tabernakel|bahtera|sinagoga|istana|rumah|menara|ruang|penginapan|lumbung|kandang|pelabuhan|gerbang|benteng|balai|gereja|kamar|perpustakaan|tambang|sanggar|gubuk|gua|kolam|sumur|taman|mezbah|kebun|pelataran|perjamuan|serambi|kubah|dermaga|pasar|bukit|lembah|tempat|perapian|tangga|pilar|kota|jemaat|pohon|temple|sanctuary|synagogue|palace|house|tower|hall|bakery|house_on_rock)\b/i;

const NON_ENTERABLE_PRIMARY_RE =
  /\b(waterfall|cataract|cascade|air\s+terjun|tepian\s+laut|oase\s+pohon\s+korma|volcano|mountain|glacier|canyon|mesa|ocean|river|fountain|statue|monument|memorial|obelisk|totem|sign|signboard|billboard|bench|chair|lamp|streetlight|postbox|mailbox|hydrant|fog\s*cloud|rain\s*cloud|balloon|skatepark|arcade|casino|slot\s*machine)\b/i;

const OPEN_AIR_DESC_EXCLUSION_RE =
  /\b(open-pit|amphitheat\w*|skateboard\s+halfpipe|outdoor\s+tasting\s+pavilion)\b/i;

const PURE_TABLETOP_GAME_KINDS = new Set([
  "tic_tac_toe",
  "connect_four",
  "whack_a_mole",
  "floor_piano",
  "simon_synth",
  "lights_out",
  "step_sequencer",
  "basketball_hoop",
  "slot_machine",
  "fireworks_mortar",
  "tesla_coil",
  "gravity_inverter",
  "marble_run",
]);

const LEADING_FLAVOR_PREFIX_RE = /^(?:the|a|an|di|ke|dari)\s+/i;

const MINI_GAME_PLAY_KINDS = new Set([
  "tic_tac_toe",
  "connect_four",
  "whack_a_mole",
  "floor_piano",
  "simon_synth",
  "lights_out",
  "step_sequencer",
  "basketball_hoop",
  "slot_machine",
]);

// ─── WebAudio Micro-Synth for Biblical Interior Props ────────────────────────
let interiorAudioCtx = null;

function ensureAudio() {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  if (!interiorAudioCtx) {
    try {
      interiorAudioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (interiorAudioCtx.state === "suspended") {
    interiorAudioCtx.resume().catch(() => {});
  }
  return interiorAudioCtx;
}

function playChime(freqs, stepSec = 0.065, dur = 0.16, type = "triangle", peak = 0.055) {
  const ctx = ensureAudio();
  if (!ctx || ctx.state !== "running") return;
  try {
    freqs.forEach((freq, idx) => {
      const t0 = ctx.currentTime + idx * stepSec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(50, freq), t0);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(peak, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    });
  } catch {
    // Ignore audio context edge errors
  }
}

function playSoftNoise(dur = 0.18, peak = 0.035) {
  const ctx = ensureAudio();
  if (!ctx || ctx.state !== "running") return;
  try {
    const sr = ctx.sampleRate;
    const len = Math.max(256, Math.floor(sr * dur));
    const buf = ctx.createBuffer(1, len, sr);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp((-i / len) * 3.4);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const gain = ctx.createGain();
    const t0 = ctx.currentTime;
    gain.gain.setValueAtTime(peak, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(t0);
  } catch {
    // Ignore
  }
}

// ─── Math & Naming Helpers ───────────────────────────────────────────────────
function wrapPi(rad) {
  let a = Number(rad) || 0;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function hashString(str) {
  const s = String(str || "");
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 1;
}

function shortenActionNoun(rawName, fallback = "Bangunan", maxWords = 3) {
  let s = String(rawName || "")
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^\w\s'&-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!s) return fallback;

  let words = s.split(" ");
  while (words.length > maxWords && LEADING_FLAVOR_PREFIX_RE.test(words.join(" "))) {
    words.shift();
  }
  if (words.length > maxWords) {
    words = words.slice(0, maxWords);
  }
  const joined = words.join(" ").trim();
  return joined || fallback;
}

function resolveVehicleDisplayName(ent, isSecondary = false) {
  const creation = ent?.data || {};
  const rawName = String(creation.name || creation.blueprint?.name || "").trim();
  void isSecondary;
  return shortenActionNoun(rawName, "Kendaraan", 2);
}

// ─── Export 2: Enterable Creation Classifier ─────────────────────────────────
/**
 * Returns `true` for all enterable Biblical buildings & architectural structures.
 * Excludes moving vehicles, wandering creatures, floating sky wonders, and pure outdoor natural landforms.
 */
export function canEnterCreation(creation) {
  if (!creation || typeof creation !== "object") return false;
  if (creation.id === "__city_sign__") return false;

  const bType = creation.behavior?.type || "";
  if (
    bType === "vehicle_route" ||
    bType === "wander" ||
    bType === "fly_circle" ||
    bType === "water_float"
  ) {
    return false;
  }

  const cat = String(creation.category || creation.blueprint?.category || "").toLowerCase();
  if (
    cat === "prop" ||
    cat === "vehicle" ||
    cat === "creature" ||
    cat === "aircraft" ||
    cat === "watercraft" ||
    cat === "flora"
  ) {
    return false;
  }

  const scaleClass = String(creation.scaleClass || creation.blueprint?.scaleClass || "medium");
  if (scaleClass === "tiny") return false;

  const interactionKind = creation.blueprint?.interaction?.kind || "";
  if (interactionKind && PURE_TABLETOP_GAME_KINDS.has(interactionKind)) {
    return false;
  }

  // Every grounded Biblical story building in our world is explicitly enterable!
  if (creation.creatorPrompt === "biblical_story_building_v1" && cat === "building") {
    return true;
  }

  const stats = creation.blueprint?.stats || {};
  const footprintX = Number(stats.footprintX ?? 14);
  const footprintZ = Number(stats.footprintZ ?? 14);
  const heightVoxels = Number(stats.heightVoxels ?? stats.maxY ?? 14);

  const name = String(creation.name || creation.blueprint?.name || "");
  const desc = String(creation.description || creation.blueprint?.description || "");
  const activity = String(creation.behavior?.activity || "");
  const fullText = `${name} ${desc} ${activity} ${cat}`;

  if (NON_ENTERABLE_PRIMARY_RE.test(name) || OPEN_AIR_DESC_EXCLUSION_RE.test(desc)) {
    return false;
  }

  if (cat === "building") {
    return footprintX >= 8 && footprintZ >= 8 && heightVoxels >= 8;
  }

  if (bType === "landmark") {
    if (footprintX < 10 || footprintZ < 10 || heightVoxels < 10) return false;
    return ARCHITECTURAL_BUILDING_RE.test(fullText);
  }

  return false;
}

// ─── Export 3: Building Doorway World Trigger ────────────────────────────────
/**
 * Computes exterior doorway & exit pose right outside a building's front (`+Z`) collision circle.
 * `exitYaw` uses Three.js `fpCamera` convention (`fwd = (-sin(yaw), -cos(yaw))`), facing outward away from the building.
 */
export function getBuildingDoorwayTrigger(ent) {
  if (!ent) return null;
  const creation = ent.data || ent;
  const ex = Number(ent.x ?? creation?.x ?? 0);
  const ez = Number(ent.z ?? creation?.z ?? 0);
  const eyaw =
    typeof ent.yaw === "number"
      ? ent.yaw
      : typeof creation?.behavior?.facingYaw === "number"
        ? creation.behavior.facingYaw
        : Number(creation?.yaw || 0);

  const footprintR =
    Number(ent.footprintRadius) ||
    getCreationFootprintRadius(
      creation?.scaleClass || creation?.blueprint?.scaleClass || "medium",
      creation?.blueprint?.stats?.footprintX ?? 14,
      creation?.blueprint?.stats?.footprintZ ?? 14,
    ) ||
    3.4;

  // Blueprints face local +Z -> world (+sin(eyaw), +cos(eyaw))
  const frontX = Math.sin(eyaw);
  const frontZ = Math.cos(eyaw);

  const doorDist = footprintR + 0.62;
  const exitDist = footprintR + 1.25;
  const doorX = ex + frontX * doorDist;
  const doorZ = ez + frontZ * doorDist;
  const exitX = ex + frontX * exitDist;
  const exitZ = ez + frontZ * exitDist;
  const exitYaw = Math.atan2(-(exitX - ex), -(exitZ - ez));

  return {
    creationId: ent.id || creation?.id || "",
    name: creation?.name || creation?.blueprint?.name || "Bangunan",
    doorX,
    doorZ,
    exitX,
    exitZ,
    exitYaw,
    buildingYaw: eyaw,
    footprintRadius: footprintR,
    triggerRadius: 4.1,
  };
}

// ─── Biblical Interior Theme & Palette Extraction ────────────────────────────
function classifyInteriorTheme(creation) {
  const name = String(creation?.name || creation?.blueprint?.name || "");
  const desc = String(creation?.description || creation?.blueprint?.description || "");
  const act = String(creation?.behavior?.activity || "");
  const text = `${name} ${act} ${desc}`;

  if (/\b(bahtera|nuh|ararat|dermaga|perahu|pelabuhan|yope|jala|ikan)\b/i.test(name)) {
    return "noah_ark";
  }
  if (/\b(kandang|palungan|gembala|efrata|betlehem|majus)\b/i.test(name) && !/\b(roti|menara\s+langit)\b/i.test(name)) {
    return "bethlehem_stable";
  }
  if (/\b(tabernakel|kemah\s+pertemuan|obed-edom|silo|hana|midian|yitro|hebron|manna)\b/i.test(name)) {
    return "tabernacle_tent";
  }
  if (/\b(bait\s+suci|bait\s+allah|salomo|maha\s+kudus|efesus|persembahan|peser|simson|simeon|yesaya\s+6|tangga\s+yakub|betel)\b/i.test(name)) {
    return "temple_sanctuary";
  }
  if (/\b(sinagoga|gulungan|kitab|berea|ezra|taurat|amsal|perpustakaan|naskah|yosia|pasar\s+gerbang\s+efraim)\b/i.test(name)) {
    return "synagogue_scroll";
  }
  if (/\b(roti|jelai|gandum|lumbung|pengirikan|arauna|rut|madu|betsaida|penabur)\b/i.test(name)) {
    return "bread_bakery";
  }
  if (/\b(kolam|sumur|siloam|betesda|gihon|yakub|bersyeba|getsemani|firdaus|pison|delima|rempah|natanael|arimatea|naaman|miriam|kaleb|ela)\b/i.test(name)) {
    return "pool_well";
  }
  if (/\b(istana|harpa|asaf|daud|takhta|mefiboset|kornelius|anak\s+hilang|pesta\s+raja)\b/i.test(name) && !/\b(gerbang|menara)\b/i.test(name)) {
    return "palace_throne";
  }
  if (/\b(gerbang|menara|benteng|babel|sinear|sekhem|nain|sardis|pergamus|filadelfia|zaitun|langit|habakuk|kereta\s+kuda)\b/i.test(name)) {
    return "watchtower_gate";
  }
  if (/\b(periuk|tambang|timna|tenun|ungu|lidia|dorkas|tabita|sarfat|perapian|pemurnian|tiatira|anggur|zaitun\s+tekoa|haram|laban)\b/i.test(name)) {
    return "potter_craft";
  }
  if (/\b(mezbah|karmel|daniel|gilgal|hermon|mazmur\s+23|tiberias|patmos|zakharia|elisabet|pelita\s+sepuluh\s+gadis|smirna)\b/i.test(name)) {
    return "altar_prayer";
  }
  if (/\b(ruang\s+atas|perjamuan|penginapan|samaria|tukang\s+kayu|maria|yudas|betania|matius|emaus|samuel|ramah|filemon|yairus|laodikia|barzilai)\b/i.test(name)) {
    return "upper_room";
  }

  // Fallback scan across full text
  if (/\b(bahtera|perahu|kapal|nuh)\b/i.test(text)) return "noah_ark";
  if (/\b(tabernakel|kemah|peti|tabut)\b/i.test(text)) return "tabernacle_tent";
  if (/\b(bait|kudus|menorah|ukupan)\b/i.test(text)) return "temple_sanctuary";
  if (/\b(gulungan|sinagoga|taurat|kitab)\b/i.test(text)) return "synagogue_scroll";
  if (/\b(kolam|sumur|mata\s+air|taman|kebun|sungai)\b/i.test(text)) return "pool_well";
  if (/\b(roti|gandum|lumbung|jelai|tepung)\b/i.test(text)) return "bread_bakery";
  if (/\b(takhta|istana|harpa|raja)\b/i.test(text)) return "palace_throne";
  if (/\b(menara|gerbang|benteng|sangkakala)\b/i.test(text)) return "watchtower_gate";
  if (/\b(mezbah|api|doa|karmel)\b/i.test(text)) return "altar_prayer";
  if (/\b(palungan|kandang|domba|gembala)\b/i.test(text)) return "bethlehem_stable";
  if (/\b(periuk|tembikar|tenun|tembaga|tungku)\b/i.test(text)) return "potter_craft";
  return "upper_room";
}

const THEME_DEFAULTS = {
  temple_sanctuary: {
    wall: "#f5efe0",
    wainscot: "#8b5630",
    floorA: "#efe7d4",
    floorB: "#dac9aa",
    accent: "#b8363a",
    accent2: "#efc04a",
    rafter: "#6e4223",
    lightHex: 0xffe2a8,
  },
  tabernacle_tent: {
    wall: "#3a5b94",
    wainscot: "#6e4726",
    floorA: "#dec698",
    floorB: "#ccb07e",
    accent: "#be3438",
    accent2: "#f0c24c",
    rafter: "#5c391c",
    lightHex: 0xffd796,
  },
  noah_ark: {
    wall: "#b37c46",
    wainscot: "#6d4423",
    floorA: "#9e6938",
    floorB: "#87562b",
    accent: "#58ad52",
    accent2: "#f4c44e",
    rafter: "#513018",
    lightHex: 0xffdca4,
  },
  bethlehem_stable: {
    wall: "#dfd3bc",
    wainscot: "#7a5435",
    floorA: "#d8b46c",
    floorB: "#bd9752",
    accent: "#c9853b",
    accent2: "#ffe896",
    rafter: "#5c3b20",
    lightHex: 0xffe4a0,
  },
  synagogue_scroll: {
    wall: "#f5efe2",
    wainscot: "#96744c",
    floorA: "#e6dbc4",
    floorB: "#d2c3a6",
    accent: "#9a363c",
    accent2: "#d8a846",
    rafter: "#6e4c2c",
    lightHex: 0xffe5b8,
  },
  bread_bakery: {
    wall: "#f3e7d0",
    wainscot: "#9c663b",
    floorA: "#d2ad7d",
    floorB: "#bf9766",
    accent: "#c86d49",
    accent2: "#f0c24c",
    rafter: "#6f4625",
    lightHex: 0xffd699,
  },
  pool_well: {
    wall: "#f2ece0",
    wainscot: "#b8a684",
    floorA: "#e8dfc8",
    floorB: "#d6cab0",
    accent: "#3d8fc4",
    accent2: "#6aa85c",
    rafter: "#7c5838",
    lightHex: 0xfff0cc,
  },
  palace_throne: {
    wall: "#f6f0e4",
    wainscot: "#8d5832",
    floorA: "#f0e9da",
    floorB: "#d8cdb8",
    accent: "#9c2f3b",
    accent2: "#f2c144",
    rafter: "#663e22",
    lightHex: 0xffe4aa,
  },
  watchtower_gate: {
    wall: "#e2d7c2",
    wainscot: "#9c8d74",
    floorA: "#cfc3aa",
    floorB: "#bcb095",
    accent: "#be3438",
    accent2: "#d9a74a",
    rafter: "#63462c",
    lightHex: 0xffdaa0,
  },
  potter_craft: {
    wall: "#ebd9bd",
    wainscot: "#8c5735",
    floorA: "#c29362",
    floorB: "#ae7f50",
    accent: "#b8583c",
    accent2: "#7a4e8c",
    rafter: "#5c3920",
    lightHex: 0xffd194,
  },
  altar_prayer: {
    wall: "#eae0cd",
    wainscot: "#94846b",
    floorA: "#d8ccb4",
    floorB: "#c5b79c",
    accent: "#d66036",
    accent2: "#f0c24c",
    rafter: "#614228",
    lightHex: 0xffdb9c,
  },
  upper_room: {
    wall: "#f3ead8",
    wainscot: "#825534",
    floorA: "#caa16e",
    floorB: "#b68c5a",
    accent: "#9c3e3c",
    accent2: "#d9a74a",
    rafter: "#633f24",
    lightHex: 0xffd79b,
  },
};

function extractRoomPalette(creation, theme) {
  const base = { ...(THEME_DEFAULTS[theme] || THEME_DEFAULTS.upper_room) };
  const rawPal = creation?.blueprint?.palette;
  if (!rawPal || typeof rawPal !== "object") return base;

  const hsl = { h: 0, s: 0, l: 0 };
  const cTmp = new THREE.Color();
  let bestAccent = null;
  let bestAccentScore = 0.22;
  let bestWall = null;
  let bestWallScore = 0;
  let bestTrim = null;
  let bestTrimScore = 0;

  for (const [k, rawVal] of Object.entries(rawPal)) {
    if (typeof rawVal !== "string") continue;
    const hex = PALETTE[rawVal] || rawVal;
    try {
      cTmp.set(hex);
    } catch {
      continue;
    }
    cTmp.getHSL(hsl);
    const keyLower = k.toLowerCase();
    if (/glass|glow|fire|lava|flame|eye|black|pitch|rainbow/.test(keyLower)) continue;

    if (hsl.s > bestAccentScore && hsl.l > 0.24 && hsl.l < 0.76) {
      bestAccentScore = hsl.s;
      bestAccent = `#${cTmp.getHexString()}`;
    }
    if (
      (/plaster|cream|marble|limestone|linen|sand/.test(keyLower) || (hsl.l > 0.7 && hsl.s < 0.34)) &&
      hsl.l > bestWallScore
    ) {
      bestWallScore = hsl.l;
      cTmp.lerp(new THREE.Color(base.wall), 0.52);
      bestWall = `#${cTmp.getHexString()}`;
    }
    if (
      (/cedar|timber|wood|bronze|stone/.test(keyLower) || (hsl.l >= 0.16 && hsl.l <= 0.45 && hsl.s < 0.55)) &&
      hsl.l > bestTrimScore
    ) {
      bestTrimScore = hsl.l;
      bestTrim = `#${cTmp.getHexString()}`;
    }
  }

  if (bestAccent) base.accent = bestAccent;
  if (bestWall && theme !== "tabernacle_tent" && theme !== "noah_ark") base.wall = bestWall;
  if (bestTrim) base.wainscot = bestTrim;
  return base;
}

// ─── Procedural Biblical Voxel Room Builder ──────────────────────────────────
function buildDoorstepMatPrototype() {
  const v = new Vox(1409);
  v.box(-6, 0, -3, 6, 1, 3, "woodDark");
  v.box(-5, 0, -2, 5, 1, 2, "#c89b62");
  for (const [cx, cz] of [[-6, -3], [5, -3], [-6, 2], [5, 2]]) {
    v.put(cx, 0, cz, "warmGlow", 0.95);
  }
  const mesh = buildVoxelMesh(v, {
    scale: 0.105,
    castShadow: false,
    receiveShadow: true,
    depthLayer: 3,
  });
  return mesh.geometry;
}

function addCedarBench(vox, x0, z0, x1, z1, backSide, seatCol = "oak", backCol = "woodDark", cushionCol = null) {
  vox.box(x0, 0, z0, x1, 3, z1, cushionCol || seatCol);
  if (backSide === "-z") vox.box(x0, 3, z1 - 1, x1, 7, z1, backCol);
  else if (backSide === "+z") vox.box(x0, 3, z0, x1, 7, z0 + 1, backCol);
  else if (backSide === "+x") vox.box(x0, 3, z0, x0 + 1, 7, z1, backCol);
  else if (backSide === "-x") vox.box(x1 - 1, 3, z0, x1, 7, z1, backCol);
}

function addVoxelStool(vox, gx, gz, legCol, topCol) {
  vox.box(gx, 0, gz, gx + 1, 3, gz + 1, legCol);
  vox.box(gx - 1, 3, gz - 1, gx + 2, 4, gz + 2, topCol);
}

function addOliveTreePot(vox, gx, gz, potCol = "terracotta") {
  vox.box(gx - 2, 0, gz - 2, gx + 2, 3, gz + 2, potCol);
  vox.box(gx - 1, 3, gz - 1, gx + 1, 4, gz + 1, "soilDark");
  vox.box(gx, 4, gz, gx + 1, 8, gz + 1, "woodDark");
  vox.sphere(gx + 0.5, 9.5, gz + 0.5, 3.0, 2.5, 3.0, "leaf");
  vox.sphere(gx + 1.5, 8.6, gz + 1.0, 1.9, 1.6, 1.9, "leafLight");
}

function addBiblicalLamb(fineVox, fx, fy, fz, dir = 1) {
  // Woolly voxel lamb in fineVox (0.08m units)
  fineVox.box(fx - 2, fy, fz - 1, fx - 1, fy + 2, fz, "charcoal");
  fineVox.box(fx + 1, fy, fz - 1, fx + 2, fy + 2, fz, "charcoal");
  fineVox.box(fx - 2, fy, fz + 2, fx - 1, fy + 2, fz + 3, "charcoal");
  fineVox.box(fx + 1, fy, fz + 2, fx + 2, fy + 2, fz + 3, "charcoal");
  fineVox.box(fx - 2, fy + 2, fz - 2, fx + 3, fy + 6, fz + 4, "#f7f3e8");
  const headZ = dir > 0 ? fz + 4 : fz - 4;
  fineVox.box(fx - 1, fy + 4, headZ, fx + 2, fy + 7, headZ + 2, "#3a2e28");
}

function addClayAmphora(fineVox, fx, fy, fz, col = "terracotta") {
  fineVox.box(fx - 1, fy, fz - 1, fx + 2, fy + 1, fz + 2, col);
  fineVox.box(fx - 2, fy + 1, fz - 2, fx + 3, fy + 5, fz + 3, col);
  fineVox.box(fx - 1, fy + 5, fz - 1, fx + 2, fy + 7, fz + 2, col);
  fineVox.box(fx - 1, fy + 7, fz - 1, fx + 2, fy + 8, fz + 2, "#c89558");
}

function addTorahScroll(fineVox, fx, fy, fz, parchmentCol = "#f6ebd2") {
  fineVox.box(fx - 3, fy, fz - 1, fx - 2, fy + 2, fz + 2, "woodDark");
  fineVox.box(fx + 2, fy, fz - 1, fx + 3, fy + 2, fz + 2, "woodDark");
  fineVox.box(fx - 2, fy, fz - 1, fx + 2, fy + 1, fz + 2, parchmentCol, 0.25);
}

// ─── Prominent Biblical NPC Cast & Per-Theme Placement ───────────────────────
const BIBLICAL_INTERIOR_NPCS = {
  musa: {
    name: "Nabi Musa",
    roleTitle: "Pembawa Taurat Allah",
    quotes: [
      "Jangan takut, berdirilah tetap dan lihatlah keselamatan dari Tuhan hari ini!",
      "Dengan tiang awan di siang hari dan tiang api di malam hari, Tuhan menuntun umat-Nya.",
      "Kasihilah Tuhan, Allahmu, dengan segenap hatimu dan dengan segenap jiwamu.",
    ],
    appearance: {
      skin: "#d99866",
      hairStyle: "patriarch",
      hairColor: "#e4e7ed",
      hatStyle: "shepherd_wrap",
      hatColor: "#f2eadb",
      eyeStyle: "beard_prophet",
      accessory: "tablets",
      accessoryColor: "#c5ccd4",
      topStyle: "prophet_robe",
      topColor: "#c86d49",
      bottomStyle: "long_robe",
      bottomColor: "#6e553e",
      shoeColor: "#6e4328",
    },
  },
  harun: {
    name: "Imam Harun",
    roleTitle: "Imam Besar Israel",
    quotes: [
      "Tuhan memberkati engkau dan melindungi engkau dengan wajah-Nya yang bercahaya.",
      "Pelita kudus dan ukupan di Ruang Kudus mengingatkan kita akan hadirat Tuhan.",
      "Damai sejahtera Tuhan menyertai langkah setiap orang yang datang berdoa.",
    ],
    appearance: {
      skin: "#d99866",
      hairStyle: "patriarch",
      hairColor: "#e4e7ed",
      hatStyle: "turban",
      hatColor: "#fcfaf5",
      eyeStyle: "beard_prophet",
      accessory: "staff",
      accessoryColor: "#f4c44e",
      topStyle: "royal_mantle",
      topColor: "#2f5696",
      bottomStyle: "long_robe",
      bottomColor: "#fcfaf5",
      shoeColor: "#d9a74a",
    },
  },
  miriam: {
    name: "Nabiah Miriam",
    roleTitle: "Pemimpin Pujian Israel",
    quotes: [
      "Menyanyilah bagi Tuhan, sebab Ia tinggi luhur dan penuh kesetiaan!",
      "Tuhan adalah kekuatanku dan mazmurku, Dialah yang menjadi keselamatanku.",
      "Setiap langkah di padang gurun penuh penyertaan bila hati terus bersyukur.",
    ],
    appearance: {
      skin: "#d99866",
      hairStyle: "long",
      hairColor: "#242024",
      hatStyle: "veil",
      hatColor: "#7a56b8",
      eyeStyle: "happy",
      accessory: "tambourine",
      accessoryColor: "#f4c44e",
      topStyle: "prophet_robe",
      topColor: "#f2eadb",
      bottomStyle: "long_robe",
      bottomColor: "#7a56b8",
      shoeColor: "#8f5e36",
    },
  },
  nuh: {
    name: "Nuh",
    roleTitle: "Pembangun Bahtera Iman",
    quotes: [
      "Merpati membawa daun zaitun segar — tanda janji pemulihan Tuhan tidak pernah gagal.",
      "Pelangi di awan menjadi tanda perjanjian kekal antara Allah dengan bumi.",
      "Ketaatan hari demi hari membangun perlindungan bahkan sebelum hujan turun.",
    ],
    appearance: {
      skin: "#c27d4c",
      hairStyle: "patriarch",
      hairColor: "#e4e7ed",
      hatStyle: "none",
      hatColor: "#6e553e",
      eyeStyle: "beard_prophet",
      accessory: "staff",
      accessoryColor: "#8f5e36",
      topStyle: "sackcloth",
      topColor: "#6e553e",
      bottomStyle: "long_robe",
      bottomColor: "#543927",
      shoeColor: "#4a3121",
    },
  },
  daud: {
    name: "Raja Daud",
    roleTitle: "Pemazmur & Raja Sion",
    quotes: [
      "Tuhan adalah gembalaku, takkan kekurangan aku; Ia membaringkan aku di padang berumput hijau.",
      "Satu hal telah kuminta kepada Tuhan: diam di rumah-Nya seumur hidupku.",
      "Pujilah Tuhan dengan kecapi dan harpa, sebab kasih setia-Nya untuk selama-lamanya!",
    ],
    appearance: {
      skin: "#eab586",
      hairStyle: "curly",
      hairColor: "#6e4326",
      hatStyle: "crown",
      hatColor: "#f4c44e",
      eyeStyle: "beard_wise",
      accessory: "harp",
      accessoryColor: "#f4c44e",
      topStyle: "royal_mantle",
      topColor: "#be3438",
      bottomStyle: "long_robe",
      bottomColor: "#2f5696",
      shoeColor: "#d9a74a",
    },
  },
  salomo: {
    name: "Raja Salomo",
    roleTitle: "Raja Pembangun Bait Suci",
    quotes: [
      "Takut akan Tuhan adalah permulaan pengetahuan dan sumber segala hikmat.",
      "Rumah ini kudirikan bagi nama Tuhan, agar setiap doa dari segala bangsa didengar dari surga.",
      "Percayalah kepada Tuhan dengan segenap hatimu, dan jangan bersandar kepada pengertianmu sendiri.",
    ],
    appearance: {
      skin: "#d99866",
      hairStyle: "prophet",
      hairColor: "#242024",
      hatStyle: "crown",
      hatColor: "#f4c44e",
      eyeStyle: "beard_wise",
      accessory: "scroll",
      accessoryColor: "#f4c44e",
      topStyle: "royal_mantle",
      topColor: "#7a56b8",
      bottomStyle: "long_robe",
      bottomColor: "#7a3b34",
      shoeColor: "#d9a74a",
    },
  },
  ester: {
    name: "Ratu Ester",
    roleTitle: "Ratu Pemberani",
    quotes: [
      "Siapa tahu, mungkin justru untuk saat seperti inilah engkau beroleh kedudukan ini.",
      "Doa dan puasa menyatukan hati umat ketika menghadapi badai yang berat.",
      "Keberanian sejati lahir dari kasih kepada Tuhan dan sesama.",
    ],
    appearance: {
      skin: "#fae0cb",
      hairStyle: "long",
      hairColor: "#242024",
      hatStyle: "crown",
      hatColor: "#f4c44e",
      eyeStyle: "gentle",
      accessory: "sash",
      accessoryColor: "#f4c44e",
      topStyle: "royal_mantle",
      topColor: "#7a56b8",
      bottomStyle: "long_robe",
      bottomColor: "#5b4a73",
      shoeColor: "#d9a74a",
    },
  },
  daniel: {
    name: "Nabi Daniel",
    roleTitle: "Nabi Doa & Hikmat",
    quotes: [
      "Tiga kali sehari jendela terbuka ke arah Yerusalem — doa tidak pernah terhalang oleh jarak.",
      "Allah kita sanggup menutup mulut singa dan melepaskan orang yang berharap kepada-Nya.",
      "Orang-orang bijaksana akan bercahaya seperti cahaya cakrawala.",
    ],
    appearance: {
      skin: "#eab586",
      hairStyle: "prophet",
      hairColor: "#3f2a1d",
      hatStyle: "none",
      hatColor: "#7a56b8",
      eyeStyle: "beard_wise",
      accessory: "scroll",
      accessoryColor: "#8f5e36",
      topStyle: "prophet_robe",
      topColor: "#2f5696",
      bottomStyle: "long_robe",
      bottomColor: "#5b4a73",
      shoeColor: "#6e4328",
    },
  },
  elia: {
    name: "Nabi Elia",
    roleTitle: "Nabi Gunung Karmel",
    quotes: [
      "Tuhan bukan hanya dalam badai dan api, Ia juga berbisik dalam angin sepoi-sepoi basa.",
      "Berbaliklah kepada Tuhan dengan segenap hati, maka Ia menjawab dengan kuasa-Nya.",
      "Tepung dalam tempayan dan minyak dalam buli-buli tidak akan habis oleh pemeliharaan-Nya.",
    ],
    appearance: {
      skin: "#c27d4c",
      hairStyle: "patriarch",
      hairColor: "#8e8f96",
      hatStyle: "none",
      hatColor: "#c86d49",
      eyeStyle: "beard_prophet",
      accessory: "staff",
      accessoryColor: "#8f5e36",
      topStyle: "sackcloth",
      topColor: "#6e553e",
      bottomStyle: "long_robe",
      bottomColor: "#543927",
      shoeColor: "#4a3121",
    },
  },
  yeremia: {
    name: "Nabi Yeremia",
    roleTitle: "Saksi Tukang Periuk",
    quotes: [
      "Seperti tanah liat di tangan penjunan, demikianlah hidup kita dibentuk Tuhan dengan sabar.",
      "Tuhan merancang rancangan damai sejahtera, bukan rancangan kecelakaan, untuk hari depan yang penuh harapan.",
      "Apabila engkau mencari Tuhan dengan segenap hati, engkau akan menemui-Nya.",
    ],
    appearance: {
      skin: "#d99866",
      hairStyle: "prophet",
      hairColor: "#543927",
      hatStyle: "shepherd_wrap",
      hatColor: "#cbb894",
      eyeStyle: "beard_wise",
      accessory: "scroll",
      accessoryColor: "#8f5e36",
      topStyle: "prophet_robe",
      topColor: "#c86d49",
      bottomStyle: "long_robe",
      bottomColor: "#6e553e",
      shoeColor: "#6e4328",
    },
  },
  rut: {
    name: "Rut",
    roleTitle: "Pemungut Gandum Setia",
    quotes: [
      "Ke mana engkau pergi, ke situ jugalah aku pergi; bangsamu adalah bangsaku, Allahmu adalah Allahku.",
      "Di ladang Betlehem, kerja keras yang setia dipertemukan dengan kemurahan hati Tuhan.",
      "Berlindunglah di bawah sayap Tuhan, karena Ia memberi upah yang penuh.",
    ],
    appearance: {
      skin: "#eab586",
      hairStyle: "braided",
      hairColor: "#3f2a1d",
      hatStyle: "shepherd_wrap",
      hatColor: "#d9a74a",
      eyeStyle: "gentle",
      accessory: "none",
      accessoryColor: "#c86d49",
      topStyle: "shepherd_tunic",
      topColor: "#c86d49",
      bottomStyle: "tunic_skirt",
      bottomColor: "#cbb894",
      shoeColor: "#8f5e36",
    },
  },
  maria: {
    name: "Maria",
    roleTitle: "Ibu Yesus",
    quotes: [
      "Jiwaku memuliakan Tuhan, dan hatiku bergembira karena Allah, Juruselamatku!",
      "Simpanlah segala perkara dan firman Tuhan dengan tenang di dalam hatimu.",
      "Sesungguhnya aku ini adalah hamba Tuhan; jadilah padaku menurut perkataan-Mu.",
    ],
    appearance: {
      skin: "#f4cba6",
      hairStyle: "long",
      hairColor: "#3f2a1d",
      hatStyle: "veil",
      hatColor: "#4c82d4",
      eyeStyle: "gentle",
      accessory: "none",
      accessoryColor: "#fcfaf5",
      topStyle: "prophet_robe",
      topColor: "#fcfaf5",
      bottomStyle: "long_robe",
      bottomColor: "#2f5696",
      shoeColor: "#c9935b",
    },
  },
  yusuf_nazaret: {
    name: "Yusuf Nazaret",
    roleTitle: "Tukang Kayu Nazaret",
    quotes: [
      "Dari bengkel kayu di Nazaret hingga palungan Betlehem, ketaatan menjaga keluarga kudus.",
      "Lakukan setiap pekerjaan dengan jujur, tekun, dan rasa hormat di hadapan Tuhan.",
      "Ketika Tuhan memberi petunjuk di dalam doa, langkahkan kaki tanpa ragu.",
    ],
    appearance: {
      skin: "#d99866",
      hairStyle: "short",
      hairColor: "#3f2a1d",
      hatStyle: "shepherd_wrap",
      hatColor: "#cbb894",
      eyeStyle: "beard_wise",
      accessory: "staff",
      accessoryColor: "#8f5e36",
      topStyle: "shepherd_tunic",
      topColor: "#6e553e",
      bottomStyle: "shepherd_pants",
      bottomColor: "#543927",
      shoeColor: "#4a3121",
    },
  },
  yusuf_mesir: {
    name: "Yusuf",
    roleTitle: "Pengelola Lumbung Mesir",
    quotes: [
      "Kamu mereka-rekakan yang jahat terhadap aku, tetapi Allah mereka-rekakannya untuk kebaikan.",
      "Di masa kelimpahan, bersiaplah dengan bijaksana agar dapat menjadi berkat bagi sesama.",
      "Pengampunan membebaskan hati dan memulihkan persaudaraan yang retak.",
    ],
    appearance: {
      skin: "#eab586",
      hairStyle: "short",
      hairColor: "#242024",
      hatStyle: "turban",
      hatColor: "#f4c44e",
      eyeStyle: "happy",
      accessory: "sash",
      accessoryColor: "#4c82d4",
      topStyle: "multicolor",
      topColor: "#be3438",
      bottomStyle: "long_robe",
      bottomColor: "#2f5696",
      shoeColor: "#d9a74a",
    },
  },
  simeon: {
    name: "Simeon",
    roleTitle: "Penunggu Penghiburan Israel",
    quotes: [
      "Mataku telah melihat keselamatan yang dari pada-Mu, terang bagi segala bangsa!",
      "Penantian yang setia di Bait Allah selalu berujung pada sukacita janji-Nya.",
      "Kiranya damai sejahtera dari Yerusalem menyertai perjalananmu hari ini.",
    ],
    appearance: {
      skin: "#f4cba6",
      hairStyle: "patriarch",
      hairColor: "#e4e7ed",
      hatStyle: "turban",
      hatColor: "#f2eadb",
      eyeStyle: "beard_prophet",
      accessory: "scroll",
      accessoryColor: "#d9a74a",
      topStyle: "prophet_robe",
      topColor: "#f2eadb",
      bottomStyle: "long_robe",
      bottomColor: "#e6dcc8",
      shoeColor: "#8f5e36",
    },
  },
  yohanes_pembaptis: {
    name: "Yohanes Pembaptis",
    roleTitle: "Penyeru di Sungai Yordan",
    quotes: [
      "Persiapkanlah jalan untuk Tuhan, luruskanlah jalan bagi-Nya!",
      "Lihatlah Anak Domba Allah, yang menghapus dosa dunia!",
      "Ia harus makin besar, tetapi aku harus makin kecil.",
    ],
    appearance: {
      skin: "#c27d4c",
      hairStyle: "nazirite",
      hairColor: "#3f2a1d",
      hatStyle: "none",
      hatColor: "#6e553e",
      eyeStyle: "beard_prophet",
      accessory: "staff",
      accessoryColor: "#8f5e36",
      topStyle: "sackcloth",
      topColor: "#6e553e",
      bottomStyle: "tunic_skirt",
      bottomColor: "#543927",
      shoeColor: "#4a3121",
    },
  },
  petrus: {
    name: "Rasul Petrus",
    roleTitle: "Penjala Manusia",
    quotes: [
      "Tuhan, kepada siapakah kami akan pergi? Perkataan-Mu adalah perkataan hidup yang kekal.",
      "Di tepi Danau Galilea, Yesus memanggil kami meninggalkan jala untuk mengikut Dia.",
      "Serahkanlah segala kekuatiranmu kepada-Nya, sebab Ia yang memelihara kamu!",
    ],
    appearance: {
      skin: "#d99866",
      hairStyle: "curly",
      hairColor: "#3f2a1d",
      hatStyle: "none",
      hatColor: "#2f5696",
      eyeStyle: "beard_wise",
      accessory: "staff",
      accessoryColor: "#8f5e36",
      topStyle: "fisherman",
      topColor: "#4c82d4",
      bottomStyle: "cuffed_linen",
      bottomColor: "#cbb894",
      shoeColor: "#6e4328",
    },
  },
  yohanes_rasul: {
    name: "Rasul Yohanes",
    roleTitle: "Rasul Kasih",
    quotes: [
      "Marilah kita saling mengasihi, sebab kasih itu berasal dari Allah.",
      "Terang itu bercahaya di dalam kegelapan, dan kegelapan itu tidak menguasainya.",
      "Kasih yang sempurna melenyapkan ketakutan dan memenuhi hati dengan damai.",
    ],
    appearance: {
      skin: "#f4cba6",
      hairStyle: "long",
      hairColor: "#543927",
      hatStyle: "none",
      hatColor: "#f2eadb",
      eyeStyle: "gentle",
      accessory: "scroll",
      accessoryColor: "#f4c44e",
      topStyle: "prophet_robe",
      topColor: "#be3438",
      bottomStyle: "long_robe",
      bottomColor: "#e6dcc8",
      shoeColor: "#8f5e36",
    },
  },
  perempuan_samaria: {
    name: "Perempuan Samaria",
    roleTitle: "Saksi Sumur Yakub",
    quotes: [
      "Barangsiapa minum air yang diberikan Yesus, ia tidak akan haus lagi untuk selama-lamanya!",
      "Di Sumur Yakub ini aku belajar bahwa Allah mencari penyembah dalam roh dan kebenaran.",
      "Mari melihat Dia yang tahu seluruh hidupku namun tetap mengasihi dengan tulus.",
    ],
    appearance: {
      skin: "#d99866",
      hairStyle: "long",
      hairColor: "#242024",
      hatStyle: "veil",
      hatColor: "#c86d49",
      eyeStyle: "happy",
      accessory: "sash",
      accessoryColor: "#4c82d4",
      topStyle: "shepherd_tunic",
      topColor: "#d9a74a",
      bottomStyle: "long_robe",
      bottomColor: "#7a3b34",
      shoeColor: "#8f5e36",
    },
  },
  marta: {
    name: "Marta dari Betania",
    roleTitle: "Penjamu Rumah Betania",
    quotes: [
      "Selamat datang di rumah kami! Hanya satu yang perlu: duduk mendengar firman Tuhan.",
      "Pelayanan yang lahir dari sukacita membuat setiap tamu merasa dikasihi.",
      "Yesus adalah kebangkitan dan hidup — siapa percaya kepada-Nya akan hidup.",
    ],
    appearance: {
      skin: "#eab586",
      hairStyle: "braided",
      hairColor: "#3f2a1d",
      hatStyle: "veil",
      hatColor: "#3d6b5e",
      eyeStyle: "gentle",
      accessory: "none",
      accessoryColor: "#8f5e36",
      topStyle: "shepherd_tunic",
      topColor: "#3d6b5e",
      bottomStyle: "long_robe",
      bottomColor: "#e6dcc8",
      shoeColor: "#6e4328",
    },
  },
  lidia: {
    name: "Lidia",
    roleTitle: "Penjual Kain Ungu",
    quotes: [
      "Tuhan membuka hatiku untuk menyambut firman; mari singgah bersekutu bersama kami.",
      "Kain ungu terbaik ini kupersembahkan untuk melayani pekerjaan Injil dengan sukacita.",
      "Keramahan membuka pintu bagi terang Injil di setiap kota.",
    ],
    appearance: {
      skin: "#f4cba6",
      hairStyle: "braided",
      hairColor: "#543927",
      hatStyle: "veil",
      hatColor: "#7a56b8",
      eyeStyle: "happy",
      accessory: "sash",
      accessoryColor: "#f4c44e",
      topStyle: "royal_mantle",
      topColor: "#7a56b8",
      bottomStyle: "long_robe",
      bottomColor: "#5b4a73",
      shoeColor: "#8f5e36",
    },
  },
  paulus: {
    name: "Rasul Paulus",
    roleTitle: "Rasul Segala Bangsa",
    quotes: [
      "Segala perkara dapat kutanggung di dalam Dia yang memberi kekuatan kepadaku.",
      "Demikianlah tinggal ketiga hal ini: iman, pengharapan, dan kasih; yang paling besar ialah kasih.",
      "Bersukacitalah senantiasa dalam Tuhan! Sekali lagi kukatakan: Bersukacitalah!",
    ],
    appearance: {
      skin: "#eab586",
      hairStyle: "short",
      hairColor: "#543927",
      hatStyle: "none",
      hatColor: "#f2eadb",
      eyeStyle: "beard_wise",
      accessory: "scroll",
      accessoryColor: "#8f5e36",
      topStyle: "prophet_robe",
      topColor: "#7a3b34",
      bottomStyle: "long_robe",
      bottomColor: "#6e553e",
      shoeColor: "#6e4328",
    },
  },
  ezra: {
    name: "Imam Ezra",
    roleTitle: "Ahli Kitab Taurat",
    quotes: [
      "Sukacita karena Tuhan itulah perlindunganmu dan kekuatanmu setiap pagi.",
      "Bukalah gulungan Kitab Suci dengan teliti, lakukanlah, dan ajarkanlah kepada sesama.",
      "Firman Tuhan itu pelita bagi kaki kita dan terang bagi jalan kita.",
    ],
    appearance: {
      skin: "#d99866",
      hairStyle: "patriarch",
      hairColor: "#8e8f96",
      hatStyle: "turban",
      hatColor: "#2f5696",
      eyeStyle: "beard_prophet",
      accessory: "scroll",
      accessoryColor: "#f4c44e",
      topStyle: "prophet_robe",
      topColor: "#f2eadb",
      bottomStyle: "long_robe",
      bottomColor: "#2f5696",
      shoeColor: "#6e4328",
    },
  },
  zakeus: {
    name: "Zakeus",
    roleTitle: "Warga Yerikho yang Bertobat",
    quotes: [
      "Hari ini telah terjadi keselamatan kepada rumahku! Tuhan memanggilku dari atas pohon ara.",
      "Setengah dari milikku kuberikan kepada orang miskin dengan hati penuh sukacita!",
      "Tidak ada orang yang terlalu kecil atau terlalu jauh untuk dijangkau kasih Yesus.",
    ],
    appearance: {
      skin: "#eab586",
      hairStyle: "short",
      hairColor: "#543927",
      hatStyle: "turban",
      hatColor: "#d9a74a",
      eyeStyle: "happy",
      accessory: "sash",
      accessoryColor: "#f4c44e",
      topStyle: "royal_mantle",
      topColor: "#c86d49",
      bottomStyle: "shepherd_pants",
      bottomColor: "#6e553e",
      shoeColor: "#8f5e36",
    },
  },
  yosua: {
    name: "Yosua",
    roleTitle: "Panglima Penjaga Kanaan",
    quotes: [
      "Kuatkan dan teguhkanlah hatimu! Jangan kecut dan tawar hati, sebab Tuhan menyertaimu.",
      "Aku dan seisi rumahku, kami akan beribadah kepada Tuhan!",
      "Sangkakala iman meruntuhkan tembok penghalang di hadapan umat yang percaya.",
    ],
    appearance: {
      skin: "#c27d4c",
      hairStyle: "short",
      hairColor: "#3f2a1d",
      hatStyle: "helmet",
      hatColor: "#be3438",
      eyeStyle: "beard_wise",
      accessory: "cape",
      accessoryColor: "#be3438",
      topStyle: "armor",
      topColor: "#d9a74a",
      bottomStyle: "tunic_skirt",
      bottomColor: "#6e553e",
      shoeColor: "#4a3121",
    },
  },
  nikodemus: {
    name: "Nikodemus",
    roleTitle: "Pengajar Israel",
    quotes: [
      "Karena begitu besar kasih Allah akan dunia ini, sehingga Ia mengaruniakan Anak-Nya yang tunggal.",
      "Kelahiran baru oleh Roh membawa terang yang menerangi setiap keraguan.",
      "Datanglah kepada Terang itu agar segala perbuatan kita nyata dilakukan dalam Allah.",
    ],
    appearance: {
      skin: "#f4cba6",
      hairStyle: "patriarch",
      hairColor: "#8e8f96",
      hatStyle: "turban",
      hatColor: "#7a56b8",
      eyeStyle: "beard_wise",
      accessory: "scroll",
      accessoryColor: "#8f5e36",
      topStyle: "royal_mantle",
      topColor: "#2f5696",
      bottomStyle: "long_robe",
      bottomColor: "#5b4a73",
      shoeColor: "#6e4328",
    },
  },
};

const THEME_NPC_SPOTS = {
  temple_sanctuary: [
    [-2.05, -0.8, 0.38],
    [2.1, -0.8, -0.38],
  ],
  tabernacle_tent: [
    [-1.65, -0.95, 0.32],
    [1.35, 0.95, -0.35],
  ],
  noah_ark: [
    [-2.35, -0.35, 0.3],
    [2.35, -0.35, -0.3],
  ],
  bethlehem_stable: [
    [-1.1, -1.25, 0.25],
    [1.15, -1.25, -0.25],
  ],
  synagogue_scroll: [
    [-2.15, -1.55, 0.36],
    [2.15, -1.55, -0.36],
  ],
  bread_bakery: [
    [-0.95, -0.75, 0.25],
    [2.55, -0.85, -0.4],
  ],
  pool_well: [
    [-2.5, -1.05, 0.4],
    [2.45, -1.05, -0.4],
  ],
  palace_throne: [
    [-1.45, -0.85, 0.3],
    [1.45, -0.85, -0.3],
  ],
  watchtower_gate: [
    [-2.45, -1.1, 0.38],
    [2.3, -0.3, -0.38],
  ],
  potter_craft: [
    [-1.75, -0.95, 0.32],
    [1.95, -0.95, -0.32],
  ],
  altar_prayer: [
    [-2.05, -0.5, 0.35],
    [2.1, -1.25, -0.35],
  ],
  upper_room: [
    [-2.85, -1.45, 0.38],
    [2.85, -1.45, -0.38],
  ],
};

function selectInteriorNpcs(creation, theme) {
  const fullText = `${creation?.name || ""} ${creation?.description || ""}`.toLowerCase();
  const pick = (...keys) => keys.map((k) => BIBLICAL_INTERIOR_NPCS[k]).filter(Boolean);

  if (/\b(kapernaum|petrus|nelayan|jala)\b/.test(fullText)) return pick("petrus", "yohanes_rasul");
  if (/\b(samaria|sumur\s+yakub|sikhar)\b/.test(fullText)) return pick("perempuan_samaria", "yohanes_rasul");
  if (/\b(yordan|baptis|pembaptisan)\b/.test(fullText)) return pick("yohanes_pembaptis", "elia");
  if (/\b(zakeus)\b/.test(fullText)) return pick("zakeus", "paulus");
  if (/\b(yerikho|rahab)\b/.test(fullText)) return pick("yosua", "zakeus");
  if (/\b(betania|marta)\b/.test(fullText)) return pick("marta", "maria");
  if (/\b(lidia|tiatira|ungu)\b/.test(fullText)) return pick("lidia", "paulus");
  if (/\b(nazaret|tukang\s+kayu|kana)\b/.test(fullText)) return pick("yusuf_nazaret", "maria");
  if (/\b(betlehem|palungan|kandang|majus|efrata)\b/.test(fullText)) return pick("maria", "yusuf_nazaret");
  if (/\b(rut|boas|jelai)\b/.test(fullText)) return pick("rut", "daud");
  if (/\b(ester|susan)\b/.test(fullText)) return pick("ester", "daniel");
  if (/\b(daniel)\b/.test(fullText)) return pick("daniel", "elia");
  if (/\b(bahtera|nuh)\b/.test(fullText)) return pick("nuh", "yohanes_rasul");
  if (/\b(salomo)\b/.test(fullText)) return pick("salomo", "simeon");
  if (/\b(daud|sion)\b/.test(fullText)) return pick("daud", "salomo");
  if (/\b(musa|tabernakel|sinai|harun)\b/.test(fullText)) return pick("musa", "harun");
  if (/\b(ezra|berea)\b/.test(fullText)) return pick("ezra", "paulus");
  if (/\b(yeremia|periuk)\b/.test(fullText)) return pick("yeremia", "lidia");
  if (/\b(nikodemus)\b/.test(fullText)) return pick("nikodemus", "yohanes_rasul");

  switch (theme) {
    case "temple_sanctuary":
      return pick("salomo", "simeon");
    case "tabernacle_tent":
      return pick("musa", "miriam");
    case "noah_ark":
      return pick("nuh", "petrus");
    case "bethlehem_stable":
      return pick("maria", "yusuf_nazaret");
    case "synagogue_scroll":
      return pick("ezra", "nikodemus");
    case "bread_bakery":
      return pick("rut", "yusuf_mesir");
    case "pool_well":
      return pick("perempuan_samaria", "yohanes_rasul");
    case "palace_throne":
      return pick("daud", "ester");
    case "watchtower_gate":
      return pick("yosua", "zakeus");
    case "potter_craft":
      return pick("yeremia", "lidia");
    case "altar_prayer":
      return pick("elia", "daniel");
    default:
      return pick("petrus", "marta");
  }
}

function createInteriorNpcNameplate(name, roleTitle) {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 320;
  canvas.height = 68;
  const ctx = canvas.getContext("2d");

  const label = `${name} · ${roleTitle}`;
  ctx.font = "600 22px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
  const textW = Math.ceil(ctx.measureText(label).width);
  const pillW = Math.min(520, Math.max(150, textW + 56));
  const pillH = 44;
  canvas.width = pillW + 8;
  canvas.height = pillH + 8;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const r = pillH * 0.5;
  ctx.beginPath();
  ctx.moveTo(4 + r, 4);
  ctx.arcTo(4 + pillW, 4, 4 + pillW, 4 + pillH, r);
  ctx.arcTo(4 + pillW, 4 + pillH, 4, 4 + pillH, r);
  ctx.arcTo(4, 4 + pillH, 4, 4, r);
  ctx.arcTo(4, 4, 4 + pillW, 4, r);
  ctx.closePath();

  ctx.fillStyle = "rgba(18, 24, 20, 0.84)";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(244, 196, 78, 0.48)";
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(24, 4 + pillH * 0.5, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = "#f4c44e";
  ctx.fill();

  ctx.font = "600 22px -apple-system, BlinkMacSystemFont, 'Inter', sans-serif";
  ctx.fillStyle = "#fcfaf5";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 38, 4 + pillH * 0.5 + 1);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;

  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  const worldH = 0.21;
  sprite.scale.set(worldH * (canvas.width / canvas.height), worldH, 1);
  sprite.center.set(0.5, 0);
  sprite.raycast = () => {};
  return { sprite, tex, mat };
}

function buildProceduralRoom(creation) {
  const seed = hashString(creation?.id || creation?.name || "biblical_room");
  const theme = classifyInteriorTheme(creation);
  const pal = extractRoomPalette(creation, theme);
  const s = ROOM_VOX_SCALE; // 0.16m
  const sf = FINE_VOX_SCALE; // 0.08m

  const group = new THREE.Group();
  group.name = `interior-room-${creation?.id || "default"}`;

  const vox = new Vox(seed & 1023);
  const fineVox = new Vox((seed + 37) & 1023);

  const boxObstacles = [];
  const circleObstacles = [];
  const hotspots = [];
  const animHooks = [];
  const disposableGeos = [];
  const disposableMats = [];
  const disposableTexs = [];
  const disposableRigs = [];

  const registerMesh = (m, ownsMat = false) => {
    if (m?.geometry) disposableGeos.push(m.geometry);
    if (ownsMat && m?.material) disposableMats.push(m.material);
    return m;
  };

  // ── 1. Floor Slab (gy = -2..0 -> surface strictly at localY = 0.00m) ───────
  vox.box(-35, -2, -35, 35, -1, 35, "charcoal");
  vox.box(-35, -1, -35, 35, 0, 35, (x, _y, z) => {
    if (theme === "temple_sanctuary" || theme === "palace_throne") {
      if (Math.abs(x) <= 6 && z >= -26 && z <= 25) {
        if (Math.abs(x) === 6) return pal.accent2;
        return pal.accent;
      }
      return ((x >> 2) + (z >> 2)) & 1 ? pal.floorA : pal.floorB;
    }
    if (theme === "synagogue_scroll") {
      const border = Math.abs(x) >= 27 || Math.abs(z) >= 27;
      if (border) return "#c7b89c";
      if (Math.abs(x) === 26 || Math.abs(z) === 26) return pal.accent2;
      return ((x >> 2) + (z >> 2)) & 1 ? pal.floorA : pal.floorB;
    }
    if (theme === "pool_well") {
      const border = Math.abs(x) >= 27 || Math.abs(z) >= 27;
      if (border) return "#c4b698";
      return ((x >> 2) + (z >> 2)) & 1 ? pal.floorA : pal.floorB;
    }
    if (theme === "tabernacle_tent") {
      if (x >= -14 && x < 14 && z >= -26 && z < 16) {
        const edge = x === -14 || x === 13 || z === -26 || z === 15;
        return edge ? pal.accent2 : "#9b3438";
      }
      return ((x + z) & 2) === 0 ? pal.floorA : pal.floorB;
    }
    if (theme === "noah_ark") {
      return ((x >> 1) + ((z >> 3) & 1)) & 1 ? pal.floorA : pal.floorB;
    }
    if (theme === "bethlehem_stable") {
      return ((x * 3 + z * 5) & 3) === 0 ? "#e6c373" : ((x + z) & 1 ? pal.floorA : pal.floorB);
    }
    if (theme === "upper_room" && x >= -14 && x < 14 && z >= -18 && z < 8) {
      const edge = x === -14 || x === 13 || z === -18 || z === 7;
      return edge ? pal.accent2 : pal.accent;
    }
    return ((x + ((z >> 2) & 1)) & 1) === 0 ? pal.floorA : pal.floorB;
  });

  // Woven Biblical Entry Rug inside Front Cedar Door (gx = -7..7, gz = 26..33)
  vox.box(-7, -1, 26, 7, 0, 33, "#6e4628");
  vox.box(-6, -1, 27, 6, 0, 32, "#c89658");

  // ── 2. Walls, Stonework/Tent Cloth, Cedar Beams & Sunlit Biblical Windows ──
  const buildWallShell = () => {
    for (const [x0, z0, x1, z1] of [
      [-35, -35, 35, -33], // Rear (-Z)
      [-35, 33, 35, 35],   // Front (+Z, Cedar Arched Exit Door)
      [-35, -33, -33, 33], // Left (-X)
      [33, -33, 35, 33],   // Right (+X)
    ]) {
      if (theme === "tabernacle_tent") {
        vox.box(x0, 0, z0, x1, 6, z1, pal.wainscot);
        vox.box(x0, 6, z0, x1, 26, z1, (x, _y, z) => {
          const stripe = Math.abs(x + z) % 9;
          if (stripe < 3) return "#2f5696";
          if (stripe < 6) return "#7a56b8";
          return "#be3438";
        });
        vox.box(x0, 26, z0, x1, 28, z1, "gold");
      } else {
        vox.box(x0, 0, z0, x1, 8, z1, pal.wainscot);
        vox.box(x0, 8, z0, x1, 9, z1, "woodDark");
        vox.box(x0, 9, z0, x1, 26, z1, pal.wall);
        vox.box(x0, 26, z0, x1, 28, z1, pal.rafter);
      }
    }

    // Corner Stone/Cedar Pilasters
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const px0 = sx < 0 ? -33 : 31;
        const pz0 = sz < 0 ? -33 : 31;
        vox.box(px0, 0, pz0, px0 + 2, 27, pz0 + 2, pal.rafter);
      }
    }

    // Arched Biblical Sunlight Windows on side walls
    if (theme !== "tabernacle_tent") {
      const winRanges =
        theme === "noah_ark"
          ? [[-16, -6], [6, 16]]
          : [[-20, -10], [6, 16]];
      for (const [wz0, wz1] of winRanges) {
        const wMid = Math.floor((wz0 + wz1) * 0.5);
        vox.clear(-35, 10, wz0, -32, 21, wz1);
        vox.box(-35, 10, wz0, -34, 21, wz1, "#c8ecff", 1.05);
        vox.box(-35, 10, wz0, -34, 13, wz1, "#ffefb8", 0.95);
        vox.box(-34, 9, wz0 - 1, -32, 10, wz1 + 1, pal.rafter);
        vox.box(-34, 21, wz0 - 1, -32, 22, wz1 + 1, pal.rafter);
        vox.box(-34, 10, wMid, -33, 21, wMid + 1, pal.rafter);

        vox.clear(32, 10, wz0, 35, 21, wz1);
        vox.box(34, 10, wz0, 35, 21, wz1, "#c8ecff", 1.05);
        vox.box(34, 10, wz0, 35, 13, wz1, "#ffefb8", 0.95);
        vox.box(32, 9, wz0 - 1, 34, 10, wz1 + 1, pal.rafter);
        vox.box(32, 21, wz0 - 1, 34, 22, wz1 + 1, pal.rafter);
        vox.box(33, 10, wMid, 34, 21, wMid + 1, pal.rafter);
      }
    }

    // Ceiling & Exposed Cedar Rafters
    vox.box(-35, 28, -35, 35, 30, 35, theme === "tabernacle_tent" ? "#f6eed8" : pal.wall);
    for (let rz = -24; rz <= 24; rz += 12) {
      vox.box(-33, 26, rz - 1, 33, 28, rz + 1, pal.rafter);
    }

    if (theme === "temple_sanctuary" || theme === "pool_well" || theme === "bethlehem_stable") {
      // Luminous Skylight Opening overhead (Starlight / Heaven light)
      vox.box(-10, 27, -14, 10, 29, 6, pal.rafter);
      vox.box(-8, 28, -12, 8, 30, 4, theme === "bethlehem_stable" ? "#fff0b2" : "#dcf3ff", 1.15);
    }

    // Biblical Cedar & Bronze Front Exit Door at +Z (gz = 32..35, localZ = +5.12m)
    vox.box(-7, 0, 32, 7, 20, 35, pal.rafter);
    vox.box(-5, 0, 33, 5, 16, 35, "woodDark");
    vox.box(-4, 1, 32, 4, 15, 34, "oak");
    vox.box(-1, 0, 32, 1, 15, 34, "woodDark");
    // Bronze ring handles & warm oil-lantern arch above exit door (no modern green EXIT sign!)
    vox.put(-2, 7, 32, "gold", 0.65);
    vox.put(1, 7, 32, "gold", 0.65);
    vox.box(-4, 16, 33, 4, 19, 35, "warmGlow", 1.25);
  };
  buildWallShell();

  // ── 3. Hanging Bronze Sanctuary Oil Lamps ──────────────────────────────────
  const pendantPositions = [
    [-12, -8],
    [12, 8],
  ];
  const pendantBulbs = [];
  for (const [px, pz] of pendantPositions) {
    vox.box(px, 23, pz, px + 1, 28, pz + 1, "bronze");
    vox.cone(px + 0.5, 21, 23, pz + 0.5, 3.0, 1.0, "gold");
    const bv = new Vox(1511);
    bv.box(-1, 0, -1, 2, 2, 2, "warmGlow", 1.55);
    const bulbMesh = registerMesh(
      buildVoxelMesh(bv, { scale: sf, castShadow: false, depthLayer: 3 }),
    );
    bulbMesh.position.set((px + 0.5) * s, 20.6 * s, (pz + 0.5) * s);
    group.add(bulbMesh);
    pendantBulbs.push(bulbMesh);
  }

  const mainLight = new THREE.PointLight(pal.lightHex, 2.35, 14.5, 1.5);
  mainLight.position.set(0, 3.25, -0.4);
  mainLight.castShadow = false;
  group.add(mainLight);

  const accentLight = new THREE.PointLight(0xffb86c, 1.6, 10.0, 1.55);
  accentLight.position.set(0, 1.65, -3.2);
  accentLight.castShadow = false;
  group.add(accentLight);

  let lampsLit = true;
  let lampSwitchX = 3.7;
  let lampSwitchZ = 2.8;

  const registerSeatHotspot = (id, seatX, seatZ, yaw, standX, standZ, label = "Duduk") => {
    hotspots.push({
      id,
      kind: "sit",
      label,
      x: seatX,
      y: 0.65,
      z: seatZ,
      seatTarget: {
        id: `${creation.id}:${id}`,
        x: seatX,
        y: 0.06,
        z: seatZ,
        eyeY: 0.06 + SEAT_EYE_OFFSET,
        yaw,
        isInterior: true,
        standX,
        standZ,
      },
    });
  };

  // ── 4. 12 Complete Biblical Story Interior Layouts ─────────────────────────
  if (theme === "temple_sanctuary") {
    // Bait Suci Salomo: Tabir Ruang Maha Kudus, Tabut Perjanjian Emas, Menorah, Meja Roti Sajian, Mezbah Ukupan
    for (const [cx, cz] of [[-20, -14], [20, -14], [-20, 10], [20, 10]]) {
      vox.box(cx - 2, 0, cz - 2, cx + 3, 2, cz + 3, "limestone");
      vox.cylinderAxis("y", cx + 0.5, cz + 0.5, 2, 26, 2.0, "bronze");
      vox.box(cx - 2, 25, cz - 2, cx + 3, 27, cz + 3, "gold");
      circleObstacles.push({ x: (cx + 0.5) * s, z: (cz + 0.5) * s, r: 0.48 });
    }

    // Tabir tirai kiri-kanan & Tabut Perjanjian Emas di podium belakang
    vox.box(-26, 8, -32, -9, 25, -30, "#2f5696");
    vox.box(9, 8, -32, 26, 25, -30, "#9a2c3c");
    vox.box(-9, 0, -29, 9, 2, -21, "marble");
    vox.box(-5, 2, -27, 5, 6, -22, "gold", 0.55);
    fineVox.box(-10, 12, -52, -6, 17, -46, "gold", 0.85); // Kerub kiri
    fineVox.box(6, 12, -52, 10, 17, -46, "gold", 0.85); // Kerub kanan
    boxObstacles.push({ minX: -1.55, maxX: 1.55, minZ: -4.75, maxZ: -3.25 });

    // Meja Roti Sajian (12 roti) di kanan
    vox.box(12, 0, -21, 23, 5, -14, "gold");
    for (let lx = 26; lx <= 42; lx += 4) {
      fineVox.box(lx, 10, -39, lx + 2, 12, -36, "#e6b86a");
      fineVox.box(lx, 10, -34, lx + 2, 12, -31, "#e6b86a");
    }
    boxObstacles.push({ minX: 1.85, maxX: 3.75, minZ: -3.45, maxZ: -2.15 });

    // Menorah Emas 7 Cabang di kiri
    vox.box(-19, 0, -20, -15, 2, -16, "gold");
    vox.box(-18, 2, -19, -16, 11, -17, "gold");
    vox.box(-23, 8, -19, -11, 9, -17, "gold");
    for (let mx = -23; mx <= -11; mx += 2) {
      vox.box(mx, 9, -19, mx + 1, 12, -17, "gold");
    }
    boxObstacles.push({ minX: -3.75, maxX: -1.75, minZ: -3.2, maxZ: -2.55 });

    // Mezbah Ukupan di tengah dengan bara api animasi
    vox.box(-3, 0, -13, 3, 6, -7, "cedar");
    vox.box(-4, 6, -14, 4, 7, -6, "gold");
    boxObstacles.push({ minX: -0.7, maxX: 0.7, minZ: -2.35, maxZ: -0.9 });

    const flameVox = new Vox(1701);
    for (let mx = -23; mx <= -11; mx += 2) {
      flameVox.box((mx + 17) * 2, 0, -1, (mx + 17) * 2 + 1, 3, 1, "amber", 1.7);
    }
    const menorahFlames = registerMesh(buildVoxelMesh(flameVox, { scale: sf, castShadow: false, depthLayer: 3 }));
    menorahFlames.position.set(-17 * s, 12.2 * s, -18 * s);
    group.add(menorahFlames);

    const emberVox = new Vox(1702);
    emberVox.box(-3, 0, -3, 3, 2, 3, "fire", 1.4);
    emberVox.box(-2, 1, -2, 2, 4, 2, "warmGlow", 1.65);
    const incenseMesh = registerMesh(buildVoxelMesh(emberVox, { scale: sf, castShadow: false, depthLayer: 3 }));
    incenseMesh.position.set(0, 7.1 * s, -10 * s);
    group.add(incenseMesh);

    let sanctuaryGlow = 0;
    hotspots.push({
      id: "burn_incense",
      kind: "interior_prop",
      label: "Bakar Ukupan",
      x: 0,
      y: 1.25,
      z: -10 * s,
      onTrigger: () => {
        sanctuaryGlow = 1.0;
        playSoftNoise(0.22, 0.04);
        playChime([392, 493.88, 587.33, 783.99], 0.07, 0.22, "triangle", 0.055);
      },
    });
    animHooks.push((dt, t) => {
      sanctuaryGlow = Math.max(0, sanctuaryGlow - dt * 0.38);
      const pulse = 1 + Math.sin(t * 7.2) * 0.1 + sanctuaryGlow * 0.38;
      menorahFlames.scale.set(1, pulse, 1);
      incenseMesh.scale.set(1 + sanctuaryGlow * 0.18, pulse, 1 + sanctuaryGlow * 0.18);
      accentLight.color.setHex(0xffc966);
      accentLight.intensity = (lampsLit ? 1.85 : 2.2) + Math.sin(t * 6.5) * 0.2 + sanctuaryGlow * 1.4;
    });

    // Bangku doa kiri & kanan
    addCedarBench(vox, -18, 2, -10, 6, "-z", "oak", "cedar", pal.accent);
    boxObstacles.push({ minX: -2.95, maxX: -1.55, minZ: 0.25, maxZ: 1.05 });
    registerSeatHotspot("prayer_bench_l", -14 * s, 4 * s, 0, -14 * s, 9.5 * s, "Duduk Berdoa");

    addCedarBench(vox, 10, 2, 18, 6, "-z", "oak", "cedar", pal.accent);
    boxObstacles.push({ minX: 1.55, maxX: 2.95, minZ: 0.25, maxZ: 1.05 });
    registerSeatHotspot("prayer_bench_r", 14 * s, 4 * s, 0, 14 * s, 9.5 * s, "Duduk Berdoa");
  } else if (theme === "tabernacle_tent") {
    // Kemah Pertemuan Tabernakel: Tiang Kayu Penaga, Tabut, Pelita, Bejana Pembasuhan & Mezbah Api
    for (const [px, pz] of [[-24, -22], [24, -22], [-24, 14], [24, 14]]) {
      vox.box(px, 0, pz, px + 2, 2, pz + 2, "bronze");
      vox.box(px, 2, pz, px + 2, 27, pz + 2, "cedar");
      circleObstacles.push({ x: (px + 1) * s, z: (pz + 1) * s, r: 0.36 });
    }
    // Tabut & Buli-buli Manna di Ruang Kudus (-Z)
    vox.box(-14, 0, -31, 14, 18, -29, "#7a56b8");
    vox.box(-5, 0, -25, 5, 5, -20, "gold", 0.55);
    fineVox.box(-6, 10, -45, -2, 14, -41, "gold"); // Buli-buli Manna
    fineVox.box(2, 10, -45, 7, 13, -42, "leafLight"); // Tongkat Harun berbunga
    boxObstacles.push({ minX: -0.95, maxX: 0.95, minZ: -4.15, maxZ: -3.1 });

    // Bejana Pembasuhan Perunggu (kiri)
    vox.cylinderAxis("y", -16, -12, 0, 5, 3.6, "bronze");
    vox.cylinderAxis("y", -16, -12, 5, 6, 2.8, "#58b8e6", 0.45);
    circleObstacles.push({ x: -16 * s, z: -12 * s, r: 0.65 });

    // Mezbah Api Kemah di kanan-tengah
    vox.box(10, 0, -15, 20, 5, -7, "bronze");
    boxObstacles.push({ minX: 1.5, maxX: 3.3, minZ: -2.5, maxZ: -1.0 });
    const tentFireVox = new Vox(1711);
    tentFireVox.box(-4, 0, -3, 4, 3, 3, "fire", 1.5);
    tentFireVox.box(-2, 2, -2, 2, 6, 2, "amber", 1.7);
    const tentFireMesh = registerMesh(buildVoxelMesh(tentFireVox, { scale: sf, castShadow: false, depthLayer: 3 }));
    tentFireMesh.position.set(15 * s, 5.2 * s, -11 * s);
    group.add(tentFireMesh);

    let fireBoost = 0;
    hotspots.push({
      id: "tabernacle_fire",
      kind: "interior_prop",
      label: "Nyalakan Api Mezbah",
      x: 15 * s,
      y: 1.15,
      z: -11 * s,
      onTrigger: () => {
        fireBoost = 1.0;
        playSoftNoise(0.22, 0.04);
        playChime([349.23, 440, 523.25], 0.07, 0.2, "triangle", 0.055);
      },
    });
    animHooks.push((dt, t) => {
      fireBoost = Math.max(0, fireBoost - dt * 0.4);
      tentFireMesh.scale.set(1 + fireBoost * 0.16, 1 + Math.sin(t * 10.2) * 0.15 + fireBoost * 0.45, 1);
      accentLight.color.setHex(0xff9a44);
      accentLight.position.set(15 * s, 1.5, -11 * s);
      accentLight.intensity = 1.65 + Math.sin(t * 9) * 0.2 + fireBoost * 1.4;
    });

    addCedarBench(vox, -16, 4, -6, 8, "-z", "oak", "cedar");
    boxObstacles.push({ minX: -2.65, maxX: -0.9, minZ: 0.58, maxZ: 1.35 });
    registerSeatHotspot("tent_bench", -11 * s, 6 * s, 0, -11 * s, 11.5 * s);
  } else if (theme === "noah_ark") {
    // Bahtera Nuh: Rusuk Kayu Gofir, Kandang Domba & Anak Lembu, Gudang Pakan, Merpati & Ranting Zaitun
    for (let rz = -26; rz <= 24; rz += 12) {
      vox.box(-33, 0, rz - 1, -29, 26, rz + 1, "woodDark");
      vox.box(29, 0, rz - 1, 33, 26, rz + 1, "woodDark");
    }
    // Jendela Terbuka Bahtera & Pelangi di langit-langit
    vox.box(-8, 28, -10, 8, 30, 2, "#bce6fa", 1.15);
    vox.box(-10, 27, -12, 10, 28, -11, "#e85346", 0.65);
    vox.box(-10, 27, 2, 10, 28, 3, "#58ad52", 0.65);

    // Kandang Hewan Kiri (Domba & Jerami)
    vox.box(-28, 0, -26, -12, 1, -10, "#e6c373");
    vox.box(-29, 0, -10, -11, 6, -9, "oak");
    vox.box(-12, 0, -26, -11, 6, -9, "oak");
    addBiblicalLamb(fineVox, -44, 2, -40, 1);
    addBiblicalLamb(fineVox, -34, 2, -32, -1);
    boxObstacles.push({ minX: -4.7, maxX: -1.7, minZ: -4.4, maxZ: -1.4 });

    // Kandang & Tong Perbekalan Kanan
    vox.box(12, 0, -26, 28, 1, -10, "#e6c373");
    vox.box(11, 0, -10, 29, 6, -9, "oak");
    vox.box(11, 0, -26, 12, 6, -9, "oak");
    addClayAmphora(fineVox, 34, 2, -38, "woodDark");
    addClayAmphora(fineVox, 44, 2, -38, "terracotta");
    addBiblicalLamb(fineVox, 38, 2, -28, 1);
    boxObstacles.push({ minX: 1.7, maxX: 4.7, minZ: -4.4, maxZ: -1.4 });

    // Meja Peta Nahkoda & Merpati Putih Pembawa Ranting Zaitun di tengah-belakang
    vox.box(-7, 0, -22, 7, 5, -14, "woodDark");
    vox.box(-8, 5, -23, 8, 6, -13, "oak");
    addTorahScroll(fineVox, -6, 12, -36);
    boxObstacles.push({ minX: -1.35, maxX: 1.35, minZ: -3.75, maxZ: -2.0 });

    const doveVox = new Vox(1721);
    doveVox.box(-2, 0, -2, 2, 2, 3, "white", 0.35);
    doveVox.box(-5, 1, -1, -2, 2, 2, "white");
    doveVox.box(2, 1, -1, 5, 2, 2, "white");
    doveVox.box(-1, 2, 2, 1, 4, 4, "white");
    doveVox.put(0, 2, 4, "leafLight"); // Ranting zaitun
    const doveMesh = registerMesh(buildVoxelMesh(doveVox, { scale: sf, castShadow: false, depthLayer: 3 }));
    doveMesh.position.set(0, 7.6 * s, -17 * s);
    group.add(doveMesh);

    let doveFlutter = 0;
    hotspots.push({
      id: "release_dove",
      kind: "interior_prop",
      label: "Lepaskan Merpati",
      x: 0,
      y: 1.25,
      z: -16 * s,
      onTrigger: () => {
        doveFlutter = 3.2;
        playChime([523.25, 659.25, 783.99, 1046.5], 0.08, 0.24, "sine", 0.055);
      },
    });
    animHooks.push((dt, t) => {
      if (doveFlutter > 0) {
        doveFlutter = Math.max(0, doveFlutter - dt);
        doveMesh.position.y = 7.6 * s + Math.abs(Math.sin(t * 7.5)) * 0.52;
        doveMesh.rotation.y = Math.sin(t * 3.5) * 0.65;
      } else {
        doveMesh.position.y = 7.6 * s + Math.sin(t * 2.2) * 0.05;
        doveMesh.rotation.y = Math.sin(t * 1.1) * 0.15;
      }
    });

    addCedarBench(vox, -9, 4, 9, 8, "-z", "oak", "woodDark");
    boxObstacles.push({ minX: -1.5, maxX: 1.5, minZ: 0.58, maxZ: 1.35 });
    registerSeatHotspot("ark_bench", 0, 6 * s, 0, 0, 11.5 * s);
  } else if (theme === "bethlehem_stable") {
    // Kandang Betlehem: Palungan Kayu Hangat, Peti Persembahan Majus, Domba & Cahaya Bintang
    for (const bx of [-16, 16]) {
      vox.box(bx, 0, -28, bx + 2, 26, -26, "woodDark");
      circleObstacles.push({ x: (bx + 1) * s, z: -27 * s, r: 0.36 });
    }
    // Palungan Kayu + Jerami & Cahaya Hangat
    vox.box(-6, 0, -22, 6, 3, -15, "cedar");
    vox.box(-5, 3, -21, 5, 5, -16, "#f4d06f");
    boxObstacles.push({ minX: -1.05, maxX: 1.05, minZ: -3.6, maxZ: -2.35 });

    const starVox = new Vox(1731);
    starVox.sphere(0, 0, 0, 2.2, 1.4, 1.8, "#ffe894", 1.7);
    const mangerGlowMesh = registerMesh(buildVoxelMesh(starVox, { scale: sf, castShadow: false, depthLayer: 3 }));
    mangerGlowMesh.position.set(0, 6.2 * s, -18.5 * s);
    group.add(mangerGlowMesh);

    let mangerWarmth = 0;
    hotspots.push({
      id: "manger_star",
      kind: "interior_prop",
      label: "Cahaya Palungan",
      x: 0,
      y: 1.1,
      z: -18 * s,
      onTrigger: () => {
        mangerWarmth = 1.0;
        playChime([392, 493.88, 587.33, 783.99], 0.09, 0.26, "sine", 0.055);
      },
    });
    animHooks.push((dt, t) => {
      mangerWarmth = Math.max(0, mangerWarmth - dt * 0.35);
      mangerGlowMesh.scale.setScalar(1 + Math.sin(t * 3.4) * 0.08 + mangerWarmth * 0.35);
      accentLight.color.setHex(0xffe084);
      accentLight.position.set(0, 1.35, -2.9);
      accentLight.intensity = 1.8 + Math.sin(t * 4.2) * 0.18 + mangerWarmth * 1.45;
    });

    // Peti Emas, Kemenyan & Mur dari Orang Majus (kanan)
    vox.box(12, 0, -18, 22, 4, -12, "woodDark");
    fineVox.box(26, 8, -32, 30, 11, -28, "gold", 0.55); // Emas
    fineVox.box(33, 8, -32, 37, 11, -28, "brass"); // Kemenyan
    fineVox.box(40, 8, -32, 43, 12, -28, "cream"); // Mur
    boxObstacles.push({ minX: 1.85, maxX: 3.6, minZ: -3.0, maxZ: -1.85 });

    // Domba & Tongkat Gembala (kiri)
    vox.box(-24, 0, -18, -12, 1, -6, "#e6c373");
    addBiblicalLamb(fineVox, -40, 2, -28, 1);
    addBiblicalLamb(fineVox, -30, 2, -20, -1);
    boxObstacles.push({ minX: -3.9, maxX: -1.85, minZ: -3.0, maxZ: -0.9 });

    addCedarBench(vox, -8, 4, 8, 8, "-z", "oak", "cedar");
    boxObstacles.push({ minX: -1.35, maxX: 1.35, minZ: 0.58, maxZ: 1.35 });
    registerSeatHotspot("stable_bench", 0, 6 * s, 0, 0, 11.5 * s);
  } else if (theme === "synagogue_scroll") {
    // Sinagoga / Balai Gulungan Kitab Taurat: Lemari Aron Kodesh, Rak Gulungan, Mimbar Bimah & Bangku Batu
    for (const [cx, cz] of [[-20, -14], [20, -14], [-20, 10], [20, 10]]) {
      vox.box(cx - 2, 0, cz - 2, cx + 3, 2, cz + 3, "stone");
      vox.cylinderAxis("y", cx + 0.5, cz + 0.5, 2, 26, 1.9, "limestone");
      circleObstacles.push({ x: (cx + 0.5) * s, z: (cz + 0.5) * s, r: 0.45 });
    }

    // Aron Kodesh (Lemari Taurat) di belakang
    vox.box(-9, 0, -33, 9, 20, -27, "woodDark");
    vox.box(-7, 2, -27, 7, 17, -26, "#9a2c3c"); // Tirai
    vox.box(-3, 17, -27, 3, 20, -26, "gold", 0.45); // Mahkota Taurat
    boxObstacles.push({ minX: -1.55, maxX: 1.55, minZ: -5.2, maxZ: -4.15 });

    // Rak Gulungan Kitab kiri & kanan
    for (const [rx0, rx1] of [[-29, -15], [15, 29]]) {
      vox.box(rx0, 0, -33, rx1, 17, -27, "woodDark");
      const scrollCols = ["cream", "gold", "crimson", "teal"];
      for (let sy = 3; sy <= 14; sy += 4) {
        vox.box(rx0 + 1, sy, -29, rx1 - 1, sy + 2, -26, (x) => scrollCols[Math.abs(x + sy) % scrollCols.length]);
      }
      boxObstacles.push({ minX: rx0 * s - 0.08, maxX: rx1 * s + 0.08, minZ: -5.2, maxZ: -4.15 });
    }

    // Mimbar Bimah di tengah dengan Gulungan Kitab Terbuka
    vox.box(-7, 0, -14, 7, 2, -4, "limestone");
    vox.box(-4, 2, -11, 4, 7, -7, "cedar");
    addTorahScroll(fineVox, 0, 15, -18);
    boxObstacles.push({ minX: -1.18, maxX: 1.18, minZ: -2.35, maxZ: -0.6 });

    let scrollGlow = 0;
    hotspots.push({
      id: "read_scroll",
      kind: "interior_prop",
      label: "Baca Gulungan Kitab",
      x: 0,
      y: 1.25,
      z: -9 * s,
      onTrigger: () => {
        scrollGlow = 1.0;
        playChime([440, 554.37, 659.25, 880], 0.075, 0.22, "sine", 0.055);
      },
    });
    animHooks.push((dt, t) => {
      scrollGlow = Math.max(0, scrollGlow - dt * 0.45);
      accentLight.color.setHex(0xffdfa0);
      accentLight.position.set(0, 1.8, -1.5);
      accentLight.intensity = 1.6 + Math.sin(t * 3.5) * 0.12 + scrollGlow * 1.4;
    });

    addCedarBench(vox, -16, 4, -7, 8, "-z", "limestone", "woodDark");
    boxObstacles.push({ minX: -2.6, maxX: -1.1, minZ: 0.58, maxZ: 1.35 });
    registerSeatHotspot("syn_bench_l", -11.5 * s, 6 * s, 0, -11.5 * s, 11.5 * s);

    addCedarBench(vox, 7, 4, 16, 8, "-z", "limestone", "woodDark");
    boxObstacles.push({ minX: 1.1, maxX: 2.6, minZ: 0.58, maxZ: 1.35 });
    registerSeatHotspot("syn_bench_r", 11.5 * s, 6 * s, 0, 11.5 * s, 11.5 * s);
  } else if (theme === "bread_bakery") {
    // Rumah Roti Betlehem / Lumbung Yusuf: Tungku Roti Tanah Liat, Batu Kilangan Gandum, Lima Roti & Dua Ikan, Guci Minyak
    vox.box(-27, 0, -32, -13, 6, -18, "stone");
    vox.roundedBox(-27, 6, -32, -13, 15, -19, 2.5, "terracotta");
    vox.box(-23, 15, -31, -17, 28, -25, "brickDark");
    vox.clear(-23, 7, -23, -17, 12, -18);
    vox.box(-23, 6, -24, -17, 7, -18, "charcoal");
    boxObstacles.push({ minX: -4.4, maxX: -2.0, minZ: -5.1, maxZ: -2.8 });

    const fireVox = new Vox(1741);
    fireVox.box(-4, 0, -3, 4, 3, 3, "fire", 1.5);
    fireVox.box(-2, 2, -2, 2, 5, 2, "amber", 1.65);
    const ovenFireMesh = registerMesh(buildVoxelMesh(fireVox, { scale: sf, castShadow: false, depthLayer: 3 }));
    ovenFireMesh.position.set(-20 * s, 7 * s, -21 * s);
    group.add(ovenFireMesh);

    let ovenStoke = 0;
    hotspots.push({
      id: "bake_bread",
      kind: "interior_prop",
      label: "Nyalakan Tungku Roti",
      x: -3.2,
      y: 1.25,
      z: -2.75,
      onTrigger: () => {
        ovenStoke = 1.0;
        playSoftNoise(0.22, 0.045);
        playChime([330, 440, 554.37], 0.06, 0.16, "triangle", 0.05);
      },
    });
    animHooks.push((dt, t) => {
      ovenStoke = Math.max(0, ovenStoke - dt * 0.45);
      ovenFireMesh.scale.set(1 + ovenStoke * 0.15, 1 + Math.sin(t * 11.2) * 0.14 + ovenStoke * 0.45, 1);
      accentLight.color.setHex(0xff8e3c);
      accentLight.position.set(-3.1, 1.35, -2.9);
      accentLight.intensity = (lampsLit ? 1.5 : 1.9) + Math.sin(t * 9.3) * 0.22 + ovenStoke * 1.4;
    });

    // Meja Adonan Kayu + Lima Roti Jelai, Dua Ikan & Guci Minyak Zaitun (fineVox)
    vox.box(-2, 0, -22, 24, 5, -14, "woodDark");
    vox.box(-3, 5, -23, 25, 6, -13, "oak");
    for (let rx = 0; rx <= 16; rx += 4) {
      fineVox.box(rx, 12, -39, rx + 3, 14, -34, "#df9c4e"); // 5 roti jelai
    }
    fineVox.box(24, 12, -38, 30, 13, -35, "#6aa8c8"); // 2 ikan
    fineVox.box(24, 12, -33, 30, 13, -30, "#508eb0");
    addClayAmphora(fineVox, 40, 12, -36, "terracotta");
    boxObstacles.push({ minX: -0.55, maxX: 4.05, minZ: -3.72, maxZ: -2.05 });

    // Batu Kilangan Gandum & Keranjang Gandum di kiri
    vox.cylinderAxis("y", -14, 5, 0, 5, 3.6, "stone");
    vox.cylinderAxis("y", -14, 5, 5, 7, 2.8, "limestone");
    vox.box(-14, 7, 5, -13, 10, 6, "cedar");
    circleObstacles.push({ x: -14 * s, z: 5 * s, r: 0.62 });

    // Bakul gandum & bangku
    vox.box(10, 0, 4, 22, 3, 9, "oak");
    vox.box(10, 3, 8, 22, 7, 9, "woodDark");
    boxObstacles.push({ minX: 1.55, maxX: 3.55, minZ: 0.6, maxZ: 1.5 });
    registerSeatHotspot("bakery_bench", 16 * s, 6 * s, 0, 16 * s, 11.5 * s);
    addVoxelStool(vox, -7, 8, "woodDark", "oak");
    circleObstacles.push({ x: -6.5 * s, z: 8.5 * s, r: 0.28 });
    registerSeatHotspot("bakery_stool", -6.5 * s, 8.5 * s, -Math.PI / 2, -2.5 * s, 8.5 * s);
  } else if (theme === "pool_well") {
    // Kolam Siloam / Sumur Yakub / Taman Getsemani: Pilar Batu, Kolam Air Hidup Berkilau, Tempayan Air, Pohon Zaitun
    for (const [cx, cz] of [[-20, -20], [20, -20], [-20, 6], [20, 6]]) {
      vox.box(cx - 2, 0, cz - 2, cx + 3, 2, cz + 3, "stone");
      vox.cylinderAxis("y", cx + 0.5, cz + 0.5, 2, 26, 2.0, "limestone");
      circleObstacles.push({ x: (cx + 0.5) * s, z: (cz + 0.5) * s, r: 0.48 });
    }

    // Kolam / Sumur Batu Segi Delapan di tengah-belakang
    vox.box(-10, 0, -22, 10, 4, -2, "limestone");
    vox.clear(-8, 1, -20, 8, 5, -4);
    vox.box(-8, 0, -20, 8, 3, -4, "#4fa8de", 0.55);
    // Palang kayu sumur + ember
    vox.box(-11, 4, -13, -10, 14, -11, "woodDark");
    vox.box(10, 4, -13, 11, 14, -11, "woodDark");
    vox.box(-11, 14, -13, 11, 15, -11, "cedar");
    boxObstacles.push({ minX: -1.75, maxX: 1.75, minZ: -3.6, maxZ: -0.25 });

    addClayAmphora(fineVox, -24, 0, -22, "terracotta");
    addClayAmphora(fineVox, 22, 0, -22, "terracotta");

    const waterVox = new Vox(1751);
    waterVox.box(-6, 0, -6, 6, 1, 6, "#9ce8ff", 1.15);
    const waterMesh = registerMesh(buildVoxelMesh(waterVox, { scale: sf, castShadow: false, depthLayer: 3 }));
    waterMesh.position.set(0, 3.1 * s, -12 * s);
    group.add(waterMesh);

    let rippleBoost = 0;
    hotspots.push({
      id: "draw_water",
      kind: "interior_prop",
      label: "Timba Air Hidup",
      x: 0,
      y: 1.05,
      z: -2 * s,
      onTrigger: () => {
        rippleBoost = 1.0;
        playChime([523.25, 659.25, 783.99, 1046.5], 0.065, 0.22, "sine", 0.055);
      },
    });
    animHooks.push((dt, t) => {
      rippleBoost = Math.max(0, rippleBoost - dt * 0.42);
      waterMesh.position.y = 3.1 * s + Math.sin(t * 2.8) * 0.025 + rippleBoost * 0.05;
      accentLight.color.setHex(0x88dcff);
      accentLight.position.set(0, 1.4, -2.0);
      accentLight.intensity = 1.35 + rippleBoost * 1.1;
    });

    addOliveTreePot(vox, -26, 20);
    addOliveTreePot(vox, 26, 20);
    addCedarBench(vox, -16, 10, -6, 14, "-z", "limestone", "stone");
    boxObstacles.push({ minX: -2.6, maxX: -0.9, minZ: 1.55, maxZ: 2.3 });
    registerSeatHotspot("well_bench_l", -11 * s, 12 * s, 0, -11 * s, 17 * s);
  } else if (theme === "palace_throne") {
    // Istana Salomo & Daud: Podium Takhta Gading-Emas, Harpa Raja Daud, Efod 12 Permata
    vox.box(-10, 0, -32, 10, 2, -20, "marble");
    vox.box(-5, 2, -30, 5, 5, -24, "gold");
    vox.box(-5, 5, -31, 5, 16, -29, "gold");
    vox.box(-5, 5, -30, -4, 9, -24, "cream"); // Gading
    vox.box(4, 5, -30, 5, 9, -24, "cream");
    boxObstacles.push({ minX: -1.65, maxX: 1.65, minZ: -5.05, maxZ: -3.2 });
    registerSeatHotspot("royal_throne", 0, -25.5 * s, Math.PI, 0, -17.5 * s, "Duduk di Takhta");

    // Harpa Emas Raja Daud (kiri)
    vox.box(-18, 0, -20, -12, 2, -14, "marble");
    vox.box(-17, 2, -18, -15, 14, -16, "gold");
    vox.box(-15, 12, -18, -11, 14, -16, "gold");
    circleObstacles.push({ x: -15 * s, z: -17 * s, r: 0.65 });

    const harpVox = new Vox(1761);
    for (let hx = -2; hx <= 2; hx += 2) {
      harpVox.box(hx, 0, 0, hx + 1, 9, 1, "warmGlow", 1.35);
    }
    const harpStrings = registerMesh(buildVoxelMesh(harpVox, { scale: sf, castShadow: false, depthLayer: 3 }));
    harpStrings.position.set(-14 * s, 3 * s, -17 * s);
    group.add(harpStrings);

    let harpPulse = 0;
    hotspots.push({
      id: "play_harp",
      kind: "interior_prop",
      label: "Mainkan Harpa",
      x: -14 * s,
      y: 1.2,
      z: -16 * s,
      onTrigger: () => {
        harpPulse = 1.0;
        playChime([392, 493.88, 587.33, 783.99, 987.77], 0.075, 0.28, "triangle", 0.06);
      },
    });
    animHooks.push((dt, t) => {
      harpPulse = Math.max(0, harpPulse - dt * 0.45);
      harpStrings.scale.setScalar(1 + harpPulse * 0.14 + Math.sin(t * 5) * 0.02);
      accentLight.color.setHex(0xffd778);
      accentLight.intensity = 1.7 + harpPulse * 1.4;
    });

    // Alas 12 Permata Efod (kanan)
    vox.box(13, 0, -20, 19, 6, -14, "marble");
    fineVox.box(28, 12, -37, 36, 15, -31, (x, _y, z) => ((x + z) % 3 === 0 ? "#4ce8e0" : (x + z) % 2 === 0 ? "#df5246" : "#f2be38"), 0.85);
    circleObstacles.push({ x: 16 * s, z: -17 * s, r: 0.65 });

    addCedarBench(vox, 9, 4, 21, 8, "-z", pal.accent, "gold");
    boxObstacles.push({ minX: 1.4, maxX: 3.4, minZ: 0.58, maxZ: 1.35 });
    registerSeatHotspot("palace_bench", 15 * s, 6 * s, 0, 15 * s, 11.5 * s);
  } else if (theme === "watchtower_gate") {
    // Gerbang Kota Daud / Menara Penjaga: Batu Benteng, Peta Kanaan, Tali Kirmizi, Sangkakala Tanduk Domba
    vox.box(-26, 0, -32, 26, 3, -24, "stone");
    vox.box(-10, 3, -31, 10, 6, -24, "limestone");
    // Tali Kirmizi Rahab di jendela kiri
    vox.box(-32, 2, -16, -30, 12, -14, "crimson");

    // Meja Peta Kanaan & Perisai Perunggu di tengah
    vox.box(-9, 0, -16, 9, 5, -8, "woodDark");
    vox.box(-10, 5, -17, 10, 6, -7, "oak");
    fineVox.box(-16, 12, -30, 16, 13, -18, (x) => (x < -4 ? "#4fa8de" : x < 6 ? "#d8b878" : "#6ea858"));
    boxObstacles.push({ minX: -1.65, maxX: 1.65, minZ: -2.75, maxZ: -1.1 });

    // Sangkakala Tanduk Domba (Shofar) di atas standar kanan
    vox.box(14, 0, -18, 18, 6, -14, "stone");
    const shofarVox = new Vox(1771);
    shofarVox.box(-4, 0, -1, 0, 2, 1, "cream");
    shofarVox.box(0, 1, -1, 5, 3, 2, "#d8a85c");
    const shofarMesh = registerMesh(buildVoxelMesh(shofarVox, { scale: sf, castShadow: false, depthLayer: 3 }));
    shofarMesh.position.set(16 * s, 6.6 * s, -16 * s);
    group.add(shofarMesh);

    let shofarBlast = 0;
    hotspots.push({
      id: "blow_shofar",
      kind: "interior_prop",
      label: "Tiup Sangkakala",
      x: 16 * s,
      y: 1.2,
      z: -16 * s,
      onTrigger: () => {
        shofarBlast = 1.0;
        playChime([220, 329.63, 440], 0.09, 0.34, "sawtooth", 0.045);
      },
    });
    animHooks.push((dt, t) => {
      shofarBlast = Math.max(0, shofarBlast - dt * 0.5);
      shofarMesh.scale.setScalar(1 + shofarBlast * 0.18);
      accentLight.color.setHex(0xffb85c);
      accentLight.intensity = 1.55 + Math.sin(t * 7) * 0.15 + shofarBlast * 1.4;
    });

    circleObstacles.push({ x: 16 * s, z: -16 * s, r: 0.55 });
    addCedarBench(vox, -20, 4, -8, 8, "-z", "oak", "stone");
    boxObstacles.push({ minX: -3.25, maxX: -1.25, minZ: 0.58, maxZ: 1.35 });
    registerSeatHotspot("watch_bench", -14 * s, 6 * s, 0, -14 * s, 11.5 * s);
  } else if (theme === "potter_craft") {
    // Rumah Tukang Periuk Yeremia / Kain Ungu Lidia / Tambang Timna: Tungku Tanah Liat & Roda Periuk Berputar
    vox.box(-26, 0, -31, -14, 14, -20, "terracotta");
    vox.clear(-22, 2, -23, -18, 7, -19);
    const kilnVox = new Vox(1781);
    kilnVox.box(-3, 0, -2, 3, 4, 2, "fire", 1.5);
    const kilnMesh = registerMesh(buildVoxelMesh(kilnVox, { scale: sf, castShadow: false, depthLayer: 3 }));
    kilnMesh.position.set(-20 * s, 2.2 * s, -21 * s);
    group.add(kilnMesh);
    boxObstacles.push({ minX: -4.2, maxX: -2.2, minZ: -5.0, maxZ: -3.1 });

    // Roda Tukang Periuk di tengah dengan guci tanah liat berputar
    vox.cylinderAxis("y", 0, -12, 0, 4, 3.0, "woodDark");
    circleObstacles.push({ x: 0, z: -12 * s, r: 0.65 });

    const potVox = new Vox(1782);
    potVox.cylinderAxis("y", 0, 0, 0, 1, 5.2, "stone");
    potVox.cylinderAxis("y", 0, 0, 1, 6, 3.0, "terracotta");
    potVox.cylinderAxis("y", 0, 0, 6, 8, 2.0, "#e28858");
    const wheelMesh = registerMesh(buildVoxelMesh(potVox, { scale: sf, castShadow: false, depthLayer: 3 }));
    wheelMesh.position.set(0, 4 * s, -12 * s);
    group.add(wheelMesh);

    let spinBoost = 0;
    hotspots.push({
      id: "spin_pottery",
      kind: "interior_prop",
      label: "Putar Roda Periuk",
      x: 0,
      y: 1.05,
      z: -12 * s,
      onTrigger: () => {
        spinBoost = 1.0;
        playSoftNoise(0.18, 0.035);
        playChime([392, 523.25, 659.25], 0.06, 0.16, "triangle", 0.05);
      },
    });
    animHooks.push((dt, t) => {
      spinBoost = Math.max(0, spinBoost - dt * 0.45);
      wheelMesh.rotation.y += dt * (1.8 + spinBoost * 7.5);
      kilnMesh.scale.set(1, 1 + Math.sin(t * 9.8) * 0.15 + spinBoost * 0.25, 1);
      accentLight.color.setHex(0xff9c4a);
      accentLight.intensity = 1.55 + Math.sin(t * 8) * 0.15 + spinBoost * 1.1;
    });

    // Meja kain ungu & rak tembikar di kanan
    vox.box(12, 0, -24, 26, 5, -15, "oak");
    vox.box(14, 5, -22, 24, 8, -17, "#7a4e8c"); // Gulungan kain ungu Lidia
    addClayAmphora(fineVox, 28, 10, -40, "terracotta");
    addClayAmphora(fineVox, 42, 10, -40, "bronze");
    boxObstacles.push({ minX: 1.85, maxX: 4.2, minZ: -3.9, maxZ: -2.35 });

    addVoxelStool(vox, -8, -6, "woodDark", "oak");
    circleObstacles.push({ x: -7.5 * s, z: -5.5 * s, r: 0.28 });
    registerSeatHotspot("potter_stool", -7.5 * s, -5.5 * s, -Math.PI / 2, -12 * s, -5.5 * s);
  } else if (theme === "altar_prayer") {
    // Ruang Doa Daniel & Mezbah Karmel: 3 Jendela Menuju Yerusalem + Mezbah 12 Batu + Api Doa
    for (const wx of [-16, 0, 16]) {
      vox.clear(wx - 4, 10, -35, wx + 4, 22, -32);
      vox.box(wx - 4, 10, -35, wx + 4, 22, -34, "#c8ecff", 1.15);
      vox.box(wx - 5, 9, -34, wx + 5, 10, -32, "limestone");
      vox.box(wx - 5, 22, -34, wx + 5, 23, -32, "limestone");
    }

    // Mezbah 12 Batu di tengah-belakang
    vox.box(-7, 0, -20, 7, 5, -10, "stone");
    vox.box(-6, 5, -19, 6, 7, -11, "limestone");
    boxObstacles.push({ minX: -1.25, maxX: 1.25, minZ: -3.35, maxZ: -1.5 });

    const altarVox = new Vox(1791);
    altarVox.box(-5, 0, -3, 5, 3, 3, "fire", 1.55);
    altarVox.box(-3, 2, -2, 3, 7, 2, "amber", 1.75);
    const altarFlame = registerMesh(buildVoxelMesh(altarVox, { scale: sf, castShadow: false, depthLayer: 3 }));
    altarFlame.position.set(0, 7.2 * s, -15 * s);
    group.add(altarFlame);

    let prayerBoost = 0;
    hotspots.push({
      id: "altar_fire",
      kind: "interior_prop",
      label: "Nyalakan Api Doa",
      x: 0,
      y: 1.2,
      z: -15 * s,
      onTrigger: () => {
        prayerBoost = 1.0;
        playSoftNoise(0.24, 0.04);
        playChime([392, 523.25, 659.25], 0.08, 0.24, "triangle", 0.055);
      },
    });
    animHooks.push((dt, t) => {
      prayerBoost = Math.max(0, prayerBoost - dt * 0.4);
      altarFlame.scale.set(1 + prayerBoost * 0.2, 1 + Math.sin(t * 10.5) * 0.16 + prayerBoost * 0.55, 1);
      accentLight.color.setHex(0xff923e);
      accentLight.position.set(0, 1.5, -2.35);
      accentLight.intensity = 1.7 + Math.sin(t * 9.5) * 0.22 + prayerBoost * 1.65;
    });

    addTorahScroll(fineVox, -34, 8, -28);
    vox.box(-21, 0, -17, -13, 4, -11, "oak");
    boxObstacles.push({ minX: -3.45, maxX: -2.0, minZ: -2.8, maxZ: -1.7 });

    addCedarBench(vox, -9, 2, 9, 6, "-z", "oak", "cedar");
    boxObstacles.push({ minX: -1.5, maxX: 1.5, minZ: 0.25, maxZ: 1.05 });
    registerSeatHotspot("prayer_bench", 0, 4 * s, 0, 0, 10 * s, "Berdoa");
  } else {
    // `upper_room`: Ruang Atas Perjamuan Kudus / Rumah Emaus / Rumah Maria Ibu Markus
    // Meja Perjamuan Panjang dengan Roti Tidak Beragi & Piala Anggur + 6 Tempayan Batu
    vox.box(-14, 0, -18, 14, 5, -8, "woodDark");
    vox.box(-15, 5, -19, 15, 6, -7, "oak");
    vox.box(-12, 6, -15, 12, 6, -11, "#f6eed8"); // Taplak linen
    for (let cx = -18; cx <= 18; cx += 9) {
      fineVox.box(cx - 2, 12, -28, cx + 1, 14, -24, "#e2a254"); // Roti
      fineVox.box(cx + 3, 12, -28, cx + 5, 15, -25, "gold"); // Piala
    }
    boxObstacles.push({ minX: -2.45, maxX: 2.45, minZ: -3.15, maxZ: -1.05 });

    // 6 Tempayan Batu Pembasuhan (3 kiri, 3 kanan di belakang)
    for (const tx of [-28, -22, -16, 16, 22, 28]) {
      addClayAmphora(fineVox, tx * 2, 0, -56, "stone");
    }
    boxObstacles.push({ minX: -4.8, maxX: -2.35, minZ: -5.0, maxZ: -4.1 });
    boxObstacles.push({ minX: 2.35, maxX: 4.8, minZ: -5.0, maxZ: -4.1 });

    // Lampu Meja Perjamuan + Interaksi Pecahkan Roti
    const chaliceVox = new Vox(1801);
    chaliceVox.box(-2, 0, -2, 2, 2, 2, "warmGlow", 1.55);
    const feastGlow = registerMesh(buildVoxelMesh(chaliceVox, { scale: sf, castShadow: false, depthLayer: 3 }));
    feastGlow.position.set(0, 6.8 * s, -13 * s);
    group.add(feastGlow);

    let feastWarmth = 0;
    hotspots.push({
      id: "break_bread",
      kind: "interior_prop",
      label: "Pecahkan Roti",
      x: 0,
      y: 1.1,
      z: -13 * s,
      onTrigger: () => {
        feastWarmth = 1.0;
        playChime([440, 554.37, 659.25, 880], 0.08, 0.25, "triangle", 0.055);
      },
    });
    animHooks.push((dt, t) => {
      feastWarmth = Math.max(0, feastWarmth - dt * 0.4);
      feastGlow.scale.setScalar(1 + Math.sin(t * 4.5) * 0.08 + feastWarmth * 0.35);
      accentLight.color.setHex(0xffc978);
      accentLight.position.set(0, 1.4, -2.0);
      accentLight.intensity = 1.6 + Math.sin(t * 5) * 0.15 + feastWarmth * 1.4;
    });

    // Bangku Perjamuan di sisi depan meja menghadap -Z
    addCedarBench(vox, -13, -4, 13, 0, "-z", pal.accent, "cedar");
    boxObstacles.push({ minX: -2.15, maxX: 2.15, minZ: -0.7, maxZ: 0.12 });
    registerSeatHotspot("feast_bench_c", 0, -2 * s, 0, 0, 5 * s, "Duduk di Meja");
    registerSeatHotspot("feast_bench_l", -9 * s, -2 * s, 0, -9 * s, 5 * s, "Duduk di Meja");
    registerSeatHotspot("feast_bench_r", 9 * s, -2 * s, 0, 9 * s, 5 * s, "Duduk di Meja");
    addOliveTreePot(vox, -26, 22);
  }

  // ── 5. Interactive Bronze Oil Lamp Stand (`Nyalakan Pelita`) ───────────────
  const lxG = Math.round(lampSwitchX / s);
  const lzG = Math.round(lampSwitchZ / s);
  vox.box(lxG - 1, 0, lzG - 1, lxG + 2, 1, lzG + 2, "bronze");
  vox.box(lxG, 1, lzG, lxG + 1, 9, lzG + 1, "bronze");
  vox.box(lxG - 1, 9, lzG - 1, lxG + 2, 10, lzG + 2, "gold");
  circleObstacles.push({ x: (lxG + 0.5) * s, z: (lzG + 0.5) * s, r: 0.32 });

  const lampFlameVox = new Vox(1663);
  lampFlameVox.cone(0, 0, 4, 0, 2.2, 0.8, "warmGlow", 1.6);
  const lampShadeMesh = registerMesh(
    buildVoxelMesh(lampFlameVox, { scale: sf, castShadow: false, depthLayer: 3 }),
  );
  lampShadeMesh.position.set((lxG + 0.5) * s, 10.2 * s, (lzG + 0.5) * s);
  group.add(lampShadeMesh);

  hotspots.push({
    id: "toggle_lamp",
    kind: "interior_prop",
    label: "Nyalakan Pelita",
    x: (lxG + 0.5) * s,
    y: 1.25,
    z: (lzG + 0.5) * s,
    onTrigger: () => {
      lampsLit = !lampsLit;
      mainLight.intensity = lampsLit ? 2.35 : 0.45;
      lampShadeMesh.scale.setScalar(lampsLit ? 1.0 : 0.72);
      for (const b of pendantBulbs) b.visible = lampsLit;
      playChime(lampsLit ? [523.25, 659.25] : [659.25, 440], 0.055, 0.12, "triangle", 0.05);
    },
  });

  // ── 6. Prominent Biblical Figures Inhabiting This Sanctuary ────────────────
  const roomNpcs = selectInteriorNpcs(creation, theme);
  const npcSpots = THEME_NPC_SPOTS[theme] || THEME_NPC_SPOTS.upper_room;

  roomNpcs.forEach((npcSpec, idx) => {
    const spot = npcSpots[idx % npcSpots.length];
    const [nx, nz, defaultYaw] = spot;
    const appearance = sanitizeAppearance({
      ...npcSpec.appearance,
      name: npcSpec.name,
    });
    const rig = buildCharacterAvatarRig(appearance, {
      isLocalPlayer: false,
      scale: 0.135,
      castShadow: false,
    });
    rig.root.position.set(nx, 0, nz);
    group.add(rig.root);
    disposableRigs.push(rig);

    const plate = createInteriorNpcNameplate(npcSpec.name, npcSpec.roleTitle);
    if (plate) {
      plate.sprite.position.set(nx, 1.98, nz);
      group.add(plate.sprite);
      disposableTexs.push(plate.tex);
      disposableMats.push(plate.mat);
    }

    circleObstacles.push({ x: nx, z: nz, r: 0.42 });

    let quoteIdx = 0;
    let waveTimer = 0;
    let curYaw = wrapPi(Math.atan2(-(0 - nx), -(3.5 - nz)) || defaultYaw || Math.PI);

    hotspots.push({
      id: `talk_npc_${idx}`,
      kind: "interior_prop",
      label: `Bicara · ${npcSpec.name}`,
      x: nx,
      y: 1.25,
      z: nz,
      onTrigger: () => {
        waveTimer = 2.6;
        const quotes = npcSpec.quotes || ["Damai sejahtera Tuhan menyertaimu."];
        const spoken = quotes[quoteIdx % quotes.length];
        quoteIdx++;
        playChime([523.25, 659.25, 783.99], 0.065, 0.2, "triangle", 0.055);
        return { message: `${npcSpec.name} (${npcSpec.roleTitle}): "${spoken}"` };
      },
    });

    animHooks.push((dt, t, playerLocalPos) => {
      if (waveTimer > 0) {
        waveTimer = Math.max(0, waveTimer - dt);
      }
      const px = playerLocalPos?.x ?? 0;
      const pz = playerLocalPos?.z ?? 3.85;
      const dx = px - nx;
      const dz = pz - nz;
      const dist = Math.hypot(dx, dz);
      const goalYaw =
        dist < 4.5 && dist > 0.08
          ? Math.atan2(-dx, -dz)
          : wrapPi(Math.PI + defaultYaw + Math.sin(t * 0.45 + idx * 1.9) * 0.16);
      curYaw = wrapPi(curYaw + wrapPi(goalYaw - curYaw) * Math.min(1, dt * 4.5));

      rig.applyPose({
        dt,
        t: t + idx * 1.7,
        yaw: curYaw,
        pitch: dist < 3.0 ? 0.05 : 0,
        speed: 0,
        anim: waveTimer > 0 ? "wave" : "idle",
        jumpY: 0,
        waveTimer,
        isFirstPerson: false,
      });
    });
  });

  // Compile structural shell + fine props into 2 static voxel draw calls
  if (vox.size > 0) {
    const shellMesh = registerMesh(
      buildVoxelMesh(vox, {
        scale: s,
        castShadow: false,
        receiveShadow: false,
        depthLayer: 0,
      }),
    );
    shellMesh.matrixAutoUpdate = false;
    shellMesh.updateMatrix();
    group.add(shellMesh);
  }
  if (fineVox.size > 0) {
    const fineMesh = registerMesh(
      buildVoxelMesh(fineVox, {
        scale: sf,
        castShadow: false,
        receiveShadow: false,
        depthLayer: 2,
      }),
    );
    fineMesh.matrixAutoUpdate = false;
    fineMesh.updateMatrix();
    group.add(fineMesh);
  }

  return {
    roomId: creation.id,
    theme,
    sig: `${creation.id}:${creation.name || ""}:${Object.values(creation.blueprint?.palette || {}).join(",")}`,
    group,
    boxObstacles,
    circleObstacles,
    hotspots,
    step(dt, t, playerLocalPos = null) {
      for (let i = 0; i < animHooks.length; i++) {
        animHooks[i](dt, t, playerLocalPos);
      }
    },
    dispose() {
      for (const geo of disposableGeos) geo.dispose();
      for (const mat of disposableMats) mat.dispose();
      for (const tex of disposableTexs) tex.dispose();
      for (const rig of disposableRigs) rig.dispose?.();
    },
  };
}

// ─── Export 4: Main Interiors, Transit & Contextual Interaction System ───────
export function createInteriorAndTransitSystem({
  scene,
  getCreationEntities,
  getWorld,
  resolveExteriorWalkPosition,
} = {}) {
  const safeResolveExterior =
    typeof resolveExteriorWalkPosition === "function"
      ? resolveExteriorWalkPosition
      : (x, z) => [x, z];

  // Root container at (0, 520, 0) — strictly hidden when outdoors so 0 lights/meshes run outside!
  const interiorGroup = new THREE.Group();
  interiorGroup.name = "pocket-interior-sanctuary";
  interiorGroup.position.set(INTERIOR_ORIGIN.x, INTERIOR_ORIGIN.y, INTERIOR_ORIGIN.z);
  interiorGroup.visible = false;
  scene?.add?.(interiorGroup);

  // Subtle physical 3D Doorstep Mats outside enterable buildings (1 shared geometry, 0 shadow cost)
  const doorwayBeaconsGroup = new THREE.Group();
  doorwayBeaconsGroup.name = "building-doorway-mats";
  scene?.add?.(doorwayBeaconsGroup);
  const doorMatGeo = buildDoorstepMatPrototype();
  let lastDoorBeaconSig = "";
  let doorSyncCooldown = 0;

  // LRU cache of up to 6 compiled rooms
  const roomCache = new Map(); // roomId -> compiledRoom
  let activeRoom = null;
  let activeCreation = null;
  let savedExteriorPose = null;

  // Active transit riding state & seating state
  let ridingState = null; // { rideId, seat, vehicleName, prevHeadingYaw, deltaYaw }
  let seatState = null; // { id, x, y, z, eyeY, yaw, isInterior, standX, standZ }
  let lastSimTime = 0;

  const interactiveRaycaster = new THREE.Raycaster();
  interactiveRaycaster.layers.set(INTERACTIVE_HIT_LAYER);
  const tmpRayOrigin = new THREE.Vector3();
  const tmpRayDir = new THREE.Vector3();

  function iterEntities() {
    const src = getCreationEntities?.();
    if (!src) return [];
    if (src instanceof Map) return src.values();
    if (Array.isArray(src)) return src;
    if (typeof src[Symbol.iterator] === "function") return src;
    return Object.values(src);
  }

  function findEntityById(id) {
    if (!id) return null;
    const src = getCreationEntities?.();
    if (!src) return null;
    if (src instanceof Map) return src.get(id) || null;
    if (Array.isArray(src)) return src.find((e) => e?.id === id) || null;
    return src[id] || null;
  }

  function parseRideId(rawRideId) {
    const str = String(rawRideId || "").trim();
    if (!str) return null;
    const isSecondary = str.endsWith("#sec") || str.endsWith("#tram");
    const baseId = isSecondary ? str.replace(/#(?:sec|tram)$/, "") : str;
    const canonicalRideId = isSecondary ? `${baseId}#sec` : baseId;
    const ent = findEntityById(baseId);
    if (!ent || ent.data?.behavior?.type !== "vehicle_route") return null;
    if (isSecondary && !ent.secondaryVehicle) return null;
    return {
      canonicalRideId,
      baseId,
      isSecondary,
      ent,
      veh: isSecondary ? ent.secondaryVehicle : ent,
    };
  }

  function syncDoorstepBeacons() {
    if (activeRoom) {
      doorwayBeaconsGroup.visible = false;
      return;
    }
    doorwayBeaconsGroup.visible = true;
    const enterable = [];
    let sig = "";
    for (const ent of iterEntities()) {
      if (!ent?.data || !canEnterCreation(ent.data)) continue;
      enterable.push(ent);
      sig += `${ent.id}:${Math.round((ent.x || 0) * 10)}:${Math.round((ent.z || 0) * 10)}:${Math.round((ent.yaw || 0) * 20)}|`;
    }
    if (sig === lastDoorBeaconSig) return;
    lastDoorBeaconSig = sig;

    while (doorwayBeaconsGroup.children.length) {
      doorwayBeaconsGroup.remove(doorwayBeaconsGroup.children[0]);
    }
    const sharedLayer3Mat = getVoxelMaterialForLayer(3);

    for (const ent of enterable) {
      const trig = getBuildingDoorwayTrigger(ent);
      if (!trig) continue;
      const m = new THREE.Mesh(doorMatGeo, sharedLayer3Mat);
      m.castShadow = false;
      m.receiveShadow = true;
      const frontX = Math.sin(trig.buildingYaw);
      const frontZ = Math.cos(trig.buildingYaw);
      const matDist = trig.footprintRadius + 0.42;
      m.position.set(ent.x + frontX * matDist, 0.014, ent.z + frontZ * matDist);
      m.rotation.y = trig.buildingYaw;
      m.matrixAutoUpdate = false;
      m.updateMatrix();
      doorwayBeaconsGroup.add(m);
    }
  }

  function getOrBuildRoom(creation) {
    const id = creation.id;
    const nextSig = `${id}:${creation.name || ""}:${Object.values(creation.blueprint?.palette || {}).join(",")}`;
    let existing = roomCache.get(id);
    if (existing && existing.sig === nextSig) {
      // Refresh LRU position
      roomCache.delete(id);
      roomCache.set(id, existing);
      return existing;
    }
    if (existing) {
      interiorGroup.remove(existing.group);
      existing.dispose();
      roomCache.delete(id);
    }

    const built = buildProceduralRoom(creation);
    built.group.visible = false;
    interiorGroup.add(built.group);
    roomCache.set(id, built);

    while (roomCache.size > MAX_CACHED_ROOMS) {
      let evictedId = null;
      for (const candidateId of roomCache.keys()) {
        if (candidateId !== activeRoom?.roomId) {
          evictedId = candidateId;
          break;
        }
      }
      if (!evictedId) break;
      const stale = roomCache.get(evictedId);
      roomCache.delete(evictedId);
      if (stale) {
        interiorGroup.remove(stale.group);
        stale.dispose();
      }
    }
    return built;
  }

  // ── A. Procedural Voxel Building Interiors API ─────────────────────────────
  function enterBuilding(creationId, fallbackExteriorPose = null) {
    const ent = findEntityById(creationId);
    const creation =
      ent?.data ||
      (getWorld?.()?.creations || []).find((c) => c.id === creationId) ||
      null;
    if (!creation || !canEnterCreation(creation)) {
      return { ok: false, roomId: null, spawnLocal: null, creation: null };
    }

    // Clear riding or sitting before entering
    ridingState = null;
    seatState = null;

    const trig = getBuildingDoorwayTrigger(ent || creation);
    if (trig) {
      const [ex, ez] = safeResolveExterior(trig.exitX, trig.exitZ);
      savedExteriorPose = {
        x: ex,
        z: ez,
        yaw: trig.exitYaw,
        pitch: -0.02,
      };
    } else if (fallbackExteriorPose && Number.isFinite(fallbackExteriorPose.x)) {
      savedExteriorPose = {
        x: fallbackExteriorPose.x,
        z: fallbackExteriorPose.z,
        yaw: fallbackExteriorPose.yaw || 0,
        pitch: -0.02,
      };
    }

    if (activeRoom) {
      activeRoom.group.visible = false;
    }
    const room = getOrBuildRoom(creation);
    activeRoom = room;
    activeCreation = creation;
    room.group.visible = true;
    interiorGroup.visible = true;
    doorwayBeaconsGroup.visible = false;

    playChime([440, 554.37, 659.25], 0.055, 0.14, "triangle", 0.05);

    const spawnLocal = {
      x: 0,
      y: 0,
      z: 3.85,
      yaw: 0,
      pitch: -0.03,
    };
    return {
      ok: true,
      roomId: creation.id,
      spawnLocal,
      creation,
    };
  }

  function exitBuilding() {
    if (!activeRoom) {
      return { ok: false, exteriorPose: null };
    }
    const exitingId = activeRoom.roomId;
    activeRoom.group.visible = false;
    activeRoom = null;
    activeCreation = null;
    interiorGroup.visible = false;
    doorwayBeaconsGroup.visible = true;
    if (seatState?.isInterior) {
      seatState = null;
    }

    let exteriorPose = savedExteriorPose || { x: 0, z: 8, yaw: 0, pitch: -0.02 };
    const liveEnt = findEntityById(exitingId);
    if (liveEnt) {
      const trig = getBuildingDoorwayTrigger(liveEnt);
      if (trig) {
        const [ex, ez] = safeResolveExterior(trig.exitX, trig.exitZ);
        exteriorPose = {
          x: ex,
          z: ez,
          yaw: trig.exitYaw,
          pitch: -0.02,
        };
      }
    }

    playChime([659.25, 523.25], 0.055, 0.14, "triangle", 0.05);
    return { ok: true, exteriorPose };
  }

  function isInside() {
    return Boolean(activeRoom);
  }

  function getCurrentRoomId() {
    return activeRoom ? activeRoom.roomId : null;
  }

  function getCurrentCreation() {
    return activeCreation || null;
  }

  /**
   * Local floor height inside active rooms (`localY = 0` relative to `INTERIOR_ORIGIN.y = 520`).
   * World Y of the interior floor is `INTERIOR_ORIGIN.y + getInteriorFloorHeight(localX, localZ)`.
   */
  function getInteriorFloorHeight(_localX = 0, _localZ = 0) {
    return 0;
  }

  function resolveInteriorWalkPosition(localX, localZ) {
    let x = Math.max(-ROOM_HALF_WALK, Math.min(ROOM_HALF_WALK, Number(localX) || 0));
    let z = Math.max(-ROOM_HALF_WALK, Math.min(ROOM_HALF_WALK, Number(localZ) || 0));
    if (!activeRoom) return [x, z];

    const pr = PLAYER_INTERIOR_RADIUS;
    for (let pass = 0; pass < 2; pass++) {
      for (const c of activeRoom.circleObstacles) {
        const minR = c.r + pr;
        const dx = x - c.x;
        const dz = z - c.z;
        const d = Math.hypot(dx, dz);
        if (d < minR) {
          if (d > 1e-4) {
            x = c.x + (dx / d) * minR;
            z = c.z + (dz / d) * minR;
          } else {
            z = c.z + minR;
          }
        }
      }

      for (const b of activeRoom.boxObstacles) {
        const cx = Math.max(b.minX, Math.min(b.maxX, x));
        const cz = Math.max(b.minZ, Math.min(b.maxZ, z));
        const dx = x - cx;
        const dz = z - cz;
        const d = Math.hypot(dx, dz);
        if (d < pr) {
          if (d > 1e-4) {
            x = cx + (dx / d) * pr;
            z = cz + (dz / d) * pr;
          } else {
            // Inside AABB: push smoothly out the nearest face
            const leftPen = x - (b.minX - pr);
            const rightPen = b.maxX + pr - x;
            const backPen = z - (b.minZ - pr);
            const frontPen = b.maxZ + pr - z;
            const minPen = Math.min(leftPen, rightPen, backPen, frontPen);
            if (minPen === frontPen) z = b.maxZ + pr;
            else if (minPen === backPen) z = b.minZ - pr;
            else if (minPen === leftPen) x = b.minX - pr;
            else x = b.maxX + pr;
          }
        }
      }

      x = Math.max(-ROOM_HALF_WALK, Math.min(ROOM_HALF_WALK, x));
      z = Math.max(-ROOM_HALF_WALK, Math.min(ROOM_HALF_WALK, z));
    }

    return [x, z];
  }

  // ── B. Rideable Transit & Vehicles (`vehicle_route`) API ───────────────────
  const vehicleRoofLocalYCache = new WeakMap();
  const tmpLocalBox = new THREE.Box3();
  const tmpMeshBox = new THREE.Box3();
  const tmpRelMat = new THREE.Matrix4();

  function getVehicleRoofLocalY(veh, ent) {
    const vehGroup = veh?.group || null;
    if (vehGroup?.isObject3D) {
      let cachedUnscaledY = vehicleRoofLocalYCache.get(vehGroup);
      if (cachedUnscaledY === undefined) {
        tmpLocalBox.makeEmpty();
        vehGroup.traverse((obj) => {
          if (!obj.isMesh || obj === ent?.feedMesh || !obj.geometry?.attributes?.position) return;
          if (!obj.geometry.boundingBox) {
            obj.geometry.computeBoundingBox();
          }
          if (!obj.geometry.boundingBox || obj.geometry.boundingBox.isEmpty()) return;
          tmpRelMat.identity();
          let cur = obj;
          while (cur && cur !== vehGroup) {
            cur.updateMatrix();
            tmpRelMat.premultiply(cur.matrix);
            cur = cur.parent;
          }
          tmpMeshBox.copy(obj.geometry.boundingBox).applyMatrix4(tmpRelMat);
          tmpLocalBox.union(tmpMeshBox);
        });
        cachedUnscaledY = !tmpLocalBox.isEmpty()
          ? Math.max(0.8, tmpLocalBox.max.y)
          : Math.max(0.8, Number(vehGroup.userData?.topY || ent?.topY || 2.8));
        vehicleRoofLocalYCache.set(vehGroup, cachedUnscaledY);
      }
      const scaleY = Number(vehGroup.scale?.y) > 0.01 ? Number(vehGroup.scale.y) : 1;
      return cachedUnscaledY * scaleY;
    }
    return Math.max(0.8, Number(vehGroup?.userData?.topY || ent?.topY || 2.8));
  }

  function computeVehicleHeadingFpYaw(vehYaw) {
    // Vehicle faces +Z: fwd = (+sin(vehYaw), +cos(vehYaw)).
    // fpCamera faces -Z: fwd = (-sin(camYaw), -cos(camYaw)) => camYaw = wrapPi(vehYaw + Math.PI).
    return wrapPi((Number(vehYaw) || 0) + Math.PI);
  }

  function computePassengerPose(rideId, seat = 0) {
    const resolved = parseRideId(rideId);
    if (!resolved) return null;
    const { canonicalRideId, isSecondary, ent, veh } = resolved;

    const vx = Number(veh.x) || 0;
    const vy = Number(veh.y ?? 0.092);
    const vz = Number(veh.z) || 0;
    const vYaw = Number(veh.yaw) || 0;
    const moveFactor = Number(veh.moveFactor ?? 0);
    const roofLocalY = getVehicleRoofLocalY(veh, ent);

    const fwdX = Math.sin(vYaw);
    const fwdZ = Math.cos(vYaw);
    const rightX = -Math.cos(vYaw);
    const rightZ = Math.sin(vYaw);

    // Open-air roof-deck seating: unobstructed panoramic view in FP & 100% visible in 3P multiplayer
    const sIdx = Math.max(0, Math.min(3, seat | 0));
    const fwdOff = 0.32 - (sIdx % 2) * 0.72;
    const rightOff = sIdx === 0 ? 0 : sIdx === 1 ? -0.26 : sIdx === 2 ? 0.28 : 0.26;

    const px = vx + fwdX * fwdOff + rightX * rightOff;
    const pz = vz + fwdZ * fwdOff + rightZ * rightOff;
    const bob =
      moveFactor > 0.02 ? Math.sin(lastSimTime * 13.0 + sIdx * 0.9) * 0.008 * moveFactor : 0;
    const seatY = vy + roofLocalY + 0.02 + bob;
    const eyeY = seatY + 1.12;
    const headingYaw = computeVehicleHeadingFpYaw(vYaw);
    const vehicleName = resolveVehicleDisplayName(ent, isSecondary);

    const isActiveLocalRide = Boolean(ridingState && ridingState.rideId === canonicalRideId);
    const deltaYaw = isActiveLocalRide ? ridingState.deltaYaw : 0;

    return {
      x: px,
      y: seatY,
      z: pz,
      eyeX: px,
      eyeY,
      eyeZ: pz,
      yaw: headingYaw,
      deltaYaw,
      vehicleName,
    };
  }

  function boardVehicle(rideId, preferredSeat = 0) {
    const resolved = parseRideId(rideId);
    if (!resolved) {
      return { ok: false, rideId: null, seat: 0, vehicleName: null, pose: null };
    }
    if (activeRoom) {
      exitBuilding();
    }
    seatState = null;

    const seat = Math.max(0, Math.min(3, preferredSeat | 0));
    const vehicleName = resolveVehicleDisplayName(resolved.ent, resolved.isSecondary);
    const initialHeading = computeVehicleHeadingFpYaw(resolved.veh.yaw || 0);

    ridingState = {
      rideId: resolved.canonicalRideId,
      seat,
      vehicleName,
      prevHeadingYaw: initialHeading,
      deltaYaw: 0,
    };

    const pose = computePassengerPose(resolved.canonicalRideId, seat);
    playChime([392, 523.25, 659.25], 0.055, 0.14, "triangle", 0.05);
    return {
      ok: true,
      rideId: resolved.canonicalRideId,
      seat,
      vehicleName,
      pose,
    };
  }

  function hopOffVehicle() {
    if (!ridingState) {
      return { ok: false, exteriorPose: null };
    }
    const prevRide = ridingState;
    ridingState = null;
    seatState = null;

    const resolved = parseRideId(prevRide.rideId);
    if (!resolved) {
      const [fx, fz] = safeResolveExterior(0, 8);
      return { ok: true, exteriorPose: { x: fx, y: 0, z: fz, yaw: 0, pitch: -0.02 } };
    }

    const { veh } = resolved;
    const vx = Number(veh.x) || 0;
    const vz = Number(veh.z) || 0;
    const vYaw = Number(veh.yaw) || 0;
    const rightX = -Math.cos(vYaw);
    const rightZ = Math.sin(vYaw);
    const fwdX = Math.sin(vYaw);
    const fwdZ = Math.cos(vYaw);

    // Test curb-side and opposite-side candidates; pick cleanest sidewalk spot clear of traffic & obstacles
    let bestSpot = null;
    let bestPenalty = Infinity;
    for (const side of [1, -1]) {
      for (const dist of [2.85, 3.45, 4.1]) {
        const rawX = vx + rightX * side * dist + fwdX * 0.35;
        const rawZ = vz + rightZ * side * dist + fwdZ * 0.35;
        const [rx, rz] = safeResolveExterior(rawX, rawZ);
        const pushPenalty = Math.hypot(rx - rawX, rz - rawZ);
        const vehClear = Math.hypot(rx - vx, rz - vz);
        const penalty = pushPenalty * 3.0 + (vehClear < 2.4 ? (2.4 - vehClear) * 8.0 : 0) + (side < 0 ? 0.35 : 0);
        if (penalty < bestPenalty) {
          bestPenalty = penalty;
          bestSpot = [rx, rz];
        }
      }
    }

    const [outX, outZ] = bestSpot || safeResolveExterior(vx + rightX * 3.0, vz + rightZ * 3.0);
    const lookYaw = computeVehicleHeadingFpYaw(vYaw);
    playChime([587.33, 440], 0.055, 0.13, "triangle", 0.045);

    return {
      ok: true,
      exteriorPose: {
        x: outX,
        y: 0,
        z: outZ,
        yaw: lookYaw,
        pitch: -0.02,
      },
    };
  }

  function isRiding() {
    if (ridingState && !parseRideId(ridingState.rideId)) {
      ridingState = null;
      return false;
    }
    return Boolean(ridingState);
  }

  function getRidingState() {
    if (!isRiding()) return null;
    return {
      rideId: ridingState.rideId,
      seat: ridingState.seat,
      vehicleName: ridingState.vehicleName,
    };
  }

  // ── C. Seating State (Interior Chairs + Outdoor Benches) API ───────────────
  function sitAt(seatTarget) {
    if (!seatTarget || !Number.isFinite(seatTarget.x) || !Number.isFinite(seatTarget.z)) {
      return { ok: false, pose: null };
    }
    ridingState = null;
    const isInterior = Boolean(seatTarget.isInterior);
    const sx = Number(seatTarget.x);
    const sy = Number(seatTarget.y) || 0;
    const sz = Number(seatTarget.z);
    const eyeY = Number.isFinite(seatTarget.eyeY) ? Number(seatTarget.eyeY) : sy + SEAT_EYE_OFFSET;
    const yaw = Number(seatTarget.yaw) || 0;

    seatState = {
      id: seatTarget.id || "seat",
      x: sx,
      y: sy,
      z: sz,
      eyeY,
      yaw,
      isInterior,
      standX: Number.isFinite(seatTarget.standX) ? seatTarget.standX : sx - Math.sin(yaw) * 0.85,
      standZ: Number.isFinite(seatTarget.standZ) ? seatTarget.standZ : sz - Math.cos(yaw) * 0.85,
    };
    playChime([440, 523.25], 0.05, 0.11, "sine", 0.04);
    return { ok: true, pose: getSeatPose() };
  }

  function standUp() {
    if (!seatState) return { ok: false, pose: null };
    const prev = seatState;
    seatState = null;

    let sx = prev.standX;
    let sz = prev.standZ;
    if (prev.isInterior) {
      [sx, sz] = resolveInteriorWalkPosition(sx, sz);
    } else {
      [sx, sz] = safeResolveExterior(sx, sz);
    }
    return {
      ok: true,
      pose: {
        x: sx,
        y: 0,
        z: sz,
        eyeY: FP_DEFAULT_EYE_HEIGHT,
        yaw: prev.yaw,
        isInterior: prev.isInterior,
      },
    };
  }

  function isSitting() {
    return Boolean(seatState);
  }

  function getSeatPose() {
    if (!seatState) return null;
    const { x, y, z, eyeY, yaw, isInterior } = seatState;
    return {
      x,
      y,
      z,
      eyeY,
      yaw,
      isInterior,
      worldX: isInterior ? INTERIOR_ORIGIN.x + x : x,
      worldY: isInterior ? INTERIOR_ORIGIN.y + y : y,
      worldZ: isInterior ? INTERIOR_ORIGIN.z + z : z,
      worldEyeY: isInterior ? INTERIOR_ORIGIN.y + eyeY : eyeY,
    };
  }

  function handleMovementWake(moveInputMag = 0, isJumping = false) {
    if (seatState && (Math.abs(moveInputMag) > 0.08 || isJumping)) {
      return standUp();
    }
    return null;
  }

  // ── Outdoor Prop Seat & Interactive Contraption Helpers ────────────────────
  function buildOutdoorPropSeatTarget(prop) {
    const px = Number(prop.x) || 0;
    const pz = Number(prop.z) || 0;
    const pyaw = Number(prop.yaw) || 0;
    // In villagers.js, both `bench` and `bus_stop` have backrests on -Z and face local +Z
    const frontX = Math.sin(pyaw);
    const frontZ = Math.cos(pyaw);
    const seatForward = prop.kind === "bus_stop" ? 0.06 : 0.1;
    const sx = px + frontX * seatForward;
    const sz = pz + frontZ * seatForward;
    const seatYaw = wrapPi(pyaw + Math.PI);
    const [standX, standZ] = safeResolveExterior(px + frontX * 1.05, pz + frontZ * 1.05);
    return {
      id: prop.id || `prop-${prop.kind}`,
      x: sx,
      y: 0.16,
      z: sz,
      eyeY: 0.16 + SEAT_EYE_OFFSET,
      yaw: seatYaw,
      isInterior: false,
      standX,
      standZ,
    };
  }

  function triggerOutdoorInteractiveEntity(ent, wx, wy, wz, yaw, pitch) {
    if (!ent?.interactive?.trigger) return null;
    // 1. Try precision crosshair raycast against `ent.interactive.hitMeshes` first
    if (ent.interactive.hitMeshes?.length) {
      const cp = Math.cos(pitch);
      tmpRayOrigin.set(wx, wy, wz);
      tmpRayDir.set(-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp).normalize();
      interactiveRaycaster.set(tmpRayOrigin, tmpRayDir);
      interactiveRaycaster.far = 9.0;
      const hits = interactiveRaycaster.intersectObjects(ent.interactive.hitMeshes, false);
      if (hits.length > 0 && hits[0].object?.userData?.interactiveAction) {
        const res = ent.interactive.trigger(hits[0].object.userData.interactiveAction);
        if (res !== undefined) return res;
      }
    }

    // 2. Smart walk-up fallback per mini-game / contraption kind
    const kind = ent.interactive.kind;
    if (kind === "tic_tac_toe") {
      for (const cell of [4, 0, 2, 6, 8, 1, 3, 5, 7]) {
        const msg = ent.interactive.trigger({ cell });
        if (msg !== null) return msg;
      }
      return null;
    }
    if (kind === "connect_four") {
      for (const col of [3, 2, 4, 1, 5, 0, 6]) {
        const msg = ent.interactive.trigger({ col });
        if (msg !== null) return msg;
      }
      return null;
    }
    if (kind === "whack_a_mole") {
      return ent.interactive.trigger({ hole: Math.floor(Math.random() * 9) });
    }
    if (kind === "floor_piano") {
      return ent.interactive.trigger({ riff: true });
    }
    if (kind === "simon_synth") {
      return ent.interactive.trigger({ pad: 0 });
    }
    if (kind === "lights_out") {
      return ent.interactive.trigger({ rune: 4 });
    }
    if (kind === "basketball_hoop") {
      return ent.interactive.trigger({ spot: 1 });
    }
    return ent.interactive.trigger({});
  }

  // ── D. Contextual Interaction Target Scanner ───────────────────────────────
  function findBestInteractionTarget({
    fpActive = false,
    localX,
    localY,
    localZ,
    worldX = 0,
    worldY = FP_DEFAULT_EYE_HEIGHT,
    worldZ = 0,
    yaw = 0,
    pitch = 0,
  } = {}) {
    // Priority 1: Currently riding a vehicle
    if (isRiding()) {
      const activeRideId = ridingState.rideId;
      return {
        kind: "hop_off",
        id: activeRideId,
        label: "Turun",
        keyHint: "E",
        execute: () => hopOffVehicle(),
      };
    }

    // Priority 2: Currently sitting
    if (isSitting()) {
      return {
        kind: "stand_up",
        id: seatState.id || "seat",
        label: "Berdiri",
        keyHint: "E",
        execute: () => standUp(),
      };
    }

    const fwdX = -Math.sin(yaw);
    const fwdZ = -Math.cos(yaw);
    const cosP = Math.cos(pitch);
    const look3X = fwdX * cosP;
    const look3Y = Math.sin(pitch);
    const look3Z = fwdZ * cosP;

    // Priority 3: Inside a procedural Biblical building interior
    if (activeRoom) {
      const lx = Number.isFinite(localX) ? localX : worldX - INTERIOR_ORIGIN.x;
      const ly = Number.isFinite(localY) ? localY : worldY - INTERIOR_ORIGIN.y;
      const lz = Number.isFinite(localZ) ? localZ : worldZ - INTERIOR_ORIGIN.z;
      const eyeLocalY = ly > 0.4 ? ly : FP_DEFAULT_EYE_HEIGHT;

      let best = null;
      let bestScore = Infinity;

      // Check Front Exit Door at (0, 1.35, 5.05), welcome mat centered around z = 4.65
      {
        const dx = 0 - lx;
        const dz = 5.05 - lz;
        const d2 = Math.hypot(dx, dz);
        const dot2 = d2 > 1e-4 ? (dx * fwdX + dz * fwdZ) / d2 : 1;
        if ((d2 < 1.65 && dot2 > -0.25) || (d2 < 3.1 && dot2 > 0.42) || d2 < 1.0) {
          const score = d2 * (1.25 - 0.5 * Math.max(0, dot2));
          bestScore = score;
          best = {
            kind: "exit_building",
            id: activeRoom.roomId,
            label: "Keluar",
            keyHint: "E",
            execute: () => exitBuilding(),
          };
        }
      }

      // Check interactive room hotspots (seats + animated Biblical props + bronze lamp toggle)
      for (const hs of activeRoom.hotspots) {
        const dx = hs.x - lx;
        const dy = (hs.y ?? 1.0) - eyeLocalY;
        const dz = hs.z - lz;
        const d2 = Math.hypot(dx, dz);
        if (d2 > 2.85) continue;
        const dot2 = d2 > 1e-4 ? (dx * fwdX + dz * fwdZ) / d2 : 1;
        const d3 = Math.hypot(dx, dy, dz) || 1;
        const dot3 = (dx * look3X + dy * look3Y + dz * look3Z) / d3;

        if (dot2 < 0.25 && !(d2 < 1.25 && dot2 > -0.15)) continue;
        const score = d2 * (1.35 - 0.58 * Math.max(0, dot3));
        if (score < bestScore) {
          bestScore = score;
          best = {
            kind: hs.kind,
            id: `${activeRoom.roomId}:${hs.id}`,
            label: hs.label,
            keyHint: "E",
            execute: () => {
              if (hs.kind === "sit" && hs.seatTarget) {
                return sitAt(hs.seatTarget);
              }
              const res = hs.onTrigger?.();
              return {
                ok: true,
                id: hs.id,
                label: hs.label,
                message: typeof res === "string" ? res : res?.message || null,
              };
            },
          };
        }
      }

      return best;
    }

    // Priority 4: Outdoors in 1st-person Walk mode
    if (!fpActive) return null;

    const wx = Number(worldX) || 0;
    const wy = Number(worldY) || FP_DEFAULT_EYE_HEIGHT;
    const wz = Number(worldZ) || 0;

    // 4a. Nearby boardable `vehicle_route` vehicles (none on pure Biblical island, kept safe for user builds)
    let bestVehicle = null;
    let bestVehScore = Infinity;
    for (const ent of iterEntities()) {
      if (ent?.data?.behavior?.type !== "vehicle_route") continue;
      const candidates = [{ rideId: ent.id, veh: ent, isSec: false }];
      if (ent.secondaryVehicle) {
        candidates.push({
          rideId: `${ent.id}#sec`,
          veh: ent.secondaryVehicle,
          isSec: true,
        });
      }

      for (const c of candidates) {
        const dx = c.veh.x - wx;
        const dz = c.veh.z - wz;
        const d = Math.hypot(dx, dz);
        if (d >= 7.2) continue;
        const dot = d > 1e-4 ? (dx * fwdX + dz * fwdZ) / d : 1;
        if (dot < 0.12 && d > 3.7) continue;

        const stoppedBoost = c.veh.dwellingStop || (c.veh.moveFactor ?? 1) < 0.25 ? 0.72 : 1.0;
        const lookBoost = 1.25 - 0.52 * Math.max(0, dot);
        const score = d * stoppedBoost * lookBoost;
        if (score < bestVehScore) {
          bestVehScore = score;
          const vName = resolveVehicleDisplayName(ent, c.isSec);
          bestVehicle = {
            kind: "board_vehicle",
            id: c.rideId,
            label: `Naik ${vName}`,
            keyHint: "E",
            execute: () => boardVehicle(c.rideId, 0),
          };
        }
      }
    }
    if (bestVehicle) return bestVehicle;

    // 4b. Nearby enterable building (doorway proximity OR facade look-cone)
    let bestBuilding = null;
    let bestBldScore = Infinity;
    for (const ent of iterEntities()) {
      if (!ent?.data || !canEnterCreation(ent.data)) continue;
      const trig = getBuildingDoorwayTrigger(ent);
      if (!trig) continue;

      const doorDx = trig.doorX - wx;
      const doorDz = trig.doorZ - wz;
      const doorDist = Math.hypot(doorDx, doorDz);
      const centerDx = ent.x - wx;
      const centerDz = ent.z - wz;
      const centerDist = Math.hypot(centerDx, centerDz);
      const maxConeDist = (trig.footprintRadius || 3.4) + 3.9;

      if (doorDist >= trig.triggerRadius && centerDist >= maxConeDist) continue;

      const dotDoor = doorDist > 1e-4 ? (doorDx * fwdX + doorDz * fwdZ) / doorDist : 1;
      const dotCenter = centerDist > 1e-4 ? (centerDx * fwdX + centerDz * fwdZ) / centerDist : 1;

      const nearDoor =
        doorDist < trig.triggerRadius && (dotDoor > -0.15 || dotCenter > 0.05 || doorDist < 2.3);
      const inFacadeCone = centerDist < maxConeDist && dotCenter > 0.32;
      if (!nearDoor && !inFacadeCone) continue;

      const effDist = nearDoor ? doorDist * 0.85 : centerDist - trig.footprintRadius * 0.65;
      const score = Math.max(0.2, effDist) * (1.28 - 0.45 * Math.max(dotDoor, dotCenter, 0));
      if (score < bestBldScore) {
        bestBldScore = score;
        const shortBld = shortenActionNoun(ent.data.name, "Bangunan", 3);
        bestBuilding = {
          kind: "enter_building",
          id: ent.id,
          label: `Masuk ${shortBld}`,
          keyHint: "E",
          execute: () => enterBuilding(ent.id, { x: wx, z: wz, yaw, pitch }),
        };
      }
    }
    if (bestBuilding) return bestBuilding;

    // 4c. Nearby interactive creation (`ent.interactive` within `< 5.0m` in view)
    let bestInteractive = null;
    let bestIntScore = Infinity;
    for (const ent of iterEntities()) {
      if (!ent?.interactive) continue;
      const dx = ent.x - wx;
      const dz = ent.z - wz;
      const rawDist = Math.hypot(dx, dz);
      const edgeAllowance = Math.max(0, Math.min(2.2, (ent.footprintRadius || 1.8) - 1.5));
      const effDist = Math.max(0, rawDist - edgeAllowance);
      if (effDist >= 5.0) continue;

      const dot = rawDist > 1e-4 ? (dx * fwdX + dz * fwdZ) / rawDist : 1;
      if (dot < 0.28 && rawDist > 2.2) continue;

      const score = effDist * (1.3 - 0.5 * Math.max(0, dot));
      if (score < bestIntScore) {
        bestIntScore = score;
        const verb = MINI_GAME_PLAY_KINDS.has(ent.interactive.kind) ? "Main" : "Aktifkan";
        const shortTitle = shortenActionNoun(ent.data?.name, "Karya", 2);
        bestInteractive = {
          kind: "interactive_creation",
          id: ent.id,
          label: `${verb} ${shortTitle}`,
          keyHint: "E",
          execute: () => ({
            ok: true,
            creation: ent.data,
            message: triggerOutdoorInteractiveEntity(ent, wx, wy, wz, yaw, pitch),
          }),
        };
      }
    }
    if (bestInteractive) return bestInteractive;

    // 4d. Nearby outdoor bench (`world.props` within `< 2.6m` in view)
    const props = getWorld?.()?.props || [];
    let bestBench = null;
    let bestBenchScore = Infinity;
    for (const pr of props) {
      if (pr.kind !== "bench" && pr.kind !== "bus_stop") continue;
      const dx = pr.x - wx;
      const dz = pr.z - wz;
      const d = Math.hypot(dx, dz);
      if (d >= 2.6) continue;
      const dot = d > 1e-4 ? (dx * fwdX + dz * fwdZ) / d : 1;
      if (dot < 0.22 && !(d < 1.35 && dot > -0.15)) continue;

      const score = d * (1.3 - 0.45 * Math.max(0, dot));
      if (score < bestBenchScore) {
        bestBenchScore = score;
        bestBench = {
          kind: "sit",
          id: pr.id || `prop-${pr.kind}`,
          label: "Duduk",
          keyHint: "E",
          execute: () => sitAt(buildOutdoorPropSeatTarget(pr)),
        };
      }
    }
    return bestBench;
  }

  // ── Simulation Step & Cleanup ──────────────────────────────────────────────
  function step(dt, t, inputState = null) {
    lastSimTime = Number(t) || 0;

    // Auto-stand if caller passes WASD/joystick movement beyond deadzone or jump
    if (seatState && inputState) {
      const moveMag = Math.hypot(inputState.inFwd || 0, inputState.inRight || 0);
      if (moveMag > 0.08 || Boolean(inputState.jumping)) {
        standUp();
      }
    }

    // Track vehicle `deltaYaw` smoothly while riding
    if (ridingState) {
      const resolved = parseRideId(ridingState.rideId);
      if (!resolved) {
        ridingState = null;
      } else {
        const curHeading = computeVehicleHeadingFpYaw(resolved.veh.yaw || 0);
        ridingState.deltaYaw = wrapPi(curHeading - ridingState.prevHeadingYaw);
        ridingState.prevHeadingYaw = curHeading;
      }
    }

    // Animate active interior room props & Biblical NPCs only when inside
    if (activeRoom) {
      const playerLocalPos =
        inputState && Number.isFinite(inputState.localX) && Number.isFinite(inputState.localZ)
          ? { x: inputState.localX, z: inputState.localZ }
          : null;
      activeRoom.step(dt, lastSimTime, playerLocalPos);
    } else {
      doorSyncCooldown -= dt;
      if (doorSyncCooldown <= 0) {
        doorSyncCooldown = 0.5;
        syncDoorstepBeacons();
      }
    }
  }

  function dispose() {
    ridingState = null;
    seatState = null;
    activeRoom = null;
    activeCreation = null;
    for (const room of roomCache.values()) {
      interiorGroup.remove(room.group);
      room.dispose();
    }
    roomCache.clear();
    scene?.remove?.(interiorGroup);
    scene?.remove?.(doorwayBeaconsGroup);
    doorMatGeo.dispose();
  }

  return {
    // A. Building Interiors
    enterBuilding,
    exitBuilding,
    isInside,
    getCurrentRoomId,
    getCurrentCreation,
    resolveInteriorWalkPosition,
    getInteriorFloorHeight,

    // B. Rideable Transit & Vehicles
    boardVehicle,
    hopOffVehicle,
    isRiding,
    getRidingState,
    computePassengerPose,

    // C. Seating
    sitAt,
    standUp,
    isSitting,
    getSeatPose,
    handleMovementWake,

    // D. Contextual Interaction Scanner + Lifecycle
    findBestInteractionTarget,
    step,
    dispose,
  };
}
