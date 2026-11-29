import {
  BIBLICAL_BUILDING_BY_ID,
  BIBLICAL_MARKER,
  buildBiblicalBlueprintFromSpec,
} from "./biblical_buildings";
import type {
  WorldCreation,
  WorldPath,
  WorldProp,
  WorldStateSnapshot,
  WorldTerrainZone,
  WorldVillager,
} from "./types";
import { OUTER_RING_ROAD_POINTS } from "./voxel_audit";

export function buildSeedWorld(): Omit<WorldStateSnapshot, "myCreationId"> {
  const now = Date.now();

  // 1. Rumah Roti Betlehem
  const bakerySpec = BIBLICAL_BUILDING_BY_ID["seed-windmill-bakery"];
  const bakeryBlueprint = buildBiblicalBlueprintFromSpec(bakerySpec, 22, 19, "large", "building");

  // 2. Gerbang Kota Daud
  const clocktowerSpec = BIBLICAL_BUILDING_BY_ID["seed-clocktower-station"];
  const clocktowerBlueprint = buildBiblicalBlueprintFromSpec(clocktowerSpec, 20, 17, "large", "building");

  // 3. Rumah Gulungan Kitab Nazaret
  const bookshopSpec = BIBLICAL_BUILDING_BY_ID["seed-matcha-bookshop"];
  const bookshopBlueprint = buildBiblicalBlueprintFromSpec(bookshopSpec, 18, 18, "medium", "building");

  const mainLoopPoints: [number, number][] = [
    [-18, -20],
    [0, -20],
    [18, -20],
    [24, -14],
    [24, 0],
    [24, 14],
    [18, 20],
    [0, 20],
    [-18, 20],
    [-24, 14],
    [-24, 0],
    [-24, -14],
  ];

  const creations: WorldCreation[] = [
    {
      id: "seed-windmill-bakery",
      name: bakeryBlueprint.name,
      description: bakeryBlueprint.description,
      creatorPrompt: BIBLICAL_MARKER,
      category: "building",
      scaleClass: "large",
      x: -38,
      z: -2,
      yaw: Math.PI / 2,
      blueprint: bakeryBlueprint,
      liveFeed: { kind: "wind", place: "Betlehem", lat: -33.87, lon: 151.21 },
      behavior: {
        type: "landmark",
        facingYaw: Math.PI / 2,
        activity: bakerySpec.activity,
        statusLine: bakerySpec.statusLine,
      },
      integratedLevel: 2,
      createdAt: now - 280_000,
      isSeed: true,
    },
    {
      id: "seed-clocktower-station",
      name: clocktowerBlueprint.name,
      description: clocktowerBlueprint.description,
      creatorPrompt: BIBLICAL_MARKER,
      category: "building",
      scaleClass: "large",
      x: 0,
      z: -33,
      yaw: 0,
      blueprint: clocktowerBlueprint,
      liveFeed: { kind: "time", place: "Yerusalem", timezone: "Asia/Jerusalem" },
      behavior: {
        type: "landmark",
        facingYaw: 0,
        activity: clocktowerSpec.activity,
        statusLine: clocktowerSpec.statusLine,
      },
      integratedLevel: 2,
      createdAt: now - 260_000,
      isSeed: true,
    },
    {
      id: "seed-matcha-bookshop",
      name: bookshopBlueprint.name,
      description: bookshopBlueprint.description,
      creatorPrompt: BIBLICAL_MARKER,
      category: "building",
      scaleClass: "medium",
      x: 34.5,
      z: 8,
      yaw: -Math.PI / 2,
      blueprint: bookshopBlueprint,
      behavior: {
        type: "landmark",
        facingYaw: -Math.PI / 2,
        activity: bookshopSpec.activity,
        statusLine: bookshopSpec.statusLine,
      },
      integratedLevel: 2,
      createdAt: now - 240_000,
      isSeed: true,
    },
  ];

  const paths: WorldPath[] = [
    {
      id: "path-main-loop",
      kind: "road",
      points: mainLoopPoints,
      closed: true,
    },
    {
      id: "path-outer-ring",
      kind: "road",
      points: OUTER_RING_ROAD_POINTS.map(([x, z]) => [x, z] as [number, number]),
      closed: true,
    },
    {
      id: "path-clocktower-spur",
      kind: "cobblestone",
      points: [
        [0, -27.5],
        [0, -22.55],
      ],
    },
    {
      id: "path-bakery-spur",
      kind: "cottage_road",
      points: [
        [-31.6, -2],
        [-26.55, -2],
      ],
    },
    {
      id: "path-bookshop-spur",
      kind: "cottage_road",
      points: [
        [30.6, 8],
        [26.55, 8],
      ],
    },
    {
      id: "path-green-walk",
      kind: "footpath",
      points: [
        [0, -16.8],
        [0, 0],
        [0, 16.8],
      ],
    },
  ];

  const props: WorldProp[] = [
    {
      id: "prop-central-pond",
      kind: "pond",
      x: -7,
      z: 3,
      yaw: 0,
      radius: 6.6,
      label: "Kolam Air Hidup",
    },
    {
      id: "prop-stop-clocktower",
      kind: "signpost",
      x: 3.5,
      z: -22.8,
      yaw: 0,
      label: "Perhentian Gerbang Daud",
    },
    {
      id: "prop-stop-bookshop",
      kind: "signpost",
      x: 26.8,
      z: 4.2,
      yaw: -Math.PI / 2,
      label: "Perhentian Gulungan Nazaret",
    },
    {
      id: "prop-stop-bakery",
      kind: "signpost",
      x: -26.8,
      z: 2.0,
      yaw: Math.PI / 2,
      label: "Perhentian Rumah Roti Betlehem",
    },
    {
      id: "prop-lamp-1",
      kind: "lamp_post",
      x: -3.2,
      z: -22.8,
      yaw: 0,
    },
    {
      id: "prop-lamp-2",
      kind: "lamp_post",
      x: -26.8,
      z: -5.4,
      yaw: Math.PI / 2,
    },
    {
      id: "prop-lamp-3",
      kind: "lamp_post",
      x: 26.8,
      z: 11.4,
      yaw: -Math.PI / 2,
    },
    {
      id: "prop-bench-pond",
      kind: "bench",
      x: -1,
      z: 4,
      yaw: -1.57,
    },
    {
      id: "prop-flowers-1",
      kind: "flower_patch",
      x: 8.5,
      z: -7,
      yaw: 0,
    },
    {
      id: "prop-flowers-2",
      kind: "flower_patch",
      x: -13,
      z: -8,
      yaw: 0,
    },
  ];

  const villagers: WorldVillager[] = [
    {
      id: "villager-milo",
      name: "Musa",
      biblicalKey: "musa",
      role: "prophet",
      title: "Nabi Keluaran",
      story: "Pembelah Laut Merah dan pembawa Dua Loh Batu Sepuluh Perintah Allah.",
      hatColor: "#f2eadb",
      shirtColor: "#c86d49",
      homeX: 3.5,
      homeZ: -23.2,
      stops: [
        [3.5, -22.8],
        [26.8, 4.2],
        [30.5, 8],
      ],
      usesTransit: true,
    },
    {
      id: "villager-clara",
      name: "Maria",
      biblicalKey: "maria",
      role: "matriarch",
      title: "Ibu Yesus",
      story: "Perempuan Nazaret yang taat dan penuh kasih menerima kabar sukacita dari surga.",
      hatColor: "#4c82d4",
      shirtColor: "#fcfaf5",
      homeX: -32,
      homeZ: -2,
      stops: [
        [-26.8, 2.0],
        [3.5, -22.8],
        [-31.6, -2],
      ],
      usesTransit: true,
    },
    {
      id: "villager-theo",
      name: "Daud",
      biblicalKey: "daud",
      role: "king",
      title: "Gembala & Raja Pemazmur",
      story: "Gembala muda penakluk Goliat yang memuji Tuhan dengan harpa emas.",
      hatColor: "#be3438",
      shirtColor: "#4c82d4",
      homeX: 27.0,
      homeZ: 4.5,
      stops: [
        [26.8, 4.2],
        [-26.8, 2.0],
        [30.6, 8],
      ],
      usesTransit: true,
    },
    {
      id: "villager-hana",
      name: "Ester",
      biblicalKey: "ester",
      role: "queen",
      title: "Ratu Pemberani",
      story: "Ratu Israel di Persia yang dengan berani memohon keselamatan bagi bangsanya.",
      hatColor: "#7a56b8",
      shirtColor: "#7a56b8",
      homeX: -26.8,
      homeZ: 2.4,
      stops: [
        [-26.8, 2.0],
        [26.8, 4.2],
        [-1.5, 4.2],
      ],
      usesTransit: true,
    },
    {
      id: "villager-pip",
      name: "Yusuf",
      biblicalKey: "yusuf",
      role: "prophet",
      title: "Pemimpi Berjubah Indah",
      story: "Anak Yakub berjubah warna-warni yang setia hingga menjadi penguasa Mesir.",
      hatColor: "#f4c44e",
      shirtColor: "#be3438",
      homeX: 2.8,
      homeZ: -23.0,
      stops: [
        [3.5, -22.8],
        [-26.8, 2.0],
        [0, -27.5],
      ],
      usesTransit: true,
    },
    {
      id: "villager-iris",
      name: "Rut",
      biblicalKey: "rut",
      role: "matriarch",
      title: "Pemungut Gandum Setia",
      story: "Perempuan Moab yang setia mendampingi Naomi dan memungut gandum di Betlehem.",
      hatColor: "#d9a74a",
      shirtColor: "#c86d49",
      homeX: -1,
      homeZ: 5,
      stops: [
        [-1, 4.5],
        [8.5, -6],
        [0, -14],
        [-12, -7],
      ],
      usesTransit: false,
    },
  ];

  const terrainZones: WorldTerrainZone[] = [
    {
      id: "zone-clover-pond-moss",
      biome: "misty_moss",
      x: -7,
      z: 3,
      radius: 12.5,
      intensity: 0.9,
    },
    {
      id: "zone-clocktower-plaza",
      biome: "stone_plaza",
      x: 0,
      z: -33,
      radius: 9.2,
      intensity: 0.85,
    },
    {
      id: "zone-bakery-autumn",
      biome: "autumn_grove",
      x: -38,
      z: -2,
      radius: 10.5,
      intensity: 0.8,
    },
  ];

  return {
    version: 1,
    creations,
    paths,
    props,
    terrainZones,
    villagers,
    contributorCount: 0,
    contributionCount: 0,
    lastWeaveNote: "Pulau Kisah Alkitab — seluruh bangunan siap dimasuki dan dijelajahi.",
  };
}
