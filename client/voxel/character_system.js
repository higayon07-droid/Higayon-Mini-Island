// Articulated Biblical Voxel Avatar Rig, Appearance Schema/Storage, Presets, and Multiplayer Remote Avatar Manager.

import * as THREE from "three";
import { Vox, buildVoxelMesh } from "./vox.js";

export const AVATAR_STORAGE_KEY = "geminisland_bible_avatar_v1";

export const AVATAR_OPTIONS = Object.freeze({
  skinColors: Object.freeze([
    "#fae0cb", // porcelain peach
    "#f4cba6", // warm fair
    "#eab586", // golden honey
    "#d99866", // warm olive tan
    "#c27d4c", // amber bronze
    "#9e5e36", // rich chestnut
    "#764226", // deep espresso
    "#522c1a", // warm cacao
    "#f7ead9", // radiant angel alabaster
    "#d4a46a", // sunlit desert bronze
  ]),
  hairStyles: Object.freeze([
    "prophet",
    "patriarch",
    "short",
    "curly",
    "long",
    "braided",
    "nazirite",
    "none",
  ]),
  hairColors: Object.freeze([
    "#242024", // jet black
    "#3f2a1d", // dark espresso
    "#6e4326", // warm chestnut
    "#9e5a2b", // copper auburn
    "#c99746", // golden sandy
    "#8e8f96", // elder iron gray
    "#e4e7ed", // patriarch snowy white
    "#543927", // cedar brown
  ]),
  hatStyles: Object.freeze([
    "none",
    "shepherd_wrap",
    "veil",
    "turban",
    "crown",
    "halo",
    "olive_wreath",
    "helmet",
  ]),
  hatColors: Object.freeze([
    "#f2eadb", // linen cream
    "#4c82d4", // Nazareth sky blue
    "#be3438", // royal crimson
    "#7a56b8", // royal purple
    "#f4c44e", // temple gold
    "#c86d49", // terracotta ochre
    "#3d6b5e", // cedar green
    "#2d323b", // obsidian slate
    "#d9a74a", // desert sand gold
    "#fcfaf5", // pure white
  ]),
  eyeStyles: Object.freeze([
    "classic",
    "happy",
    "gentle",
    "beard_wise",
    "beard_prophet",
    "starry",
  ]),
  accessories: Object.freeze([
    "none",
    "staff",
    "wings",
    "harp",
    "tablets",
    "scroll",
    "cape",
    "tambourine",
    "sash",
  ]),
  accessoryColors: Object.freeze([
    "#8f5e36", // cedar wood
    "#f4c44e", // temple gold
    "#fcfaf5", // radiant white
    "#be3438", // royal crimson
    "#4c82d4", // sapphire blue
    "#7a56b8", // royal purple
    "#58ad52", // olive green
    "#d9773b", // desert ochre
    "#c5ccd4", // silver
    "#6e4328", // dark leather
  ]),
  topStyles: Object.freeze([
    "prophet_robe",
    "shepherd_tunic",
    "multicolor",
    "royal_mantle",
    "fisherman",
    "armor",
    "sackcloth",
  ]),
  topColors: Object.freeze([
    "#f2eadb", // linen cream
    "#4c82d4", // Galilee blue
    "#be3438", // royal crimson
    "#7a56b8", // royal purple
    "#c86d49", // desert terracotta
    "#3d6b5e", // olive cedar
    "#d9a74a", // golden ochre
    "#fcfaf5", // angel white
    "#6e553e", // shepherd brown
    "#2f5696", // deep sapphire
  ]),
  bottomStyles: Object.freeze([
    "long_robe",
    "tunic_skirt",
    "shepherd_pants",
    "cuffed_linen",
  ]),
  bottomColors: Object.freeze([
    "#e6dcc8", // natural linen
    "#6e553e", // shepherd earth
    "#2f5696", // deep sapphire
    "#7a3b34", // burgundy robe
    "#5b4a73", // royal violet
    "#3d6b5e", // olive moss
    "#363942", // dark slate
    "#cbb894", // desert sand
  ]),
  shoeColors: Object.freeze([
    "#6e4328", // sandal leather
    "#8f5e36", // tan leather
    "#4a3121", // dark hide
    "#c9935b", // light rawhide
    "#d9a74a", // golden sandal
    "#fcfaf5", // white linen sandal
    "#262930", // charcoal leather
    "#a8443a", // crimson strap
  ]),
});

export const AVATAR_LABELS = Object.freeze({
  none: "Tanpa",
  prophet: "Nabi",
  patriarch: "Bapa Leluhur",
  short: "Pendek",
  curly: "Ikal Gembala",
  long: "Panjang",
  braided: "Kepang",
  nazirite: "Simson (Nazir)",
  shepherd_wrap: "Tudung Gembala",
  veil: "Kerudung",
  turban: "Sorban Imam",
  crown: "Mahkota Emas",
  halo: "Halo Malaikat",
  olive_wreath: "Mahkota Zaitun",
  helmet: "Ketopong",
  classic: "Damai",
  happy: "Sukacita",
  gentle: "Lembut",
  beard_wise: "Janggut Bijak",
  beard_prophet: "Janggut Nabi",
  starry: "Penuh Iman",
  staff: "Tongkat",
  wings: "Sayap Malaikat",
  harp: "Harpa Daud",
  tablets: "Loh Batu",
  scroll: "Gulungan Kitab",
  cape: "Jubah Luar",
  tambourine: "Rebana Miriam",
  sash: "Selempang",
  prophet_robe: "Jubah Nabi",
  shepherd_tunic: "Tunik Gembala",
  multicolor: "Jubah Warna-Warni",
  royal_mantle: "Jubah Raja",
  fisherman: "Nelayan Galilea",
  armor: "Zirah Perang",
  sackcloth: "Kain Goni",
  long_robe: "Jubah Panjang",
  tunic_skirt: "Tunik Selutut",
  shepherd_pants: "Celana Gembala",
  cuffed_linen: "Linen Lipat",
});

export const BIBLICAL_CHARACTER_PRESETS = Object.freeze([
  {
    key: "musa",
    name: "Musa",
    title: "Nabi Keluaran",
    story: "Pembelah Laut Merah dan pembawa Dua Loh Batu Sepuluh Perintah Allah.",
    appearance: {
      name: "Musa",
      skin: "#d99866",
      hairStyle: "patriarch",
      hairColor: "#e4e7ed",
      hatStyle: "shepherd_wrap",
      hatColor: "#f2eadb",
      eyeStyle: "beard_prophet",
      accessory: "tablets",
      accessoryColor: "#8f5e36",
      topStyle: "prophet_robe",
      topColor: "#c86d49",
      bottomStyle: "long_robe",
      bottomColor: "#6e553e",
      shoeColor: "#6e4328",
    },
  },
  {
    key: "daud",
    name: "Daud",
    title: "Gembala & Raja Pemazmur",
    story: "Gembala muda penakluk Goliat yang memuji Tuhan dengan harpa emas.",
    appearance: {
      name: "Daud",
      skin: "#eab586",
      hairStyle: "curly",
      hairColor: "#6e4326",
      hatStyle: "crown",
      hatColor: "#be3438",
      eyeStyle: "happy",
      accessory: "harp",
      accessoryColor: "#f4c44e",
      topStyle: "royal_mantle",
      topColor: "#4c82d4",
      bottomStyle: "tunic_skirt",
      bottomColor: "#2f5696",
      shoeColor: "#8f5e36",
    },
  },
  {
    key: "nuh",
    name: "Nuh",
    title: "Pembangun Bahtera",
    story: "Orang benar yang membangun bahtera besar untuk menyelamatkan keluarga dan satwa.",
    appearance: {
      name: "Nuh",
      skin: "#d99866",
      hairStyle: "patriarch",
      hairColor: "#e4e7ed",
      hatStyle: "none",
      hatColor: "#f2eadb",
      eyeStyle: "beard_prophet",
      accessory: "staff",
      accessoryColor: "#8f5e36",
      topStyle: "shepherd_tunic",
      topColor: "#6e553e",
      bottomStyle: "long_robe",
      bottomColor: "#cbb894",
      shoeColor: "#4a3121",
    },
  },
  {
    key: "ester",
    name: "Ester",
    title: "Ratu Pemberani",
    story: "Ratu Israel di Persia yang dengan berani memohon keselamatan bagi bangsanya.",
    appearance: {
      name: "Ester",
      skin: "#eab586",
      hairStyle: "braided",
      hairColor: "#242024",
      hatStyle: "crown",
      hatColor: "#7a56b8",
      eyeStyle: "gentle",
      accessory: "cape",
      accessoryColor: "#7a56b8",
      topStyle: "royal_mantle",
      topColor: "#7a56b8",
      bottomStyle: "long_robe",
      bottomColor: "#5b4a73",
      shoeColor: "#d9a74a",
    },
  },
  {
    key: "maria",
    name: "Maria",
    title: "Ibu Yesus",
    story: "Perempuan Nazaret yang taat dan penuh kasih menerima kabar sukacita dari surga.",
    appearance: {
      name: "Maria",
      skin: "#f4cba6",
      hairStyle: "long",
      hairColor: "#3f2a1d",
      hatStyle: "veil",
      hatColor: "#4c82d4",
      eyeStyle: "gentle",
      accessory: "sash",
      accessoryColor: "#fcfaf5",
      topStyle: "prophet_robe",
      topColor: "#fcfaf5",
      bottomStyle: "long_robe",
      bottomColor: "#2f5696",
      shoeColor: "#c9935b",
    },
  },
  {
    key: "yusuf",
    name: "Yusuf",
    title: "Pemimpi Berjubah Indah",
    story: "Anak Yakub berjubah warna-warni yang setia hingga diangkat menjadi penguasa Mesir.",
    appearance: {
      name: "Yusuf",
      skin: "#d99866",
      hairStyle: "short",
      hairColor: "#242024",
      hatStyle: "none",
      hatColor: "#f4c44e",
      eyeStyle: "starry",
      accessory: "scroll",
      accessoryColor: "#f4c44e",
      topStyle: "multicolor",
      topColor: "#be3438",
      bottomStyle: "long_robe",
      bottomColor: "#e6dcc8",
      shoeColor: "#8f5e36",
    },
  },
  {
    key: "daniel",
    name: "Daniel",
    title: "Nabi di Gua Singa",
    story: "Nabi yang tetap tekun berdoa kepada Allah dan dilindungi dari kawanan singa.",
    appearance: {
      name: "Daniel",
      skin: "#c27d4c",
      hairStyle: "prophet",
      hairColor: "#242024",
      hatStyle: "turban",
      hatColor: "#2f5696",
      eyeStyle: "beard_wise",
      accessory: "scroll",
      accessoryColor: "#f4c44e",
      topStyle: "royal_mantle",
      topColor: "#2f5696",
      bottomStyle: "long_robe",
      bottomColor: "#363942",
      shoeColor: "#6e4328",
    },
  },
  {
    key: "rut",
    name: "Rut",
    title: "Pemungut Gandum Setia",
    story: "Perempuan Moab yang setia mendampingi Naomi dan memungut gandum di Betlehem.",
    appearance: {
      name: "Rut",
      skin: "#d99866",
      hairStyle: "long",
      hairColor: "#3f2a1d",
      hatStyle: "veil",
      hatColor: "#d9a74a",
      eyeStyle: "happy",
      accessory: "sash",
      accessoryColor: "#d9a74a",
      topStyle: "shepherd_tunic",
      topColor: "#c86d49",
      bottomStyle: "long_robe",
      bottomColor: "#cbb894",
      shoeColor: "#8f5e36",
    },
  },
  {
    key: "simson",
    name: "Simson",
    title: "Hakim Perkasa",
    story: "Nazir Allah berambut panjang yang dikaruniai kekuatan luar biasa membela Israel.",
    appearance: {
      name: "Simson",
      skin: "#c27d4c",
      hairStyle: "nazirite",
      hairColor: "#242024",
      hatStyle: "none",
      hatColor: "#d9a74a",
      eyeStyle: "beard_wise",
      accessory: "cape",
      accessoryColor: "#d9773b",
      topStyle: "armor",
      topColor: "#d9a74a",
      bottomStyle: "tunic_skirt",
      bottomColor: "#6e553e",
      shoeColor: "#4a3121",
    },
  },
  {
    key: "petrus",
    name: "Petrus",
    title: "Nelayan Penjala Manusia",
    story: "Nelayan Danau Galilea yang dipanggil Yesus menjadi murid dan pemimpin rasul.",
    appearance: {
      name: "Petrus",
      skin: "#d99866",
      hairStyle: "curly",
      hairColor: "#543927",
      hatStyle: "none",
      hatColor: "#4c82d4",
      eyeStyle: "beard_wise",
      accessory: "staff",
      accessoryColor: "#8f5e36",
      topStyle: "fisherman",
      topColor: "#3d6b5e",
      bottomStyle: "cuffed_linen",
      bottomColor: "#6e553e",
      shoeColor: "#6e4328",
    },
  },
  {
    key: "miriam",
    name: "Miriam",
    title: "Nabiah Pujian",
    story: "Saudara perempuan Musa yang menabuh rebana memimpin pujian setelah menyeberangi laut.",
    appearance: {
      name: "Miriam",
      skin: "#d99866",
      hairStyle: "braided",
      hairColor: "#3f2a1d",
      hatStyle: "veil",
      hatColor: "#be3438",
      eyeStyle: "happy",
      accessory: "tambourine",
      accessoryColor: "#f4c44e",
      topStyle: "prophet_robe",
      topColor: "#f2eadb",
      bottomStyle: "long_robe",
      bottomColor: "#7a3b34",
      shoeColor: "#c9935b",
    },
  },
  {
    key: "gabriel",
    name: "Gabriel",
    title: "Malaikat Pembawa Kabar",
    story: "Utusan surgawi yang menyampaikan kabar kelahiran Juruselamat dengan sukacita.",
    appearance: {
      name: "Gabriel",
      skin: "#f7ead9",
      hairStyle: "long",
      hairColor: "#c99746",
      hatStyle: "halo",
      hatColor: "#f4c44e",
      eyeStyle: "starry",
      accessory: "wings",
      accessoryColor: "#f4c44e",
      topStyle: "royal_mantle",
      topColor: "#fcfaf5",
      bottomStyle: "long_robe",
      bottomColor: "#e6dcc8",
      shoeColor: "#d9a74a",
    },
  },
]);

function sanitizeName(val) {
  if (typeof val !== "string") return "";
  return val.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 16);
}

function sanitizeHex(val, fallbackList, fallbackIndex = 0) {
  if (typeof val === "string") {
    const clean = val.replace(/[\u0000-\u001f\u007f]/g, "").trim().toLowerCase();
    if (/^#[0-9a-f]{6}$/.test(clean)) return clean;
    if (/^#[0-9a-f]{3}$/.test(clean)) {
      return `#${clean[1]}${clean[1]}${clean[2]}${clean[2]}${clean[3]}${clean[3]}`;
    }
  }
  return fallbackList[fallbackIndex % fallbackList.length];
}

function sanitizeEnum(val, allowed, fallbackIndex = 0) {
  if (typeof val === "string" && allowed.includes(val)) return val;
  return allowed[fallbackIndex % allowed.length];
}

export function sanitizeAppearance(raw) {
  const src = raw && typeof raw === "object" ? raw : {};
  return {
    name: sanitizeName(src.name),
    skin: sanitizeHex(src.skin, AVATAR_OPTIONS.skinColors, 2),
    hairStyle: sanitizeEnum(src.hairStyle, AVATAR_OPTIONS.hairStyles, 0),
    hairColor: sanitizeHex(src.hairColor, AVATAR_OPTIONS.hairColors, 1),
    hatStyle: sanitizeEnum(src.hatStyle, AVATAR_OPTIONS.hatStyles, 0),
    hatColor: sanitizeHex(src.hatColor, AVATAR_OPTIONS.hatColors, 0),
    eyeStyle: sanitizeEnum(src.eyeStyle, AVATAR_OPTIONS.eyeStyles, 0),
    accessory: sanitizeEnum(src.accessory, AVATAR_OPTIONS.accessories, 0),
    accessoryColor: sanitizeHex(src.accessoryColor, AVATAR_OPTIONS.accessoryColors, 0),
    topStyle: sanitizeEnum(src.topStyle, AVATAR_OPTIONS.topStyles, 0),
    topColor: sanitizeHex(src.topColor, AVATAR_OPTIONS.topColors, 0),
    bottomStyle: sanitizeEnum(src.bottomStyle, AVATAR_OPTIONS.bottomStyles, 0),
    bottomColor: sanitizeHex(src.bottomColor, AVATAR_OPTIONS.bottomColors, 0),
    shoeColor: sanitizeHex(src.shoeColor, AVATAR_OPTIONS.shoeColors, 0),
  };
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function randomizeAppearance(keepName = true, currentName = "") {
  if (!keepName || !sanitizeName(currentName)) {
    const preset = pickRandom(BIBLICAL_CHARACTER_PRESETS);
    return sanitizeAppearance({
      ...preset.appearance,
      name: keepName ? sanitizeName(currentName) || preset.name : preset.name,
    });
  }

  const naturalSkins = AVATAR_OPTIONS.skinColors.slice(0, 8);
  const skin = Math.random() < 0.88 ? pickRandom(naturalSkins) : pickRandom(AVATAR_OPTIONS.skinColors);

  const styledHairs = AVATAR_OPTIONS.hairStyles.filter((h) => h !== "none");
  const hairStyle = Math.random() < 0.92 ? pickRandom(styledHairs) : "none";
  const hairColor = pickRandom(AVATAR_OPTIONS.hairColors);

  const nonNoneHats = AVATAR_OPTIONS.hatStyles.filter((h) => h !== "none");
  const hatStyle = Math.random() < 0.25 ? "none" : pickRandom(nonNoneHats);
  const hatColor = pickRandom(AVATAR_OPTIONS.hatColors);

  const eyeStyle = pickRandom(AVATAR_OPTIONS.eyeStyles);

  const nonNoneAcc = AVATAR_OPTIONS.accessories.filter((a) => a !== "none");
  const accessory = Math.random() < 0.2 ? "none" : pickRandom(nonNoneAcc);
  const accessoryColor = pickRandom(AVATAR_OPTIONS.accessoryColors);

  const topStyle = pickRandom(AVATAR_OPTIONS.topStyles);
  const topColor = pickRandom(AVATAR_OPTIONS.topColors);
  const bottomStyle = pickRandom(AVATAR_OPTIONS.bottomStyles);
  const bottomColor = pickRandom(AVATAR_OPTIONS.bottomColors);
  const shoeColor = pickRandom(AVATAR_OPTIONS.shoeColors);

  return sanitizeAppearance({
    name: sanitizeName(currentName),
    skin,
    hairStyle,
    hairColor,
    hatStyle,
    hatColor,
    eyeStyle,
    accessory,
    accessoryColor,
    topStyle,
    topColor,
    bottomStyle,
    bottomColor,
    shoeColor,
  });
}

export function appearanceSignature(appearance) {
  const a = sanitizeAppearance(appearance);
  return [
    a.skin,
    a.hairStyle,
    a.hairColor,
    a.hatStyle,
    a.hatColor,
    a.eyeStyle,
    a.accessory,
    a.accessoryColor,
    a.topStyle,
    a.topColor,
    a.bottomStyle,
    a.bottomColor,
    a.shoeColor,
  ].join("|");
}

export function saveAppearance(appearance) {
  const clean = sanitizeAppearance(appearance);
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(AVATAR_STORAGE_KEY, JSON.stringify(clean));
    }
  } catch {
    // Ignore storage quota or private mode failures
  }
  return clean;
}

export function loadSavedAppearance() {
  try {
    if (typeof localStorage !== "undefined") {
      const raw = localStorage.getItem(AVATAR_STORAGE_KEY);
      if (raw) {
        return sanitizeAppearance(JSON.parse(raw));
      }
    }
  } catch {
    // Fall through to fresh Biblical character preset
  }
  const fresh = randomizeAppearance(false, "");
  saveAppearance(fresh);
  return fresh;
}

// ---------------- Hex Color Helpers ----------------

function hexToRgb(hex) {
  const h = hex.startsWith("#") ? hex.slice(1) : hex;
  const n = parseInt(h, 16);
  if (Number.isNaN(n)) return [220, 210, 200];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r, g, b) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    "#" +
    ((1 << 24) | (clamp(r) << 16) | (clamp(g) << 8) | clamp(b))
      .toString(16)
      .slice(1)
  );
}

function shadeHex(hex, factor) {
  const [r, g, b] = hexToRgb(hex);
  return rgbToHex(r * factor, g * factor, b * factor);
}

function mixHex(hexA, hexB, t) {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

const FULL_COVER_HATS = new Set(["shepherd_wrap", "veil", "turban", "helmet"]);
const TOP_CROWN_HATS = new Set(["crown", "halo", "olive_wreath"]);

// ---------------- Biblical Micro-Voxel Sculpting ----------------

function sculptTorsoVox(a) {
  const v = new Vox(311);
  const top = a.topColor;
  const topDark = shadeHex(top, 0.82);
  const topLight = shadeHex(top, 1.15);
  const acc = a.accessoryColor;
  const accDark = shadeHex(acc, 0.8);
  const accLight = shadeHex(acc, 1.16);
  const skinNeck = shadeHex(a.skin, 0.92);
  const bottom = a.bottomColor;

  // Base torso block: x[-4..4], y[0..10], z[-2..3] (chest faces +Z)
  v.box(-4, 0, -2, 4, 10, 3, top);
  v.box(-4, 0, -2, 4, 1, 3, topDark);

  // Biblical Tunics & Robes (front chest details kept flush at z <= 3 for clean FP sightlines)
  if (a.topStyle === "prophet_robe") {
    // Cream inner tunic + draped diagonal prophet mantle + rope/cloth girdle
    v.box(-2, 7, 2, 2, 10, 3, "#f7f1e3");
    v.box(-1, 8, 2, 1, 10, 3, skinNeck);
    for (let i = 0; i < 8; i++) {
      v.box(-4 + i, 2 + i, 2, -2 + i, 3 + i, 3, topDark);
      v.box(-4 + i, 2 + i, -3, -2 + i, 3 + i, -2, topDark);
    }
    v.box(-4, 2, -3, 4, 4, 3, "#7a4e2d");
    v.box(-1, 2, 2, 1, 4, 3, "#f4c44e");
  } else if (a.topStyle === "shepherd_tunic") {
    // Belted pastoral tunic with diagonal leather satchel strap
    v.box(-2, 8, 2, 2, 10, 3, topLight);
    v.box(-1, 8, 2, 1, 10, 3, skinNeck);
    for (let i = 0; i < 7; i++) {
      v.box(-3 + i, 3 + i, 2, -2 + i, 4 + i, 3, "#6e4328");
    }
    v.box(-4, 2, -3, 4, 4, 3, "#5c3b22");
    v.box(-1, 2, 2, 1, 4, 3, "#d9a74a");
  } else if (a.topStyle === "multicolor") {
    // Joseph's iconic Coat of Many Colors!
    const stripes = ["#be3438", "#f4c44e", "#4c82d4", "#58ad52", "#ec8438", "#7a56b8", "#fcfaf5"];
    for (let y = 0; y < 10; y++) {
      const c1 = stripes[y % stripes.length];
      const c2 = stripes[(y + 3) % stripes.length];
      v.box(-4, y, -2, 0, y + 1, 3, c1);
      v.box(0, y, -2, 4, y + 1, 3, c2);
    }
    v.box(-1, 8, 2, 1, 10, 3, skinNeck);
    v.box(-4, 2, -3, 4, 4, 3, "#f4c44e");
    v.box(-1, 2, 2, 1, 4, 3, "#be3438");
  } else if (a.topStyle === "royal_mantle") {
    // King David / Solomon / Queen Esther gold-trimmed royal tunic
    v.box(-3, 8, 2, 3, 10, 3, "#f4c44e");
    v.box(-2, 8, 2, 2, 10, 3, topLight);
    v.box(-1, 8, 2, 1, 10, 3, skinNeck);
    // Vertical gold brocade band + gemstone brooch + royal belt
    v.box(-1, 0, 2, 1, 8, 3, "#f4c44e");
    v.put(0, 6, 2, "#5ce6db", 0.6);
    v.box(-4, 2, -3, 4, 4, 3, "#f4c44e");
    v.box(-1, 2, 2, 1, 4, 3, "#be3438");
  } else if (a.topStyle === "fisherman") {
    // Galilean fisherman woven tunic + crossed rope sash
    v.box(-2, 7, 2, 2, 10, 3, "#e6dcc8");
    v.box(-1, 8, 2, 1, 10, 3, skinNeck);
    v.box(-4, 0, -2, 4, 2, 3, topDark);
    v.box(-4, 2, -3, 4, 4, 3, "#cbb894");
    v.box(-2, 1, 2, -1, 3, 3, "#8f5e36");
  } else if (a.topStyle === "armor") {
    // Biblical bronze/gold breastplate of Gideon/Joshua/Armor of God
    v.box(-4, 4, -2, 4, 10, 3, "#c79428");
    v.box(-3, 5, 2, 3, 9, 3, "#f4c44e");
    v.box(-2, 6, 2, 2, 8, 3, "#d9a74a");
    v.box(-1, 9, 2, 1, 10, 3, skinNeck);
    v.box(-4, 2, -3, 4, 4, 3, "#6e4328");
    v.box(-1, 2, 2, 1, 4, 3, "#f4c44e");
  } else if (a.topStyle === "sackcloth") {
    // Humble penitent prophet cloth with knotted rope cord
    for (let y = 1; y < 10; y += 2) {
      v.box(-4, y, -2, 4, y + 1, 3, shadeHex(top, 0.9));
    }
    v.box(-1, 8, 2, 1, 10, 3, skinNeck);
    v.box(-4, 2, -3, 4, 3, 3, "#cbb894");
    v.box(-2, 0, 2, -1, 3, 3, "#cbb894");
  }

  // Seamless skirt/robe flare over hip joint
  if (a.bottomStyle === "long_robe" || a.bottomStyle === "tunic_skirt") {
    v.box(-4, -1, -2, 4, 1, 3, bottom);
  }

  // Biblical Gear & Relics
  if (a.accessory === "staff") {
    // Shepherd's crook / Moses' staff slung diagonally on back with iconic curved crook above right shoulder
    for (let i = -3; i < 12; i++) {
      const sx = Math.round(-4 + i * 0.45);
      v.box(sx, i, -4, sx + 1, i + 1, -3, acc);
    }
    // Curved shepherd crook top above shoulder
    v.box(1, 12, -4, 4, 13, -3, accLight);
    v.box(3, 10, -4, 4, 12, -3, accLight);
    v.box(2, 10, -4, 3, 11, -3, acc);
    // Strap across chest
    v.box(-4, 9, -3, -3, 10, 3, "#6e4328");
    v.box(3, 9, -3, 4, 10, 3, "#6e4328");
  } else if (a.accessory === "wings") {
    const featherInner = "#fcfaf5";
    for (const dir of [-1, 1]) {
      const bx = (x0, x1) => (dir === 1 ? [x0, x1] : [-x1, -x0]);
      {
        const [x0, x1] = bx(2, 5);
        v.box(x0, 4, -4, x1, 10, -2, featherInner, 0.25);
      }
      {
        const [x0, x1] = bx(5, 8);
        v.box(x0, 5, -4, x1, 11, -3, acc, 0.35);
        v.box(x0, 3, -4, x1 - dir, 5, -3, featherInner, 0.2);
      }
      {
        const [x0, x1] = bx(8, 11);
        v.box(x0, 6, -4, x1, 12, -3, accLight, 0.45);
      }
    }
  } else if (a.accessory === "harp") {
    // King David's golden U-shaped lyre/harp worn on back + shoulder strap
    for (let i = 0; i < 7; i++) {
      v.box(-3 + i, 3 + i, 2, -2 + i, 4 + i, 3, "#6e4328");
    }
    v.box(-3, 2, -5, 3, 4, -3, acc);
    v.box(-3, 4, -5, -2, 10, -3, accLight);
    v.box(2, 4, -5, 3, 10, -3, accLight);
    v.box(-3, 9, -5, 3, 11, -3, acc);
    // Glowing harp strings
    v.box(-1, 4, -4, 0, 9, -3, "#fff4c2", 0.55);
    v.box(1, 4, -4, 2, 9, -3, "#fff4c2", 0.55);
  } else if (a.accessory === "tablets") {
    // Two Stone Tablets of the Ten Commandments on back + leather straps
    v.box(-4, 2, -5, -1, 9, -3, "#8e948c");
    v.box(1, 2, -5, 4, 9, -3, "#8e948c");
    v.box(-3, 9, -5, -2, 10, -3, "#b4afa5");
    v.box(2, 9, -5, 3, 10, -3, "#b4afa5");
    // Etched commandment lines in gold
    v.box(-3, 7, -6, -2, 8, -5, "#f4c44e", 0.4);
    v.box(-3, 4, -6, -2, 5, -5, "#f4c44e", 0.4);
    v.box(2, 7, -6, 3, 8, -5, "#f4c44e", 0.4);
    v.box(2, 4, -6, 3, 5, -5, "#f4c44e", 0.4);
    v.box(-4, 4, 2, -3, 10, 3, "#6e4328");
    v.box(3, 4, 2, 4, 10, 3, "#6e4328");
  } else if (a.accessory === "scroll") {
    // Sacred parchment scroll slung diagonally on back
    for (let i = 0; i < 8; i++) {
      v.box(-3 + i, 2 + i, -5, -1 + i, 4 + i, -3, "#faf3e3");
    }
    v.box(-4, 1, -5, -2, 3, -3, acc);
    v.box(4, 9, -5, 6, 11, -3, acc);
    v.box(-4, 9, -3, -3, 10, 3, "#6e4328");
    v.box(3, 9, -3, 4, 10, 3, "#6e4328");
  } else if (a.accessory === "cape") {
    v.box(-4, 9, -3, 4, 10, 3, accDark);
    v.box(-4, 3, -4, 4, 9, -2, acc);
    v.box(-5, -4, -4, 5, 3, -2, acc);
    v.box(-5, -4, -4, 5, -3, -2, accLight);
  } else if (a.accessory === "tambourine") {
    // Miriam's golden tambourine on back/side + sash
    v.cylinderAxis("z", 1, 5, -5, -3, 3.2, acc);
    v.cylinderAxis("z", 1, 5, -4, -3, 2.2, "#faf3e3");
    v.put(-2, 5, -4, "#f4c44e", 0.6);
    v.put(4, 5, -4, "#f4c44e", 0.6);
    v.put(1, 8, -4, "#f4c44e", 0.6);
    for (let i = 0; i < 7; i++) {
      v.box(-3 + i, 3 + i, 2, -2 + i, 4 + i, 3, accDark);
    }
  } else if (a.accessory === "sash") {
    // Royal / priestly woven sash
    v.box(-4, 8, -3, 4, 10, 3, acc);
    for (let i = 0; i < 7; i++) {
      v.box(-3 + i, 3 + i, 2, -1 + i, 4 + i, 3, accLight);
      v.box(-3 + i, 3 + i, -3, -1 + i, 4 + i, -2, acc);
    }
  }

  return v;
}

function sculptHeadVox(a) {
  const v = new Vox(419);
  const skin = a.skin;
  const [sr, sg, sb] = hexToRgb(skin);
  const skinLum = (0.2126 * sr + 0.7152 * sg + 0.0722 * sb) / 255;
  const skinWarm = mixHex(skin, "#e86e62", skinLum < 0.36 ? 0.28 : 0.22);
  const hair = a.hairColor;
  const hairLight = shadeHex(hair, 1.14);
  const hairDark = shadeHex(hair, 0.82);
  const hat = a.hatColor;
  const hatDark = shadeHex(hat, 0.8);
  const hatLight = shadeHex(hat, 1.16);

  // Neck post inside headPivot
  v.box(-2, -1, -2, 2, 0, 1, shadeHex(skin, 0.92));

  // Base 8x8x8 head skull: x[-4..4), y[0..8), z[-4..4)
  v.box(-4, 0, -4, 4, 8, 4, skin);
  v.box(-5, 2, -1, -4, 5, 1, skinWarm);
  v.box(4, 2, -1, 5, 5, 1, skinWarm);

  // Hair sculpting (keeps front face x[-3..3), y[0..7) unobstructed)
  const fullCover = FULL_COVER_HATS.has(a.hatStyle);
  const topCrownHat = TOP_CROWN_HATS.has(a.hatStyle);

  if (a.hairStyle !== "none") {
    const capTopY = fullCover ? 7 : 9;
    v.box(-4, 6, -5, 4, capTopY, 2, hair);
    v.box(-4, 7, 2, 4, capTopY, 4, hair);
    v.box(-5, 4, -4, -4, capTopY - 1, 2, hair);
    v.box(4, 4, -4, 5, capTopY - 1, 2, hair);
    v.box(-4, 2, -5, 4, 6, -4, hairDark);

    if (a.hairStyle === "short") {
      if (!fullCover) {
        v.box(-4, 8, -4, 4, 9, 4, hairLight);
        v.box(-3, 7, 3, 3, 8, 5, hair);
      }
    } else if (a.hairStyle === "curly") {
      v.box(-5, 3, -5, 5, 7, -3, hair);
      v.box(-5, 4, -3, -4, 7, 3, hairLight);
      v.box(4, 4, -3, 5, 7, 3, hairLight);
      if (!fullCover) {
        v.box(-4, 7, 3, 4, 8, 5, hair);
        v.box(-5, 7, -5, 5, 10, 4, hair);
        v.box(-4, 10, -4, 4, 11, 3, hairLight);
      }
    } else if (a.hairStyle === "long" || a.hairStyle === "prophet") {
      v.box(-4, -3, -5, 4, 6, -4, hair);
      v.box(-5, -2, -4, -4, 6, 3, hair);
      v.box(4, -2, -4, 5, 6, 3, hair);
      v.box(-5, -1, 1, -4, 6, 3, hairLight);
      v.box(4, -1, 1, 5, 6, 3, hairLight);
      if (!fullCover) {
        v.box(-4, 7, 3, 4, 8, 5, hair);
        v.box(-4, 8, -4, 4, 10, 4, hairLight);
      }
    } else if (a.hairStyle === "patriarch") {
      v.box(-5, -3, -5, 5, 7, -3, hair);
      v.box(-5, -1, -3, -4, 7, 3, hairLight);
      v.box(4, -1, -3, 5, 7, 3, hairLight);
      if (!fullCover && !topCrownHat) {
        v.box(-4, 7, 3, 4, 8, 5, hair);
        v.box(-4, 8, -4, 4, 10, 4, hairLight);
      }
    } else if (a.hairStyle === "braided") {
      v.box(-5, -2, -4, -4, 6, 2, hairLight);
      v.box(4, -2, -4, 5, 6, 2, hairLight);
      v.box(-4, 0, -5, 4, 6, -4, hair);
      if (!fullCover) {
        v.box(-4, 7, -4, 4, 9, 4, hair);
        v.box(-4, 8, -1, 4, 10, 2, hairLight);
      }
    } else if (a.hairStyle === "nazirite") {
      // Samson's thick flowing seven-braid mane down back & shoulders
      v.box(-5, -5, -6, 5, 7, -4, hair);
      v.box(-5, -4, -4, -4, 7, 3, hairLight);
      v.box(4, -4, -4, 5, 7, 3, hairLight);
      if (!fullCover) {
        v.box(-5, 7, -5, 5, 10, 4, hair);
        v.box(-4, 10, -4, 4, 11, 3, hairLight);
        v.box(-4, 7, 3, 4, 8, 5, "#d9a74a");
      }
    }
  }

  // Biblical Headwear (kept at y >= 7 on front so face stays clear)
  if (a.hatStyle === "shepherd_wrap") {
    // Traditional shepherd keffiyeh headcloth + dark cord band (agal)
    v.box(-5, 7, -5, 5, 10, 5, hat);
    v.box(-4, 10, -4, 4, 11, 4, hatLight);
    v.box(-5, 7, -5, 5, 8, 5, "#2d241e");
    // Flowing cloth sides & back
    v.box(-5, -1, -5, -4, 7, 2, hat);
    v.box(4, -1, -5, 5, 7, 2, hat);
    v.box(-4, -2, -5, 4, 7, -4, hatDark);
  } else if (a.hatStyle === "veil") {
    // Graceful draped head veil (Maria / Rut / Miriam)
    v.box(-5, 7, -5, 5, 10, 4, hat);
    v.box(-4, 10, -4, 4, 11, 3, hatLight);
    v.box(-5, -2, -5, -4, 7, 2, hat);
    v.box(4, -2, -5, 5, 7, 2, hat);
    v.box(-4, -3, -5, 4, 7, -4, hatDark);
    v.box(-4, 7, 3, 4, 8, 5, "#f4c44e");
  } else if (a.hatStyle === "turban") {
    // High Priest / Wise Man wrapped turban with gold jewel
    v.box(-5, 7, -5, 5, 10, 5, hat);
    v.box(-5, 9, -4, 5, 12, 4, hatLight);
    v.box(-3, 12, -3, 3, 13, 3, hat);
    v.box(-1, 8, 4, 1, 11, 6, "#f4c44e", 0.35);
    v.put(0, 9, 5, "#be3438");
  } else if (a.hatStyle === "crown") {
    const gold = "#f4c44e";
    const goldDark = "#c79428";
    v.box(-4, 8, -4, 4, 10, 4, gold);
    v.clear(-3, 9, -3, 3, 12, 3);
    for (const x of [-4, -1, 3]) {
      v.put(x, 10, 3, gold);
      v.put(x, 10, -4, gold);
    }
    for (const z of [-2, 1]) {
      v.put(-4, 10, z, gold);
      v.put(3, 10, z, gold);
    }
    v.box(-1, 8, 4, 1, 10, 5, hat);
    v.put(-3, 9, 4, goldDark);
    v.put(2, 9, 4, goldDark);
  } else if (a.hatStyle === "halo") {
    // Floating luminous golden halo ring above head
    v.ringAxis("y", 0, 0, 12, 13, 4.4, 2.7, "#f4c44e", 0.9);
  } else if (a.hatStyle === "olive_wreath") {
    // Olive-branch peace wreath around brow
    v.box(-5, 7, -5, 5, 8, 5, "#58ad52");
    v.clear(-4, 7, -4, 4, 9, 4);
    v.put(-4, 8, 4, "#78c86c");
    v.put(3, 8, 4, "#78c86c");
    v.put(0, 8, 4, "#f4c44e");
  } else if (a.hatStyle === "helmet") {
    // Bronze / gold warrior helmet with crest (Daud / Gideon / Armor of God)
    v.box(-5, 7, -5, 5, 10, 5, "#c79428");
    v.box(-4, 10, -4, 4, 11, 4, "#f4c44e");
    v.box(-1, 10, -4, 1, 13, 4, hat);
    v.box(-5, 3, -2, -4, 7, 1, "#c79428");
    v.box(4, 3, -2, 5, 7, 1, "#c79428");
  }

  // Facial Features & Biblical Beards (sculpted last)
  const darkEye = "#12141c";
  const whiteEye = "#ffffff";
  const mouthCol = skinLum < 0.34 ? "#100a0e" : "#26141a";
  const tongueCol = "#e25d5d";
  const browBase = a.hairStyle === "none" ? shadeHex(skin, 0.52) : shadeHex(hair, 0.76);
  const [br, bg, bb] = hexToRgb(browBase);
  const browLum = (0.2126 * br + 0.7152 * bg + 0.0722 * bb) / 255;
  const browCol =
    Math.abs(browLum - skinLum) < 0.14
      ? skinLum < 0.35
        ? "#14161e"
        : shadeHex(browBase, 0.62)
      : browBase;

  v.put(-4, 3, 3, skinWarm);
  v.put(3, 3, 3, skinWarm);

  // Expressive eyes
  v.box(-3, 6, 3, -1, 7, 4, browCol);
  v.box(1, 6, 3, 3, 7, 4, browCol);

  if (a.eyeStyle === "happy") {
    const happyEyeCol = skinLum < 0.34 ? "#0b0d13" : darkEye;
    v.box(-3, 5, 3, -1, 6, 4, happyEyeCol);
    v.put(-4, 4, 3, happyEyeCol);
    v.box(1, 5, 3, 3, 6, 4, happyEyeCol);
    v.put(3, 4, 3, happyEyeCol);
    v.box(-2, 2, 3, 2, 3, 4, whiteEye);
    v.box(-2, 1, 3, 2, 2, 4, mouthCol);
    v.box(-1, 1, 3, 1, 2, 4, tongueCol);
  } else if (a.eyeStyle === "starry") {
    v.box(-3, 4, 3, -1, 6, 4, "#1b1f33");
    v.box(1, 4, 3, 3, 6, 4, "#1b1f33");
    v.put(-2, 5, 3, "#f6d55c", 0.9);
    v.put(-3, 4, 3, whiteEye, 0.85);
    v.put(1, 5, 3, "#f6d55c", 0.9);
    v.put(2, 4, 3, whiteEye, 0.85);
    v.box(-2, 1, 3, 2, 2, 4, mouthCol);
    v.put(-3, 2, 3, mixHex(skin, mouthCol, 0.72));
    v.put(2, 2, 3, mixHex(skin, mouthCol, 0.72));
  } else {
    // Classic / Gentle / Bearded eyes
    v.box(-3, 4, 3, -2, 6, 4, whiteEye);
    v.box(-2, 4, 3, -1, 6, 4, darkEye);
    v.box(1, 4, 3, 2, 6, 4, darkEye);
    v.box(2, 4, 3, 3, 6, 4, whiteEye);

    if (a.eyeStyle === "beard_wise") {
      // Sculpted short beard & mustache
      v.box(-4, 0, 2, 4, 3, 4, hairDark);
      v.box(-3, -1, 3, 3, 1, 5, hair);
      v.box(-2, 2, 3, 2, 3, 5, hairLight);
      v.box(-1, 1, 4, 1, 2, 5, mouthCol);
    } else if (a.eyeStyle === "beard_prophet") {
      // Full flowing patriarch / prophet beard
      v.box(-4, 0, 2, 4, 3, 4, hair);
      v.box(-3, -3, 2, 3, 1, 5, hair);
      v.box(-2, -4, 3, 2, -2, 5, hairLight);
      v.box(-2, 2, 3, 2, 3, 5, hairLight);
      v.box(-1, 1, 4, 1, 2, 5, mouthCol);
    } else {
      const cornerCol = skinLum < 0.34 ? "#181015" : mixHex(skin, mouthCol, 0.72);
      v.box(-2, 1, 3, 2, 2, 4, mouthCol);
      v.put(-3, 2, 3, cornerCol);
      v.put(2, 2, 3, cornerCol);
      if (a.eyeStyle === "gentle") {
        v.put(-3, 3, 3, mixHex(skin, "#ec8db0", 0.35));
        v.put(2, 3, 3, mixHex(skin, "#ec8db0", 0.35));
      }
    }
  }

  return v;
}

function sculptArmVox(a, isLeft) {
  const v = new Vox(isLeft ? 503 : 509);
  const top = a.topColor;
  const topDark = shadeHex(top, 0.84);
  const skin = a.skin;
  const x0 = isLeft ? -1 : -2;
  const x1 = isLeft ? 2 : 1;

  if (a.topStyle === "multicolor") {
    const stripes = ["#be3438", "#f4c44e", "#4c82d4", "#58ad52", "#ec8438"];
    for (let i = 0; i < 6; i++) {
      v.box(x0, -5 + i, -1, x1, -4 + i, 2, stripes[i % stripes.length]);
    }
    v.box(x0, -8, -1, x1, -5, 2, skin);
  } else if (a.topStyle === "shepherd_tunic" || a.topStyle === "fisherman") {
    v.box(x0, -4, -1, x1, 1, 2, top);
    v.box(x0, -8, -1, x1, -4, 2, skin);
  } else if (a.topStyle === "royal_mantle") {
    v.box(x0, -5, -1, x1, 1, 2, top);
    v.box(x0, -6, -1, x1, -5, 2, "#f4c44e");
    v.box(x0, -8, -1, x1, -6, 2, skin);
  } else if (a.topStyle === "armor") {
    v.box(x0, -4, -1, x1, 1, 2, "#c79428");
    v.box(x0, -5, -1, x1, -4, 2, "#6e4328");
    v.box(x0, -8, -1, x1, -5, 2, skin);
  } else {
    v.box(x0, -5, -1, x1, 1, 2, top);
    v.box(x0, -6, -1, x1, -5, 2, topDark);
    v.box(x0, -8, -1, x1, -6, 2, skin);
  }

  return v;
}

function sculptLegVox(a, isLeft) {
  const v = new Vox(isLeft ? 607 : 613);
  const pants = a.bottomColor;
  const pantsDark = shadeHex(pants, 0.84);
  const pantsLight = shadeHex(pants, 1.18);
  const sandal = a.shoeColor;
  const sandalSole = shadeHex(sandal, 0.72);

  // Leg spans x[-1..2], y[-8..0], z[-2..2]
  if (a.bottomStyle === "long_robe") {
    v.box(-2, -6, -2, 3, 0, 2, pants);
    v.box(-2, -6, -2, 3, -5, 2, pantsLight);
  } else if (a.bottomStyle === "tunic_skirt") {
    v.box(-2, -3, -2, 3, 0, 2, pants);
    v.box(-1, -6, -1, 2, -3, 2, a.skin);
  } else if (a.bottomStyle === "cuffed_linen") {
    v.box(-1, -4, -2, 2, 0, 2, pants);
    v.box(-1, -6, -2, 2, -4, 2, pantsLight);
  } else {
    // shepherd_pants
    v.box(-1, -6, -2, 2, 0, 2, pants);
    v.box(-1, -1, -2, 2, 0, 2, pantsDark);
  }

  // Biblical leather sandals over bare feet
  v.box(-1, -7, -2, 2, -5, 3, a.skin);
  v.box(-1, -7, 0, 2, -6, 2, sandal);
  v.box(-1, -8, -2, 2, -7, 4, sandalSole);

  return v;
}

// ---------------- Articulated Voxel Character Rig ----------------

function disposeObjectGeometries(group) {
  group.traverse((obj) => {
    if (obj.isMesh && obj.geometry) {
      obj.geometry.dispose();
    }
  });
  while (group.children.length > 0) {
    group.remove(group.children[0]);
  }
}

export function buildCharacterAvatarRig(appearance, options = {}) {
  const {
    isLocalPlayer = false,
    scale = 0.145,
    castShadow = true,
  } = options;

  const s = scale;
  const vs = s * 0.5;

  const root = new THREE.Group();
  root.name = isLocalPlayer ? "local-avatar-rig" : "remote-avatar-rig";

  const bodyPivot = new THREE.Group();
  bodyPivot.name = "bodyPivot";
  root.add(bodyPivot);

  const torsoPivot = new THREE.Group();
  torsoPivot.name = "torsoPivot";
  torsoPivot.position.set(0, 4.0 * s, 0);
  bodyPivot.add(torsoPivot);

  const headPivot = new THREE.Group();
  headPivot.name = "headPivot";
  headPivot.position.set(0, 9.2 * s, 0);
  bodyPivot.add(headPivot);

  const leftArm = new THREE.Group();
  leftArm.name = "leftArm";
  leftArm.position.set(2.35 * s, 8.7 * s, 0);
  bodyPivot.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.name = "rightArm";
  rightArm.position.set(-2.35 * s, 8.7 * s, 0);
  bodyPivot.add(rightArm);

  const leftLeg = new THREE.Group();
  leftLeg.name = "leftLeg";
  leftLeg.position.set(1.12 * s, 4.1 * s, 0);
  bodyPivot.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.name = "rightLeg";
  rightLeg.position.set(-1.12 * s, 4.1 * s, 0);
  bodyPivot.add(rightLeg);

  let currentAppearance = sanitizeAppearance(appearance);
  let currentSig = "";
  let fpMode = false;
  let gaitPhase = 0;
  let smoothBodyLift = 0;
  let smoothTorsoRx = 0;
  let smoothLeftLegRx = 0;
  let smoothRightLegRx = 0;
  let smoothLeftArmRx = 0;
  let smoothLeftArmRz = 0;
  let smoothRightArmRx = 0;
  let smoothRightArmRy = 0;
  let smoothRightArmRz = 0;

  function rebuildParts(cleanApp) {
    disposeObjectGeometries(torsoPivot);
    disposeObjectGeometries(headPivot);
    disposeObjectGeometries(leftArm);
    disposeObjectGeometries(rightArm);
    disposeObjectGeometries(leftLeg);
    disposeObjectGeometries(rightLeg);

    const limbCast = Boolean(castShadow && isLocalPlayer);

    const torsoMesh = buildVoxelMesh(sculptTorsoVox(cleanApp), {
      scale: vs,
      depthLayer: 0,
      castShadow: Boolean(castShadow),
    });
    torsoMesh.position.set(0, 0, -0.25 * s);
    torsoPivot.add(torsoMesh);

    const headMesh = buildVoxelMesh(sculptHeadVox(cleanApp), {
      scale: vs,
      depthLayer: 1,
      castShadow: Boolean(castShadow),
    });
    headPivot.add(headMesh);

    const lArmMesh = buildVoxelMesh(sculptArmVox(cleanApp, true), {
      scale: vs,
      depthLayer: 3,
      castShadow: limbCast,
    });
    lArmMesh.position.set(0.18 * s, 0, -0.25 * s);
    leftArm.add(lArmMesh);

    const rArmMesh = buildVoxelMesh(sculptArmVox(cleanApp, false), {
      scale: vs,
      depthLayer: 3,
      castShadow: limbCast,
    });
    rArmMesh.position.set(-0.18 * s, 0, -0.25 * s);
    rightArm.add(rArmMesh);

    const lLegMesh = buildVoxelMesh(sculptLegVox(cleanApp, true), {
      scale: vs,
      depthLayer: 2,
      castShadow: limbCast,
    });
    lLegMesh.position.set(-0.25 * s, -0.1 * s, 0);
    leftLeg.add(lLegMesh);

    const rLegMesh = buildVoxelMesh(sculptLegVox(cleanApp, false), {
      scale: vs,
      depthLayer: 2,
      castShadow: limbCast,
    });
    rLegMesh.position.set(-0.25 * s, -0.1 * s, 0);
    rightLeg.add(rLegMesh);
  }

  function setAppearance(nextAppearance) {
    const clean = sanitizeAppearance(nextAppearance);
    currentAppearance = clean;
    const nextSig = appearanceSignature(clean);
    if (nextSig !== currentSig) {
      currentSig = nextSig;
      rebuildParts(clean);
    }
    return clean;
  }

  function setFirstPersonMode(isFp) {
    fpMode = Boolean(isFp);
    headPivot.visible = !fpMode;
    const legZ = fpMode ? 0.05 * (s / 0.145) : 0;
    leftLeg.position.z = legZ;
    rightLeg.position.z = legZ;
    if (fpMode) {
      bodyPivot.position.set(0, -0.05 + smoothBodyLift, -0.22);
    } else {
      bodyPivot.position.set(0, smoothBodyLift, 0);
    }
  }

  function applyPose({
    dt = 0.016,
    t = 0,
    yaw = 0,
    pitch = 0,
    speed = 0,
    anim = "idle",
    jumpY = 0,
    waveTimer = 0,
    isFirstPerson,
  } = {}) {
    const safeDt = Math.max(0.0005, Math.min(0.1, Number(dt) || 0.016));
    if (typeof isFirstPerson === "boolean" && isFirstPerson !== fpMode) {
      setFirstPersonMode(isFirstPerson);
    }

    root.rotation.y = (Number(yaw) || 0) + Math.PI;

    if (!fpMode) {
      headPivot.rotation.x = Math.max(-0.55, Math.min(0.55, -(Number(pitch) || 0) * 0.65));
    } else {
      headPivot.rotation.x = 0;
    }

    const isSeated = anim === "sit" || anim === "ride";
    const isJumping = !isSeated && (anim === "jump" || jumpY > 0.03);
    const isWaving = waveTimer > 0 || anim === "wave";
    const effSpeed = isSeated
      ? 0
      : Math.max(0, Number(speed) || (anim === "run" ? 8.2 : anim === "walk" ? 4.6 : 0));
    const moveFactor = Math.min(1.35, effSpeed / 5.4);
    const isSprinting = !isSeated && (anim === "run" || effSpeed > 6.4);

    if (moveFactor > 0.04 && !isJumping) {
      gaitPhase += safeDt * (6.8 + effSpeed * 0.85);
    }

    let goalBodyLift = 0;
    let goalTorsoRx = 0;
    let goalLLegRx = 0;
    let goalRLegRx = 0;
    let goalLArmRx = 0;
    let goalLArmRz = 0.04;
    let goalRArmRx = 0;
    let goalRArmRy = 0;
    let goalRArmRz = -0.04;

    if (isSeated) {
      goalBodyLift = -1.15 * s;
      goalLLegRx = -1.35;
      goalRLegRx = -1.35;
      goalLArmRx = -0.42;
      goalRArmRx = -0.42;
      goalLArmRz = 0.06;
      goalRArmRz = -0.06;
    } else if (isJumping) {
      goalBodyLift = 0.02;
      goalTorsoRx = 0.06;
      goalLLegRx = -0.58;
      goalRLegRx = 0.34;
      if (fpMode) {
        goalLArmRx = -1.08;
        goalRArmRx = -1.08;
        goalLArmRz = 0.14;
        goalRArmRz = -0.14;
      } else {
        goalLArmRx = -0.95;
        goalRArmRx = -0.95;
        goalLArmRz = 0.22;
        goalRArmRz = -0.22;
      }
    } else if (moveFactor > 0.04) {
      const strideAmp = (isSprinting ? 0.86 : 0.64) * Math.min(1.15, moveFactor);
      const sWave = Math.sin(gaitPhase);
      goalLLegRx = sWave * strideAmp;
      goalRLegRx = -sWave * strideAmp;

      const armSwing = -sWave * strideAmp * (isSprinting ? 0.96 : 0.82);
      const fpForwardBias = fpMode && isSprinting ? -0.44 : fpMode ? -0.14 : 0;
      goalLArmRx = armSwing + fpForwardBias;
      goalRArmRx = -armSwing + fpForwardBias;
      goalLArmRz = 0.06;
      goalRArmRz = -0.06;
      goalTorsoRx = isSprinting ? 0.09 : 0.03 * moveFactor;
      goalBodyLift = fpMode ? 0 : Math.abs(Math.cos(gaitPhase)) * 0.055 * Math.min(1, moveFactor);
    } else {
      const breathe = Math.sin(t * 2.1);
      goalBodyLift = fpMode ? 0 : breathe * 0.008;
      goalLArmRz = 0.05 + breathe * 0.02;
      goalRArmRz = -0.05 - breathe * 0.02;
      goalLArmRx = Math.sin(t * 1.4) * 0.025;
      goalRArmRx = -Math.sin(t * 1.4) * 0.025;
    }

    if (isWaving) {
      const waveOsc = Math.sin(t * 11.5);
      if (fpMode) {
        const pitchFollow = Math.max(-0.45, Math.min(0.45, Number(pitch) || 0)) * 0.65;
        goalRArmRx = -1.92 - pitchFollow + Math.cos(t * 11.5) * 0.06;
        goalRArmRy = 0.28 + waveOsc * 0.22;
        goalRArmRz = -0.08 + waveOsc * 0.22;
      } else {
        goalRArmRx = -2.55;
        goalRArmRz = -0.3 + waveOsc * 0.32;
      }
    }

    const blend = 1 - Math.exp(-safeDt * 17);
    smoothBodyLift += (goalBodyLift - smoothBodyLift) * blend;
    smoothTorsoRx += (goalTorsoRx - smoothTorsoRx) * blend;
    smoothLeftLegRx += (goalLLegRx - smoothLeftLegRx) * blend;
    smoothRightLegRx += (goalRLegRx - smoothRightLegRx) * blend;
    smoothLeftArmRx += (goalLArmRx - smoothLeftArmRx) * blend;
    smoothLeftArmRz += (goalLArmRz - smoothLeftArmRz) * blend;
    smoothRightArmRx += (goalRArmRx - smoothRightArmRx) * blend;
    smoothRightArmRy += (goalRArmRy - smoothRightArmRy) * blend;
    smoothRightArmRz += (goalRArmRz - smoothRightArmRz) * blend;

    torsoPivot.rotation.x = smoothTorsoRx;
    leftLeg.rotation.x = smoothLeftLegRx;
    rightLeg.rotation.x = smoothRightLegRx;
    leftArm.rotation.set(smoothLeftArmRx, 0, smoothLeftArmRz);
    rightArm.rotation.set(smoothRightArmRx, smoothRightArmRy, smoothRightArmRz);

    const legZ = fpMode ? 0.05 * (s / 0.145) : 0;
    leftLeg.position.z = legZ;
    rightLeg.position.z = legZ;
    if (fpMode) {
      bodyPivot.position.set(0, -0.05 + smoothBodyLift, -0.22);
    } else {
      bodyPivot.position.set(0, smoothBodyLift, 0);
    }
  }

  function dispose() {
    disposeObjectGeometries(torsoPivot);
    disposeObjectGeometries(headPivot);
    disposeObjectGeometries(leftArm);
    disposeObjectGeometries(rightArm);
    disposeObjectGeometries(leftLeg);
    disposeObjectGeometries(rightLeg);
  }

  setAppearance(currentAppearance);
  root.userData.dispose = dispose;

  return {
    root,
    bodyPivot,
    torsoPivot,
    headPivot,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    getAppearance: () => ({ ...currentAppearance }),
    setAppearance,
    setFirstPersonMode,
    applyPose,
    dispose,
  };
}

// ---------------- Multiplayer Remote Avatar Manager ----------------

function wrapPi(angle) {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function lerpAngle(from, to, alpha) {
  return from + wrapPi(to - from) * alpha;
}

function drawRoundedPill(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function createNameplateSprite(rawName) {
  if (typeof document === "undefined") {
    return null;
  }
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 56;
  const ctx = canvas.getContext("2d");
  const labelFont = "600 28px -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Inter', sans-serif";

  let tex = null;
  const mat = new THREE.SpriteMaterial({
    transparent: true,
    depthTest: true,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.center.set(0.5, 0.0);
  sprite.raycast = () => {};

  function renderLabel(nameStr) {
    const clean = sanitizeName(nameStr);
    const label = clean || "Musafir";
    const isCustom = Boolean(clean);

    ctx.font = labelFont;
    const textWidth = Math.ceil(ctx.measureText(label).width);
    const dotSpace = 22;
    const padX = 22;
    const pillW = Math.min(340, Math.max(92, textWidth + dotSpace + padX * 2));
    const pillH = 50;
    const nextW = Math.ceil(pillW + 6);
    const nextH = pillH + 6;
    const dimsChanged = canvas.width !== nextW || canvas.height !== nextH || !tex;

    if (canvas.width !== nextW) canvas.width = nextW;
    if (canvas.height !== nextH) canvas.height = nextH;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const pillX = 3;
    const pillY = 3;

    drawRoundedPill(ctx, pillX, pillY, pillW, pillH, pillH * 0.5);
    ctx.fillStyle = isCustom ? "rgba(18, 24, 20, 0.82)" : "rgba(18, 24, 20, 0.68)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.24)";
    ctx.stroke();

    const dotX = pillX + padX + 5;
    const dotY = pillY + pillH * 0.5;
    ctx.beginPath();
    ctx.arc(dotX, dotY, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = "#3fb963";
    ctx.fill();

    ctx.font = labelFont;
    ctx.fillStyle = isCustom ? "#ffffff" : "rgba(255, 255, 255, 0.88)";
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillText(label, dotX + 14, dotY + 1);

    if (dimsChanged) {
      if (tex) tex.dispose();
      tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      mat.map = tex;
      mat.needsUpdate = true;
    } else {
      tex.needsUpdate = true;
    }

    const worldH = 0.22;
    const worldW = worldH * (canvas.width / canvas.height);
    sprite.scale.set(worldW, worldH, 1);
  }

  let currentRendered = null;
  sprite.userData.setLabel = (nextName) => {
    const key = sanitizeName(nextName);
    if (key === currentRendered) return;
    currentRendered = key;
    renderLabel(key);
  };
  sprite.userData.dispose = () => {
    if (tex) {
      tex.dispose();
      tex = null;
    }
    mat.dispose();
  };

  sprite.userData.setLabel(rawName);
  return sprite;
}

function computeNameplateHeight(app, scale = 0.145) {
  const ratio = scale / 0.145;
  const hat = app?.hatStyle || "none";
  if (hat === "halo" || hat === "turban" || hat === "helmet") {
    return 2.74 * ratio;
  }
  if (hat === "crown" || hat === "shepherd_wrap" || hat === "veil" || hat === "olive_wreath") {
    return 2.58 * ratio;
  }
  return 2.44 * ratio;
}

export class RemotePlayerManager {
  constructor(options = {}) {
    this.options = options;
    this.group = new THREE.Group();
    this.group.name = "remote-player-group";
    this.peers = new Map();
  }

  upsertPeer(peerData) {
    if (!peerData || !peerData.id) return null;
    const id = String(peerData.id);
    let peer = this.peers.get(id);

    const cleanName = sanitizeName(peerData.name ?? peerData.appearance?.name ?? "");
    const cleanApp = sanitizeAppearance({
      ...(peerData.appearance || {}),
      name: cleanName,
    });

    const tx = Number.isFinite(peerData.x) ? Number(peerData.x) : 0;
    const ty = Number.isFinite(peerData.y) ? Number(peerData.y) : 0;
    const tz = Number.isFinite(peerData.z) ? Number(peerData.z) : 0;
    const tyaw = Number.isFinite(peerData.yaw) ? Number(peerData.yaw) : 0;
    const tpitch = Number.isFinite(peerData.pitch) ? Number(peerData.pitch) : 0;
    const vx = Number.isFinite(peerData.vx) ? Number(peerData.vx) : 0;
    const vz = Number.isFinite(peerData.vz) ? Number(peerData.vz) : 0;

    if (!peer) {
      const scale = this.options.scale ?? 0.145;
      const rig = buildCharacterAvatarRig(cleanApp, {
        isLocalPlayer: false,
        scale,
        castShadow: true,
      });

      const nameplate = createNameplateSprite(cleanName);
      if (nameplate) {
        nameplate.position.set(0, computeNameplateHeight(cleanApp, scale), 0);
        rig.root.add(nameplate);
      }

      peer = {
        id,
        scale,
        name: cleanName,
        appearance: cleanApp,
        rig,
        nameplate,
        mode: peerData.mode === "aerial" ? "aerial" : "walk",
        tx,
        ty,
        tz,
        tyaw,
        tpitch,
        vx,
        vz,
        anim: typeof peerData.anim === "string" ? peerData.anim : "idle",
        ride: peerData.ride || null,
        seat: Number.isInteger(peerData.seat) ? peerData.seat : 0,
        room: peerData.room || null,
        curX: tx,
        curY: ty,
        curZ: tz,
        curYaw: tyaw,
        curPitch: tpitch,
        packetAge: 0,
        waveTimer: 0,
        emoteJumpY: 0,
        emoteJumpVy: 0,
        needsSnap: true,
        phaseOffset: (this.peers.size * 1.618) % (Math.PI * 2),
      };

      rig.root.position.set(tx, ty, tz);
      this.group.add(rig.root);
      this.peers.set(id, peer);
      return peer;
    }

    if (peerData.appearance || typeof peerData.name === "string") {
      this.updatePeerProfile(id, cleanName, cleanApp);
    }
    this.updatePeerPose(peerData);
    return peer;
  }

  updatePeerPose(poseMsg) {
    if (!poseMsg || !poseMsg.id) return;
    const id = String(poseMsg.id);
    let peer = this.peers.get(id);
    if (!peer) {
      this.upsertPeer(poseMsg);
      return;
    }

    const nextRoom = poseMsg.room || null;
    const nextRide = poseMsg.ride || null;
    const nextMode = poseMsg.mode === "aerial" ? "aerial" : "walk";
    const nx = Number.isFinite(poseMsg.x) ? Number(poseMsg.x) : peer.tx;
    const ny = Number.isFinite(poseMsg.y) ? Number(poseMsg.y) : peer.ty;
    const nz = Number.isFinite(poseMsg.z) ? Number(poseMsg.z) : peer.tz;

    const jumpedFar = Math.hypot(nx - peer.tx, nz - peer.tz) > 18;
    if (nextRoom !== peer.room || nextRide !== peer.ride || nextMode !== peer.mode || jumpedFar) {
      peer.needsSnap = true;
    }

    peer.mode = nextMode;
    peer.tx = nx;
    peer.ty = ny;
    peer.tz = nz;
    if (Number.isFinite(poseMsg.yaw)) peer.tyaw = Number(poseMsg.yaw);
    if (Number.isFinite(poseMsg.pitch)) peer.tpitch = Number(poseMsg.pitch);
    peer.vx = Number.isFinite(poseMsg.vx) ? Number(poseMsg.vx) : 0;
    peer.vz = Number.isFinite(poseMsg.vz) ? Number(poseMsg.vz) : 0;
    if (typeof poseMsg.anim === "string") peer.anim = poseMsg.anim;
    peer.ride = nextRide;
    peer.seat = Number.isInteger(poseMsg.seat) ? poseMsg.seat : 0;
    peer.room = nextRoom;
    peer.packetAge = 0;

    if (peer.anim === "wave" && peer.waveTimer <= 0.1) {
      peer.waveTimer = 0.35;
    }
  }

  updatePeerProfile(idOrObj, name, appearance) {
    const isObj = idOrObj && typeof idOrObj === "object";
    const id = String(isObj ? idOrObj.id : idOrObj || "");
    if (!id) return;
    const nextName = isObj ? idOrObj.name : name;
    const nextApp = isObj ? idOrObj.appearance : appearance;

    const peer = this.peers.get(id);
    if (!peer) {
      this.upsertPeer({ id, name: nextName, appearance: nextApp });
      return;
    }

    if (typeof nextName === "string") {
      peer.name = sanitizeName(nextName);
      peer.nameplate?.userData?.setLabel?.(peer.name);
    }
    if (nextApp && typeof nextApp === "object") {
      peer.appearance = peer.rig.setAppearance({
        ...peer.appearance,
        ...nextApp,
        name: peer.name,
      });
      if (peer.nameplate) {
        peer.nameplate.position.y = computeNameplateHeight(
          peer.appearance,
          peer.scale ?? this.options.scale ?? 0.145,
        );
      }
    }
  }

  triggerPeerEmote(idOrObj, kindArg) {
    const isObj = idOrObj && typeof idOrObj === "object";
    const id = String(isObj ? idOrObj.id : idOrObj || "");
    const kind = isObj ? idOrObj.kind : kindArg;
    const peer = this.peers.get(id);
    if (!peer) return;

    if (kind === "wave") {
      peer.waveTimer = 2.2;
    } else if (kind === "jump") {
      peer.emoteJumpVy = 5.4;
      peer.emoteJumpY = Math.max(peer.emoteJumpY, 0.02);
    } else if (kind === "cheer") {
      peer.waveTimer = 2.4;
      peer.emoteJumpVy = 5.0;
      peer.emoteJumpY = Math.max(peer.emoteJumpY, 0.02);
    }
  }

  removePeer(idOrObj) {
    const key = String(idOrObj && typeof idOrObj === "object" ? idOrObj.id : idOrObj || "");
    const peer = this.peers.get(key);
    if (!peer) return;
    if (peer.nameplate) {
      peer.rig.root.remove(peer.nameplate);
      peer.nameplate.userData?.dispose?.();
    }
    this.group.remove(peer.rig.root);
    peer.rig.dispose();
    this.peers.delete(key);
  }

  clear() {
    for (const id of Array.from(this.peers.keys())) {
      this.removePeer(id);
    }
  }

  getPeerCount() {
    return this.peers.size;
  }

  step(dt = 0.016, t = 0, ctx = {}) {
    const safeDt = Math.max(0.0005, Math.min(0.1, Number(dt) || 0.016));
    const localRoomId = ctx.localRoomId || null;
    const io = ctx.interiorOrigin || { x: 0, y: 520, z: 0 };
    const resolveRidePose = ctx.resolveRidePose || null;
    const getGroundHeight = ctx.getGroundHeight || null;

    for (const peer of this.peers.values()) {
      peer.packetAge = Math.min(2.0, peer.packetAge + safeDt);
      peer.waveTimer = Math.max(0, peer.waveTimer - safeDt);

      if (peer.emoteJumpY > 0 || peer.emoteJumpVy > 0) {
        peer.emoteJumpY += peer.emoteJumpVy * safeDt;
        peer.emoteJumpVy -= 15.5 * safeDt;
        if (peer.emoteJumpY <= 0) {
          peer.emoteJumpY = 0;
          peer.emoteJumpVy = 0;
        }
      }

      if (peer.room) {
        const vis = localRoomId === peer.room;
        peer.rig.root.visible = vis;
        if (!vis) continue;
      } else {
        const vis = localRoomId === null;
        peer.rig.root.visible = vis;
        if (!vis) continue;
      }

      if (!peer.room && peer.ride && typeof resolveRidePose === "function") {
        const rPose = resolveRidePose(peer.ride, peer.seat || 0);
        if (rPose && Number.isFinite(rPose.x) && Number.isFinite(rPose.z)) {
          const ry = Number.isFinite(rPose.y) ? rPose.y : 0.45;
          const rideBlend = peer.needsSnap ? 1 : 1 - Math.exp(-safeDt * 28);
          peer.curX += (rPose.x - peer.curX) * rideBlend;
          peer.curY += (ry - peer.curY) * rideBlend;
          peer.curZ += (rPose.z - peer.curZ) * rideBlend;
          const targetYaw = Number.isFinite(peer.tyaw) ? peer.tyaw : (rPose.yaw || 0);
          peer.curYaw = peer.needsSnap
            ? targetYaw
            : lerpAngle(peer.curYaw, targetYaw, 1 - Math.exp(-safeDt * 18));
          peer.curPitch += (peer.tpitch - peer.curPitch) * (1 - Math.exp(-safeDt * 16));
          peer.needsSnap = false;

          peer.rig.root.position.set(peer.curX, peer.curY, peer.curZ);
          peer.rig.applyPose({
            dt: safeDt,
            t: t + peer.phaseOffset,
            yaw: peer.curYaw,
            pitch: peer.curPitch,
            speed: 0,
            anim: "ride",
            jumpY: 0,
            waveTimer: peer.waveTimer,
            isFirstPerson: false,
          });
          continue;
        }
      }

      const projSec = Math.min(0.14, peer.packetAge) * Math.exp(-peer.packetAge * 2.4);
      let goalX = peer.tx + peer.vx * projSec;
      let goalY = peer.ty;
      let goalZ = peer.tz + peer.vz * projSec;

      if (peer.room) {
        if (Math.abs(goalY - io.y) > 40) {
          goalX += io.x;
          goalY += io.y;
          goalZ += io.z;
        }
      } else if (typeof getGroundHeight === "function") {
        const gy = getGroundHeight(goalX, goalZ);
        if (peer.mode === "aerial") {
          goalY = gy;
        } else if (peer.anim !== "sit" && peer.anim !== "ride") {
          goalY = Math.max(gy, goalY);
        }
      }

      const prevX = peer.curX;
      const prevZ = peer.curZ;

      if (peer.needsSnap) {
        peer.curX = goalX;
        peer.curY = goalY;
        peer.curZ = goalZ;
        peer.curYaw = peer.tyaw;
        peer.curPitch = peer.tpitch;
        peer.needsSnap = false;
      } else {
        const posAlpha = 1 - Math.exp(-safeDt * 15);
        const rotAlpha = 1 - Math.exp(-safeDt * 16);
        peer.curX += (goalX - peer.curX) * posAlpha;
        peer.curY += (goalY - peer.curY) * posAlpha;
        peer.curZ += (goalZ - peer.curZ) * posAlpha;
        peer.curYaw = lerpAngle(peer.curYaw, peer.tyaw, rotAlpha);
        peer.curPitch += (peer.tpitch - peer.curPitch) * rotAlpha;
      }

      const movedSpeed = Math.hypot(peer.curX - prevX, peer.curZ - prevZ) / safeDt;
      const netSpeed = Math.hypot(peer.vx, peer.vz);
      const effSpeed = peer.mode === "aerial" ? 0 : Math.max(movedSpeed * 0.7 + netSpeed * 0.3, 0);

      let effAnim = peer.mode === "aerial" ? "idle" : peer.anim;
      if (peer.emoteJumpY > 0.03 && effAnim !== "sit" && effAnim !== "ride") {
        effAnim = "jump";
      } else if (effAnim !== "sit" && effAnim !== "ride" && effAnim !== "jump") {
        if (effSpeed > 6.5) effAnim = "run";
        else if (effSpeed > 0.35) effAnim = "walk";
        else if (effAnim === "walk" || effAnim === "run") effAnim = "idle";
      }

      peer.rig.root.position.set(peer.curX, peer.curY + peer.emoteJumpY, peer.curZ);
      peer.rig.applyPose({
        dt: safeDt,
        t: t + peer.phaseOffset,
        yaw: peer.curYaw,
        pitch: peer.curPitch,
        speed: effSpeed,
        anim: effAnim,
        jumpY: Math.max(0, peer.emoteJumpY),
        waveTimer: peer.waveTimer,
        isFirstPerson: false,
      });
    }
  }

  dispose() {
    this.clear();
  }
}
