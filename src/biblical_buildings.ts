import type {
  CreationCategory,
  ScaleClass,
  VoxelBlueprint,
  VoxelOp,
  VoxelPart,
  WorldCreation,
  WorldProp,
} from "./types";
import { normalizeAndGroundBlueprint } from "./voxel_dsl";

export type BiblicalArchKind =
  | "solomon_temple"
  | "tabernacle_tent"
  | "noah_ark"
  | "babel_ziggurat"
  | "jerusalem_gate"
  | "david_palace"
  | "bethlehem_stable"
  | "synagogue_capernaum"
  | "daniel_chamber"
  | "upper_room"
  | "joseph_granary"
  | "siloam_pool"
  | "jacob_well"
  | "galilee_house"
  | "potter_workshop"
  | "olive_press"
  | "vineyard_watchtower"
  | "jericho_citadel"
  | "house_on_rock"
  | "eden_garden"
  | "carmel_altar"
  | "magi_observatory"
  | "fiery_furnace"
  | "new_jerusalem_sky"
  | "timna_mine";

export interface BiblicalBuildingEntry {
  name: string;
  description: string;
  activity: string;
  statusLine: string;
  arch: BiblicalArchKind;
  accentHex?: string;
}

function buildArchOpsAndParts(
  arch: BiblicalArchKind,
  hx: number,
  hz: number,
  accentHex?: string,
): {
  palette: Record<string, string>;
  ops: VoxelOp[];
  parts: VoxelPart[];
} {
  // Clamp half-spans so every building stays sleek, detailed, and comfortably within its existing plot
  const rx = Math.max(6, Math.min(18, hx));
  const rz = Math.max(6, Math.min(18, hz));
  const accent = accentHex || "#c86d49";

  switch (arch) {
    case "solomon_temple": {
      const h = Math.max(13, Math.min(20, Math.round(rx * 1.15)));
      return {
        palette: {
          marble: "#f4efe2",
          limestone: "#e5dac1",
          limestoneDark: "#c7b899",
          cedar: "#8c5630",
          gold: "#f4c44e",
          bronze: "#c9853b",
          crimson: accent,
          glow: "#ffe18c",
        },
        ops: [
          { op: "box", x0: -rx, y0: 0, z0: -rz, x1: rx, y1: 2, z1: rz, color: "limestoneDark" },
          { op: "roundedBox", x0: -(rx - 1), y0: 2, z0: -(rz - 2), x1: rx - 1, y1: h, z1: rz - 3, radius: 1.0, color: "marble" },
          { op: "box", x0: -rx, y0: h, z0: -(rz - 1), x1: rx, y1: h + 2, z1: rz - 2, color: "gold" },
          { op: "roofGable", x0: -(rx - 1), yBase: h + 2, z0: -(rz - 2), x1: rx - 1, z1: rz - 3, rise: 4, axis: "x", color: "cedar", trim: "gold" },
          // Twin pillars Yakhin & Boaz on +Z portico
          { op: "cylinder", axis: "y", cx: -Math.max(3, Math.round(rx * 0.45)), y0: 2, y1: h, cz: rz - 1, radius: 1.3, color: "bronze" },
          { op: "cylinder", axis: "y", cx: Math.max(3, Math.round(rx * 0.45)), y0: 2, y1: h, cz: rz - 1, radius: 1.3, color: "bronze" },
          { op: "sphere", cx: -Math.max(3, Math.round(rx * 0.45)), cy: h + 1, cz: rz - 1, rx: 1.6, ry: 1.2, rz: 1.6, color: "gold" },
          { op: "sphere", cx: Math.max(3, Math.round(rx * 0.45)), cy: h + 1, cz: rz - 1, rx: 1.6, ry: 1.2, rz: 1.6, color: "gold" },
          { op: "arch", cx: 0, y0: 2, cz: rz - 3, halfSpan: Math.min(3, rx - 3), height: Math.min(8, h - 4), depth: 2, axis: "z", color: "glow" },
          { op: "box", x0: -2, y0: 2, z0: rz - 4, x1: 2, y1: 7, z1: rz - 3, color: "glow", emit: 0.9 },
          // Menorah side window slits
          { op: "box", x0: -(rx - 1), y0: 5, z0: -2, x1: -(rx - 2), y1: 10, z1: 0, color: "glow", emit: 0.75, mirrorX: true },
          { op: "box", x0: -3, y0: 5, z0: -(rz - 2), x1: 3, y1: 9, z1: -(rz - 3), color: "crimson" },
        ],
        parts: [
          {
            name: "sacred-menorah-flame",
            kind: "bob",
            speed: 3.2,
            amp: 0.25,
            phase: 0,
            pivot: [0, h + 7, 0],
            ops: [{ op: "sphere", cx: 0, cy: 0, cz: 0, rx: 1.1, ry: 1.4, rz: 1.1, color: "glow", emit: 1.25 }],
          },
        ],
      };
    }

    case "tabernacle_tent": {
      const h = 11;
      return {
        palette: {
          linen: "#f7f2e4",
          sand: "#e6d2a4",
          cedar: "#7d4f2b",
          scarlet: "#be3438",
          royalBlue: "#2f5696",
          purple: "#7a56b8",
          gold: "#f4c44e",
          bronze: "#c9853b",
          flame: "#ff7d29",
        },
        ops: [
          // Courtyard linen curtains
          { op: "hollowBox", x0: -rx, y0: 0, z0: -rz, x1: rx, y1: 5, z1: rz, wall: 1, color: "linen", trim: "cedar" },
          { op: "clear", x0: -3, y0: 0, z0: rz - 2, x1: 3, y1: 5, z1: rz + 1 },
          // Sacred Tent of Meeting in the rear half
          { op: "box", x0: -(rx - 3), y0: 0, z0: -(rz - 2), x1: rx - 3, y1: h - 3, z1: 2, color: "royalBlue" },
          { op: "box", x0: -(rx - 3), y0: 3, z0: -(rz - 2), x1: rx - 3, y1: 5, z1: 2, color: "purple" },
          { op: "roofGable", x0: -(rx - 2), yBase: h - 3, z0: -(rz - 2), x1: rx - 2, z1: 3, rise: 4, axis: "z", color: "scarlet", trim: "gold" },
          { op: "arch", cx: 0, y0: 0, cz: 2, halfSpan: 2, height: 6, depth: 2, axis: "z", color: "gold" },
          { op: "box", x0: -2, y0: 1, z0: -3, x1: 2, y1: 3, z1: -1, color: "gold", emit: 0.9 },
          // Bronze altar in courtyard
          { op: "box", x0: -2, y0: 0, z0: Math.max(4, rz - 5), x1: 2, y1: 3, z1: Math.max(7, rz - 2), color: "bronze" },
        ],
        parts: [
          {
            name: "altar-fire",
            kind: "bob",
            speed: 4.5,
            amp: 0.35,
            phase: 0,
            pivot: [0, 3.8, Math.max(5.5, rz - 3.5)],
            ops: [{ op: "cone", cx: 0, y0: 0, y1: 2.8, cz: 0, rBottom: 1.4, rTop: 0.3, color: "flame", emit: 1.4 }],
          },
        ],
      };
    }

    case "noah_ark": {
      const lenZ = Math.max(10, rz);
      const halfW = Math.max(6, Math.min(11, rx - 1));
      return {
        palette: {
          gopherWood: "#9c6234",
          timberLight: "#c9935b",
          pitchDark: "#4a301d",
          plaster: "#f3ead6",
          rainbow1: "#e85346",
          rainbow2: "#f5b82e",
          rainbow3: "#58ad52",
          rainbow4: "#4c82d4",
          olive: "#58ad52",
          white: "#fcfaf5",
        },
        ops: [
          // Hull grounded on Ararat stone bed
          { op: "roundedBox", x0: -halfW, y0: 0, z0: -lenZ, x1: halfW, y1: 4, z1: lenZ, radius: 2.5, color: "pitchDark" },
          { op: "roundedBox", x0: -(halfW + 1), y0: 4, z0: -(lenZ + 1), x1: halfW + 1, y1: 9, z1: lenZ + 1, radius: 2.5, color: "gopherWood" },
          { op: "box", x0: -(halfW - 1), y0: 9, z0: -(lenZ - 2), x1: halfW - 1, y1: 13, z1: lenZ - 2, color: "timberLight" },
          { op: "roofGable", x0: -(halfW - 1), yBase: 13, z0: -(lenZ - 2), x1: halfW - 1, z1: lenZ - 2, rise: 4, axis: "z", color: "gopherWood", trim: "plaster" },
          // Boarding door ramp on +X/+Z side
          { op: "box", x0: -2, y0: 2, z0: lenZ - 2, x1: 2, y1: 7, z1: lenZ + 1, color: "pitchDark" },
          { op: "stairs", x0: -2, y0: 0, z0: lenZ, steps: 3, width: 4, dir: "-z", color: "timberLight" },
          // Porthole window band
          { op: "box", x0: -halfW - 1, y0: 10, z0: -4, x1: halfW + 1, y1: 11, z1: 4, color: "plaster" },
          // Covenant rainbow arch spanning over the Ark
          { op: "ring", axis: "z", cx: 0, cy: 13, z0: -1, z1: 1, outerR: halfW + 3, innerR: halfW + 1.8, color: "rainbow1", emit: 0.6 },
          { op: "ring", axis: "z", cx: 0, cy: 13, z0: -1, z1: 1, outerR: halfW + 1.8, innerR: halfW + 0.8, color: "rainbow2", emit: 0.6 },
          { op: "ring", axis: "z", cx: 0, cy: 13, z0: -1, z1: 1, outerR: halfW + 0.8, innerR: halfW - 0.1, color: "rainbow4", emit: 0.6 },
          { op: "clear", x0: -(halfW + 4), y0: 0, z0: -2, x1: halfW + 4, y1: 12, z1: 2 },
        ],
        parts: [
          {
            name: "noah-dove",
            kind: "bob",
            speed: 2.4,
            amp: 0.5,
            phase: 0,
            pivot: [0, 19, 4],
            ops: [
              { op: "sphere", cx: 0, cy: 0, cz: 0, rx: 1.1, ry: 0.9, rz: 1.4, color: "white", emit: 0.5 },
              { op: "box", x0: -2, y0: 0, z0: -1, x1: 2, y1: 1, z1: 0, color: "white" },
              { op: "box", x0: 0, y0: 0, z0: 2, x1: 0, y1: 0, z1: 2, color: "olive" },
            ],
          },
        ],
      };
    }

    case "babel_ziggurat": {
      const tiers = 5;
      const ops: VoxelOp[] = [];
      let curR = Math.min(rx, rz);
      let y = 0;
      for (let t = 0; t < tiers; t++) {
        const h = t === tiers - 1 ? 5 : 4;
        const col = t % 2 === 0 ? "mudbrick" : "terracotta";
        ops.push({ op: "box", x0: -curR, y0: y, z0: -curR, x1: curR, y1: y + h, z1: curR, color: col });
        if (t < tiers - 1) {
          ops.push({ op: "box", x0: -2, y0: y, z0: curR - 2, x1: 2, y1: y + h, z1: curR + 1, color: "sandstone" });
        }
        y += h;
        curR = Math.max(3, curR - 2);
      }
      ops.push({ op: "cylinder", axis: "y", cx: 0, y0: y, y1: y + 4, cz: 0, radius: Math.max(2.5, curR), color: "sandstone" });
      ops.push({ op: "arch", cx: 0, y0: 0, cz: Math.min(rx, rz) - 1, halfSpan: 2, height: 5, depth: 2, axis: "z", color: "glow" });
      return {
        palette: {
          mudbrick: "#c79463",
          terracotta: accent,
          sandstone: "#e8d5b0",
          glow: "#ffd573",
        },
        ops,
        parts: [],
      };
    }

    case "jerusalem_gate": {
      const h = 15;
      const tw = Math.max(3, Math.round(rx * 0.34));
      return {
        palette: {
          limestone: "#e8dcc4",
          stoneDark: "#bfa985",
          cedar: "#7d4f2b",
          gold: "#f4c44e",
          torch: "#ff9b3d",
        },
        ops: [
          // Left & right bastion towers
          { op: "box", x0: -rx, y0: 0, z0: -(rz - 2), x1: -(rx - tw * 2), y1: h + 3, z1: rz - 2, color: "limestone", mirrorX: true },
          { op: "box", x0: -rx, y0: 0, z0: -(rz - 2), x1: -(rx - tw * 2), y1: 3, z1: rz - 2, color: "stoneDark", mirrorX: true },
          // Battlement crenels
          { op: "box", x0: -rx, y0: h + 3, z0: rz - 3, x1: -(rx - 2), y1: h + 5, z1: rz - 2, color: "limestone", mirrorX: true },
          { op: "box", x0: -(rx - tw * 2 + 2), y0: h + 3, z0: rz - 3, x1: -(rx - tw * 2), y1: h + 5, z1: rz - 2, color: "limestone", mirrorX: true },
          // Central gatehouse bridge
          { op: "box", x0: -(rx - tw * 2), y0: 0, z0: -(rz - 3), x1: rx - tw * 2, y1: h, z1: rz - 3, color: "limestone" },
          { op: "arch", cx: 0, y0: 0, cz: rz - 3, halfSpan: Math.min(4, Math.max(2, rx - tw * 2 - 1)), height: 8, depth: 3, axis: "z", color: "cedar" },
          { op: "box", x0: -2, y0: 1, z0: rz - 4, x1: 2, y1: 7, z1: rz - 3, color: "cedar" },
          // Torches flanking the gate
          { op: "box", x0: -(rx - tw * 2 + 1), y0: 6, z0: rz - 2, x1: -(rx - tw * 2), y1: 8, z1: rz - 1, color: "torch", emit: 1.1, mirrorX: true },
          { op: "box", x0: -4, y0: 10, z0: rz - 3, x1: 4, y1: 12, z1: rz - 2, color: "gold" },
        ],
        parts: [],
      };
    }

    case "david_palace": {
      const h = 14;
      return {
        palette: {
          limestone: "#ece1ca",
          stoneDark: "#b8a688",
          cedar: "#875029",
          royalRed: accent,
          gold: "#f4c44e",
          glow: "#ffe49e",
        },
        ops: [
          { op: "box", x0: -rx, y0: 0, z0: -rz, x1: rx, y1: 3, z1: rz, color: "stoneDark" },
          { op: "roundedBox", x0: -(rx - 1), y0: 3, z0: -(rz - 2), x1: rx - 1, y1: h, z1: rz - 2, radius: 1.2, color: "limestone" },
          { op: "pillars", x0: -(rx - 1), y0: 3, z0: rz - 3, x1: rx - 1, y1: h, z1: rz, color: "cedar" },
          { op: "box", x0: -rx, y0: h, z0: -(rz - 1), x1: rx, y1: h + 2, z1: rz, color: "royalRed" },
          { op: "box", x0: -(rx - 3), y0: h + 2, z0: -(rz - 3), x1: rx - 3, y1: h + 7, z1: rz - 4, color: "limestone" },
          { op: "dome", cx: 0, yBase: h + 7, cz: -1, radius: Math.min(6, Math.round(rx * 0.45)), color: "gold" },
          { op: "arch", cx: 0, y0: 3, cz: rz - 2, halfSpan: 3, height: 7, depth: 2, axis: "z", color: "glow" },
          { op: "box", x0: -(rx - 3), y0: 6, z0: rz - 2, x1: -(rx - 5), y1: 10, z1: rz - 1, color: "glow", emit: 0.7, mirrorX: true },
        ],
        parts: [],
      };
    }

    case "bethlehem_stable": {
      const h = 9;
      return {
        palette: {
          stone: "#d7ccb6",
          stoneDark: "#9c8f79",
          cedar: "#7d4f2b",
          straw: "#f0c85a",
          mangerGlow: "#ffeaa3",
          starGold: "#ffe169",
        },
        ops: [
          { op: "roundedBox", x0: -rx, y0: 0, z0: -rz, x1: rx, y1: h, z1: rz - 2, radius: 1.6, color: "stone" },
          { op: "clear", x0: -(rx - 3), y0: 0, z0: 0, x1: rx - 3, y1: h - 2, z1: rz },
          { op: "pillars", x0: -(rx - 1), y0: 0, z0: rz - 3, x1: rx - 1, y1: h, z1: rz, color: "cedar" },
          { op: "roofGable", x0: -rx, yBase: h, z0: -rz, x1: rx, z1: rz, rise: 5, axis: "z", color: "cedar", trim: "straw" },
          // Glowing manger inside stable
          { op: "box", x0: -3, y0: 0, z0: -1, x1: 3, y1: 2, z1: 3, color: "cedar" },
          { op: "box", x0: -2, y0: 2, z0: 0, x1: 2, y1: 3, z1: 2, color: "straw" },
          { op: "sphere", cx: 0, cy: 3.5, cz: 1, rx: 1.2, ry: 0.9, rz: 1.2, color: "mangerGlow", emit: 1.25 },
        ],
        parts: [
          {
            name: "star-of-bethlehem",
            kind: "spinY",
            speed: 0.9,
            pivot: [0, h + 9, 0],
            ops: [
              { op: "box", x0: -1, y0: -3, z0: -1, x1: 1, y1: 3, z1: 1, color: "starGold", emit: 1.4 },
              { op: "box", x0: -3, y0: -1, z0: -1, x1: 3, y1: 1, z1: 1, color: "starGold", emit: 1.4 },
              { op: "box", x0: -1, y0: -1, z0: -3, x1: 1, y1: 1, z1: 3, color: "starGold", emit: 1.4 },
            ],
          },
        ],
      };
    }

    case "synagogue_capernaum": {
      const h = 13;
      return {
        palette: {
          whiteStone: "#f2ece0",
          sandstone: "#dfd0b4",
          cedar: "#875029",
          terracotta: accent,
          glow: "#ffe49e",
        },
        ops: [
          { op: "box", x0: -rx, y0: 0, z0: -rz, x1: rx, y1: 2, z1: rz, color: "sandstone" },
          { op: "box", x0: -(rx - 1), y0: 2, z0: -(rz - 2), x1: rx - 1, y1: h, z1: rz - 2, color: "whiteStone" },
          { op: "pillars", x0: -(rx - 1), y0: 2, z0: rz - 1, x1: rx - 1, y1: h, z1: rz, color: "whiteStone" },
          { op: "roofGable", x0: -rx, yBase: h, z0: -rz, x1: rx, z1: rz, rise: 5, axis: "z", color: "terracotta", trim: "whiteStone" },
          { op: "arch", cx: 0, y0: 2, cz: rz - 2, halfSpan: 3, height: 7, depth: 2, axis: "z", color: "cedar" },
          { op: "box", x0: -(rx - 3), y0: 5, z0: rz - 2, x1: -(rx - 5), y1: 9, z1: rz - 1, color: "glow", emit: 0.7, mirrorX: true },
        ],
        parts: [],
      };
    }

    case "daniel_chamber": {
      return {
        palette: {
          sandstone: "#e4d5b7",
          stoneDark: "#b59d78",
          royalBlue: "#2f5696",
          cedar: "#7d4f2b",
          gold: "#f4c44e",
          glow: "#ffe49e",
        },
        ops: [
          { op: "box", x0: -(rx - 2), y0: 0, z0: -(rz - 2), x1: rx - 2, y1: 15, z1: rz - 2, color: "sandstone" },
          { op: "box", x0: -(rx - 1), y0: 0, z0: -(rz - 1), x1: rx - 1, y1: 3, z1: rz - 1, color: "stoneDark" },
          { op: "box", x0: -(rx - 1), y0: 15, z0: -(rz - 1), x1: rx - 1, y1: 17, z1: rz - 1, color: "royalBlue" },
          { op: "dome", cx: 0, yBase: 17, cz: 0, radius: Math.max(4, Math.min(7, rx - 3)), color: "gold" },
          // Three prayer windows facing Jerusalem
          { op: "box", x0: -5, y0: 9, z0: rz - 2, x1: -3, y1: 13, z1: rz - 1, color: "glow", emit: 0.95 },
          { op: "box", x0: -1, y0: 9, z0: rz - 2, x1: 1, y1: 13, z1: rz - 1, color: "glow", emit: 0.95 },
          { op: "box", x0: 3, y0: 9, z0: rz - 2, x1: 5, y1: 13, z1: rz - 1, color: "glow", emit: 0.95 },
          { op: "arch", cx: 0, y0: 3, cz: rz - 2, halfSpan: 2, height: 5, depth: 2, axis: "z", color: "cedar" },
        ],
        parts: [],
      };
    }

    case "upper_room": {
      return {
        palette: {
          plaster: "#f5ecda",
          stone: "#d3c5aa",
          cedar: "#85522d",
          terracotta: accent,
          glow: "#ffdf8c",
        },
        ops: [
          { op: "box", x0: -(rx - 2), y0: 0, z0: -(rz - 1), x1: rx - 1, y1: 7, z1: rz - 1, color: "stone" },
          { op: "box", x0: -(rx - 2), y0: 7, z0: -(rz - 1), x1: rx - 1, y1: 14, z1: rz - 1, color: "plaster" },
          // Exterior side stone staircase leading to Upper Room
          { op: "stairs", x0: -rx, y0: 0, z0: 0, steps: 7, width: 3, dir: "-z", color: "stone" },
          { op: "box", x0: -(rx - 1), y0: 14, z0: -(rz - 1), x1: rx - 1, y1: 15, z1: rz - 1, color: "terracotta" },
          { op: "pillars", x0: -(rx - 2), y0: 15, z0: -(rz - 2), x1: rx - 2, y1: 18, z1: rz - 2, color: "cedar" },
          { op: "box", x0: -(rx - 2), y0: 18, z0: -(rz - 2), x1: rx - 2, y1: 19, z1: rz - 2, color: "cedar" },
          { op: "arch", cx: 0, y0: 0, cz: rz - 1, halfSpan: 2, height: 5, depth: 2, axis: "z", color: "cedar" },
          { op: "box", x0: -4, y0: 9, z0: rz - 1, x1: 4, y1: 12, z1: rz, color: "glow", emit: 0.85 },
        ],
        parts: [],
      };
    }

    case "joseph_granary": {
      const rSilo = Math.max(3.5, Math.min(6, Math.round(rx * 0.42)));
      const offX = Math.max(4, Math.round(rx * 0.48));
      return {
        palette: {
          sandstone: "#e4cfa4",
          mudbrick: "#c79b61",
          wheat: "#f4c44e",
          cedar: "#7d4f2b",
          glow: "#ffe49e",
        },
        ops: [
          { op: "box", x0: -rx, y0: 0, z0: -rz, x1: rx, y1: 3, z1: rz, color: "mudbrick" },
          { op: "cylinder", axis: "y", cx: -offX, y0: 3, y1: 13, cz: -1, radius: rSilo, color: "sandstone", mirrorX: true },
          { op: "dome", cx: -offX, yBase: 13, cz: -1, radius: rSilo, color: "mudbrick", mirrorX: true },
          { op: "cylinder", axis: "y", cx: 0, y0: 3, y1: 15, cz: 2, radius: rSilo, color: "sandstone" },
          { op: "dome", cx: 0, yBase: 15, cz: 2, radius: rSilo, color: "wheat" },
          { op: "arch", cx: 0, y0: 3, cz: 2 + rSilo - 1, halfSpan: 2, height: 5, depth: 2, axis: "z", color: "cedar" },
          { op: "box", x0: -4, y0: 3, z0: rz - 2, x1: 4, y1: 5, z1: rz, color: "wheat" },
        ],
        parts: [],
      };
    }

    case "siloam_pool": {
      return {
        palette: {
          limestone: "#e8dfc8",
          stoneDark: "#bfb399",
          water: "#3bc4d6",
          waterBright: "#87f2f6",
          terracotta: accent,
          gold: "#f4c44e",
        },
        ops: [
          { op: "hollowBox", x0: -rx, y0: 0, z0: -rz, x1: rx, y1: 3, z1: rz, wall: 2, color: "stoneDark" },
          { op: "box", x0: -(rx - 2), y0: 0, z0: -(rz - 2), x1: rx - 2, y1: 2, z1: rz - 2, color: "water", emit: 0.48 },
          { op: "pillars", x0: -rx, y0: 3, z0: -rz, x1: rx, y1: 10, z1: rz, color: "limestone" },
          { op: "hollowBox", x0: -rx, y0: 10, z0: -rz, x1: rx, y1: 12, z1: rz, wall: 2, color: "terracotta", trim: "limestone" },
          { op: "clear", x0: -3, y0: 1, z0: rz - 2, x1: 3, y1: 10, z1: rz + 1 },
          { op: "arch", cx: 0, y0: 2, cz: rz - 1, halfSpan: 3, height: 7, depth: 2, axis: "z", color: "limestone" },
        ],
        parts: [
          {
            name: "siloam-ripple",
            kind: "bob",
            speed: 2.2,
            amp: 0.25,
            phase: 0,
            pivot: [0, 2.5, 0],
            ops: [{ op: "ring", axis: "y", cx: 0, y0: 0, y1: 1, cz: 0, outerR: 3.4, innerR: 2.0, color: "waterBright", emit: 0.85 }],
          },
        ],
      };
    }

    case "jacob_well": {
      const rWell = Math.max(3.5, Math.min(5.5, Math.round(rx * 0.45)));
      return {
        palette: {
          stone: "#d8ccb4",
          stoneDark: "#a89b82",
          cedar: "#7d4f2b",
          water: "#3ec1d3",
          terracotta: accent,
        },
        ops: [
          { op: "cylinder", axis: "y", cx: 0, y0: 0, y1: 4, cz: 0, radius: rWell, color: "stone" },
          { op: "cylinder", axis: "y", cx: 0, y0: 2, y1: 4, cz: 0, radius: rWell - 1.2, color: "water", emit: 0.45 },
          { op: "pillars", x0: -(rWell + 1), y0: 0, z0: -(rWell + 1), x1: rWell + 1, y1: 10, z1: rWell + 1, color: "cedar" },
          { op: "roofPyramid", x0: -(rWell + 2), yBase: 10, z0: -(rWell + 2), x1: rWell + 2, z1: rWell + 2, color: "terracotta", trim: "cedar" },
        ],
        parts: [],
      };
    }

    case "galilee_house": {
      return {
        palette: {
          basalt: "#52555e",
          whitewash: "#f4efe2",
          cedar: "#87542f",
          teal: "#47b0a3",
          glow: "#ffe49e",
        },
        ops: [
          { op: "box", x0: -(rx - 1), y0: 0, z0: -(rz - 1), x1: rx - 1, y1: 3, z1: rz - 1, color: "basalt" },
          { op: "roundedBox", x0: -(rx - 1), y0: 3, z0: -(rz - 1), x1: rx - 1, y1: 10, z1: rz - 1, radius: 1.0, color: "whitewash" },
          { op: "box", x0: -rx, y0: 10, z0: -rz, x1: rx, y1: 11, z1: rz, color: "cedar" },
          { op: "box", x0: -(rx - 3), y0: 11, z0: -(rz - 3), x1: rx - 3, y1: 13, z1: rz - 3, color: "teal" },
          { op: "arch", cx: 0, y0: 1, cz: rz - 1, halfSpan: 2, height: 6, depth: 2, axis: "z", color: "cedar" },
          { op: "box", x0: -(rx - 3), y0: 5, z0: rz - 1, x1: -(rx - 5), y1: 8, z1: rz, color: "glow", emit: 0.7, mirrorX: true },
        ],
        parts: [],
      };
    }

    case "potter_workshop": {
      return {
        palette: {
          mudbrick: "#cc7a57",
          clay: "#b55a3c",
          sandstone: "#e8d6b3",
          cedar: "#7d4f2b",
          kilnFire: "#ff7e29",
        },
        ops: [
          { op: "box", x0: -(rx - 1), y0: 0, z0: -(rz - 1), x1: 2, y1: 9, z1: rz - 1, color: "sandstone" },
          { op: "roofGable", x0: -rx, yBase: 9, z0: -rz, x1: 3, z1: rz, rise: 4, axis: "x", color: "clay", trim: "cedar" },
          // Beehive pottery kiln beside workshop
          { op: "cylinder", axis: "y", cx: Math.max(4, rx - 4), y0: 0, y1: 6, cz: 0, radius: 4, color: "mudbrick" },
          { op: "dome", cx: Math.max(4, rx - 4), yBase: 6, cz: 0, radius: 4, color: "clay" },
          { op: "box", x0: Math.max(3, rx - 5), y0: 1, z0: 3, x1: Math.max(5, rx - 3), y1: 4, z1: 5, color: "kilnFire", emit: 1.1 },
          { op: "arch", cx: -2, y0: 0, cz: rz - 1, halfSpan: 2, height: 6, depth: 2, axis: "z", color: "cedar" },
        ],
        parts: [],
      };
    }

    case "olive_press": {
      return {
        palette: {
          fieldstone: "#b8b09c",
          stoneLight: "#ded7c6",
          cedar: "#7d4f2b",
          oliveLeaf: "#5a8f49",
          oilGold: "#e5b842",
        },
        ops: [
          { op: "box", x0: -(rx - 1), y0: 0, z0: -(rz - 1), x1: rx - 1, y1: 8, z1: rz - 1, color: "fieldstone" },
          { op: "roofGable", x0: -rx, yBase: 8, z0: -rz, x1: rx, z1: rz, rise: 4, axis: "x", color: "cedar", trim: "stoneLight" },
          { op: "arch", cx: 0, y0: 0, cz: rz - 1, halfSpan: 2, height: 6, depth: 2, axis: "z", color: "cedar" },
          // Olive trees flanking the press
          { op: "cylinder", axis: "y", cx: -(rx - 1), y0: 0, y1: 7, cz: rz - 1, radius: 1.0, color: "cedar", mirrorX: true },
          { op: "sphere", cx: -(rx - 1), cy: 9, cz: rz - 1, rx: 3.0, ry: 2.5, rz: 3.0, color: "oliveLeaf", mirrorX: true },
        ],
        parts: [
          {
            name: "olive-press-mill",
            kind: "spinY",
            speed: 0.65,
            pivot: [0, 14, 0],
            ops: [
              { op: "cylinder", axis: "y", cx: 0, y0: 0, y1: 2, cz: 0, radius: 2.4, color: "stoneLight" },
              { op: "box", x0: -4, y0: 0, z0: -0.5, x1: 4, y1: 1, z1: 0.5, color: "oilGold" },
            ],
          },
        ],
      };
    }

    case "vineyard_watchtower": {
      const tw = Math.max(4, Math.round(Math.min(rx, rz) * 0.55));
      return {
        palette: {
          fieldstone: "#c7bca5",
          stoneDark: "#948973",
          cedar: "#7d4f2b",
          vine: "#4e9c46",
          grape: "#7a56b8",
          glow: "#ffe49e",
        },
        ops: [
          { op: "box", x0: -tw, y0: 0, z0: -tw, x1: tw, y1: 16, z1: tw, color: "fieldstone" },
          { op: "box", x0: -(tw + 1), y0: 15, z0: -(tw + 1), x1: tw + 1, y1: 17, z1: tw + 1, color: "cedar" },
          { op: "pillars", x0: -tw, y0: 17, z0: -tw, x1: tw, y1: 21, z1: tw, color: "cedar" },
          { op: "roofPyramid", x0: -(tw + 1), yBase: 21, z0: -(tw + 1), x1: tw + 1, z1: tw + 1, color: "cedar", trim: "stoneDark" },
          // Vineyard trellises flanking the watchtower
          { op: "box", x0: -(rx - 1), y0: 0, z0: -4, x1: -tw, y1: 3, z1: 4, color: "vine", mirrorX: true },
          { op: "arch", cx: 0, y0: 0, cz: tw, halfSpan: 2, height: 5, depth: 2, axis: "z", color: "cedar" },
          { op: "box", x0: -1, y0: 9, z0: tw, x1: 1, y1: 12, z1: tw + 1, color: "glow", emit: 0.85 },
        ],
        parts: [],
      };
    }

    case "jericho_citadel": {
      return {
        palette: {
          mudbrick: "#cfa070",
          mudDark: "#a6794d",
          scarletCord: "#df3f38",
          gold: "#f4c44e",
          cedar: "#6e4328",
        },
        ops: [
          { op: "hollowBox", x0: -rx, y0: 0, z0: -rz, x1: rx, y1: 12, z1: rz, wall: 3, color: "mudbrick", trim: "mudDark" },
          { op: "box", x0: -(rx - 3), y0: 0, z0: -(rz - 3), x1: rx - 3, y1: 9, z1: rz - 3, color: "mudDark" },
          // Corner bastions
          { op: "box", x0: -rx, y0: 12, z0: -rz, x1: -(rx - 3), y1: 15, z1: -(rz - 3), color: "mudbrick", mirrorX: true },
          { op: "box", x0: -rx, y0: 12, z0: rz - 3, x1: -(rx - 3), y1: 15, z1: rz, color: "mudbrick", mirrorX: true },
          // Rahab's scarlet cord on window
          { op: "box", x0: 3, y0: 2, z0: rz, x1: 4, y1: 9, z1: rz + 1, color: "scarletCord", emit: 0.5 },
          { op: "arch", cx: 0, y0: 0, cz: rz - 1, halfSpan: 2, height: 6, depth: 3, axis: "z", color: "cedar" },
          { op: "box", x0: -1, y0: 13, z0: rz - 2, x1: 1, y1: 15, z1: rz - 1, color: "gold" },
        ],
        parts: [],
      };
    }

    case "house_on_rock": {
      return {
        palette: {
          bedrock: "#7e858f",
          bedrockLight: "#9fa6b0",
          whitewash: "#f4efe2",
          cedar: "#7d4f2b",
          terracotta: accent,
          glow: "#ffe49e",
        },
        ops: [
          // Firm bedrock crag foundation
          { op: "roundedBox", x0: -rx, y0: 0, z0: -rz, x1: rx, y1: 5, z1: rz, radius: 2.0, color: "bedrock" },
          { op: "roundedBox", x0: -(rx - 2), y0: 4, z0: -(rz - 2), x1: rx - 2, y1: 6, z1: rz - 2, radius: 1.5, color: "bedrockLight" },
          // Sturdy Galilean house anchored on the rock
          { op: "box", x0: -(rx - 3), y0: 6, z0: -(rz - 3), x1: rx - 3, y1: 14, z1: rz - 3, color: "whitewash" },
          { op: "roofGable", x0: -(rx - 2), yBase: 14, z0: -(rz - 2), x1: rx - 2, z1: rz - 2, rise: 4, axis: "x", color: "terracotta", trim: "cedar" },
          { op: "arch", cx: 0, y0: 6, cz: rz - 3, halfSpan: 2, height: 6, depth: 2, axis: "z", color: "cedar" },
          { op: "stairs", x0: -2, y0: 0, z0: rz, steps: 6, width: 4, dir: "-z", color: "bedrockLight" },
          { op: "box", x0: -4, y0: 9, z0: rz - 3, x1: -2, y1: 12, z1: rz - 2, color: "glow", emit: 0.75, mirrorX: true },
        ],
        parts: [],
      };
    }

    case "eden_garden": {
      return {
        palette: {
          limestone: "#ebe2cf",
          grass: "#5eb352",
          leaf: "#4b9c48",
          goldFruit: "#ffd24c",
          water: "#43c6d9",
          foam: "#e8fbff",
          cedar: "#875029",
        },
        ops: [
          { op: "roundedBox", x0: -rx, y0: 0, z0: -rz, x1: rx, y1: 2, z1: rz, radius: 2.5, color: "grass" },
          // Four rivers of Eden cross channels
          { op: "box", x0: -2, y0: 1, z0: -rz, x1: 2, y1: 2, z1: rz, color: "water", emit: 0.45 },
          { op: "box", x0: -rx, y0: 1, z0: -2, x1: rx, y1: 2, z1: 2, color: "water", emit: 0.45 },
          // Stone pergola & Tree of Life centerpiece
          { op: "pillars", x0: -5, y0: 2, z0: -5, x1: 5, y1: 9, z1: 5, color: "limestone" },
          { op: "cylinder", axis: "y", cx: 0, y0: 2, y1: 11, cz: 0, radius: 1.5, color: "cedar" },
          { op: "sphere", cx: 0, cy: 13, cz: 0, rx: 5.5, ry: 4.0, rz: 5.5, color: "leaf" },
          { op: "sphere", cx: -2, cy: 13, cz: 3, rx: 1.1, ry: 1.1, rz: 1.1, color: "goldFruit", emit: 0.85, mirrorX: true },
        ],
        parts: [
          {
            name: "eden-fountain-spray",
            kind: "bob",
            speed: 2.3,
            amp: 0.35,
            phase: 0,
            pivot: [0, 3.5, 4.5],
            ops: [{ op: "sphere", cx: 0, cy: 0, cz: 0, rx: 1.0, ry: 1.2, rz: 1.0, color: "foam", emit: 0.9 }],
          },
        ],
      };
    }

    case "carmel_altar": {
      const rOuter = Math.max(6, Math.min(11, Math.min(rx, rz)));
      return {
        palette: {
          limestone: "#dcd3be",
          stoneDark: "#9c917c",
          water: "#3bc4d6",
          flame: "#ff7426",
          flameCore: "#ffe570",
        },
        ops: [
          { op: "cylinder", axis: "y", cx: 0, y0: 0, y1: 2, cz: 0, radius: rOuter, color: "stoneDark" },
          { op: "ring", axis: "y", cx: 0, y0: 1, y1: 2, cz: 0, outerR: rOuter - 1, innerR: rOuter - 3, color: "water", emit: 0.5 },
          { op: "box", x0: -4, y0: 2, z0: -4, x1: 4, y1: 7, z1: 4, color: "limestone" },
          { op: "box", x0: -3, y0: 7, z0: -3, x1: 3, y1: 9, z1: 3, color: "stoneDark" },
        ],
        parts: [
          {
            name: "carmel-sacred-fire",
            kind: "bob",
            speed: 4.0,
            amp: 0.6,
            phase: 0,
            pivot: [0, 10, 0],
            ops: [
              { op: "cone", cx: 0, y0: 0, y1: 9, cz: 0, rBottom: 2.6, rTop: 0.4, color: "flame", emit: 1.4 },
              { op: "cone", cx: 0, y0: 0, y1: 6, cz: 0, rBottom: 1.4, rTop: 0.2, color: "flameCore", emit: 1.6 },
            ],
          },
        ],
      };
    }

    case "magi_observatory": {
      const rRot = Math.max(6, Math.min(11, Math.min(rx, rz)));
      return {
        palette: {
          sandstone: "#e4d5b7",
          sandDark: "#bfa982",
          royalBlue: "#2f5696",
          gold: "#f4c44e",
          starGlow: "#ffe885",
        },
        ops: [
          { op: "cylinder", axis: "y", cx: 0, y0: 0, y1: 11, cz: 0, radius: rRot, color: "sandstone" },
          { op: "ring", axis: "y", cx: 0, y0: 10, y1: 12, cz: 0, outerR: rRot + 0.6, innerR: rRot - 0.8, color: "gold" },
          { op: "dome", cx: 0, yBase: 11, cz: 0, radius: rRot - 1, color: "royalBlue" },
          { op: "arch", cx: 0, y0: 0, cz: rRot - 1, halfSpan: 2, height: 6, depth: 2, axis: "z", color: "gold" },
        ],
        parts: [
          {
            name: "magi-celestial-star",
            kind: "spinY",
            speed: 0.8,
            pivot: [0, 12 + rRot + 2, 0],
            ops: [
              { op: "ring", axis: "x", x0: -0.5, x1: 0.5, cy: 0, cz: 0, outerR: 2.5, innerR: 1.8, color: "gold" },
              { op: "sphere", cx: 0, cy: 0, cz: 0, rx: 1.1, ry: 1.1, rz: 1.1, color: "starGlow", emit: 1.35 },
            ],
          },
        ],
      };
    }

    case "fiery_furnace": {
      return {
        palette: {
          mudbrick: "#b87449",
          brickDark: "#7a4427",
          gold: "#f4c44e",
          fire: "#ff661f",
          fireBright: "#ffe066",
        },
        ops: [
          { op: "box", x0: -(rx - 1), y0: 0, z0: -(rz - 1), x1: rx - 1, y1: 6, z1: rz - 1, color: "brickDark" },
          { op: "cylinder", axis: "y", cx: 0, y0: 6, y1: 18, cz: 0, radius: Math.max(4, Math.min(7, rx - 3)), color: "mudbrick" },
          { op: "arch", cx: 0, y0: 1, cz: rz - 1, halfSpan: 3, height: 7, depth: 3, axis: "z", color: "fire" },
          { op: "box", x0: -2, y0: 1, z0: rz - 3, x1: 2, y1: 6, z1: rz - 1, color: "fireBright", emit: 1.4 },
          { op: "ring", axis: "y", cx: 0, y0: 16, y1: 18, cz: 0, outerR: Math.max(4.5, Math.min(7.5, rx - 2.5)), innerR: 3.0, color: "gold" },
        ],
        parts: [
          {
            name: "furnace-ember-plume",
            kind: "bob",
            speed: 3.6,
            amp: 0.45,
            phase: 0,
            pivot: [0, 19, 0],
            ops: [{ op: "sphere", cx: 0, cy: 0, cz: 0, rx: 1.8, ry: 2.2, rz: 1.8, color: "fire", emit: 1.3 }],
          },
        ],
      };
    }

    case "new_jerusalem_sky": {
      return {
        palette: {
          pearl: "#fcfaf5",
          jasper: "#b8e6e0",
          gold: "#f4c44e",
          amethyst: "#8b63c7",
          sapphire: "#4c82d4",
          light: "#fff2b2",
        },
        ops: [
          { op: "roundedBox", x0: -rx, y0: 0, z0: -rz, x1: rx, y1: 3, z1: rz, radius: 2.0, color: "jasper" },
          { op: "hollowBox", x0: -(rx - 1), y0: 3, z0: -(rz - 1), x1: rx - 1, y1: 12, z1: rz - 1, wall: 2, color: "pearl", trim: "gold" },
          { op: "box", x0: -5, y0: 3, z0: -5, x1: 5, y1: 18, z1: 5, color: "gold", emit: 0.55 },
          { op: "dome", cx: 0, yBase: 18, cz: 0, radius: 5.5, color: "pearl", emit: 0.7 },
          // Pearl gates on cardinal sides
          { op: "arch", cx: 0, y0: 3, cz: rz - 1, halfSpan: 3, height: 7, depth: 2, axis: "z", color: "pearl" },
          { op: "arch", cx: 0, y0: 3, cz: -(rz - 1), halfSpan: 3, height: 7, depth: 2, axis: "z", color: "pearl" },
          { op: "box", x0: -(rx - 1), y0: 12, z0: -(rz - 1), x1: -(rx - 4), y1: 16, z1: -(rz - 4), color: "amethyst", mirrorX: true },
          { op: "box", x0: -(rx - 1), y0: 12, z0: rz - 4, x1: -(rx - 4), y1: 16, z1: rz - 1, color: "sapphire", mirrorX: true },
        ],
        parts: [],
      };
    }

    case "timna_mine": {
      return {
        palette: {
          redRock: "#a85239",
          sandstone: "#d4945e",
          copperOre: "#499e8d",
          cedar: "#7d4f2b",
          torch: "#ff9b3d",
        },
        ops: [
          { op: "cone", cx: -3, y0: 0, y1: 18, cz: -3, rBottom: rx - 1, rTop: 5, color: "redRock" },
          { op: "cone", cx: 5, y0: 0, y1: 15, cz: -1, rBottom: Math.max(6, rx - 4), rTop: 4, color: "sandstone" },
          { op: "box", x0: -6, y0: 0, z0: 0, x1: 6, y1: 8, z1: rz - 1, color: "redRock" },
          { op: "arch", cx: 0, y0: 0, cz: rz - 1, halfSpan: 3, height: 6, depth: 3, axis: "z", color: "cedar" },
          { op: "sphere", cx: -5, cy: 4, cz: rz - 2, rx: 1.8, ry: 1.5, rz: 1.8, color: "copperOre", mirrorX: true },
          { op: "box", x0: -4, y0: 4, z0: rz - 1, x1: -3, y1: 6, z1: rz, color: "torch", emit: 1.1, mirrorX: true },
        ],
        parts: [],
      };
    }
  }
}

export function buildBiblicalBlueprintFromSpec(
  entry: BiblicalBuildingEntry,
  targetFootprintX: number,
  targetFootprintZ: number,
  scaleClass: ScaleClass,
  category: CreationCategory = "building",
  liveFeed?: VoxelBlueprint["liveFeed"],
): VoxelBlueprint {
  const hx = Math.max(6, Math.min(18, Math.floor(Math.max(12, targetFootprintX) * 0.45)));
  const hz = Math.max(6, Math.min(18, Math.floor(Math.max(12, targetFootprintZ) * 0.45)));
  const built = buildArchOpsAndParts(entry.arch, hx, hz, entry.accentHex);

  return normalizeAndGroundBlueprint(
    {
      name: entry.name,
      description: entry.description,
      category,
      scaleClass,
      ...(liveFeed && liveFeed.kind !== "iss" ? { liveFeed } : {}),
      palette: built.palette,
      ops: built.ops,
      parts: built.parts,
    },
    entry.name,
  );
}

// Explicit curated Biblical stories mapped to key island creations
export const BIBLICAL_BUILDING_BY_ID: Record<string, BiblicalBuildingEntry> = {
  "seed-windmill-bakery": {
    name: "Rumah Roti Betlehem",
    description: "Penggilingan gandum dan rumah roti di Betlehem tempat Boas dan Rut menuai jelai.",
    activity: "menggiling gandum dan memanggang roti hangat bagi musafir",
    statusLine: "Rumah Roti Betlehem — kisah Rut dan Boas di ladang jelai",
    arch: "olive_press",
    accentHex: "#d9a74a",
  },
  "seed-clocktower-station": {
    name: "Gerbang Kota Daud",
    description: "Gerbang utama Yerusalem yang kokoh menjadi titik temu kafilah dan peziarah.",
    activity: "menyambut para peziarah yang memasuki kota Sion",
    statusLine: "Gerbang Kota Daud — pusat pertemuan peziarah di tengah pulau",
    arch: "jerusalem_gate",
    accentHex: "#c86d49",
  },
  "seed-matcha-bookshop": {
    name: "Rumah Gulungan Kitab Nazaret",
    description: "Sinagoga dan tempat pembacaan gulungan Taurat dan Kitab Nabi-Nabi di Nazaret.",
    activity: "membaca gulungan Kitab Suci dan mengajarkan firman dengan hikmat",
    statusLine: "Rumah Gulungan Kitab Nazaret — tempat belajar firman",
    arch: "synagogue_capernaum",
    accentHex: "#3d6b5e",
  },
  "c-quarry-botanical-garden": {
    name: "Taman Getsemani & Zaitun",
    description: "Taman pohon zaitun yang teduh di lereng bukit tempat berdoa dan merenung dengan damai.",
    activity: "menebarkan kesejukan di bawah pohon zaitun dan gemericik air jernih",
    statusLine: "Taman Getsemani — taman zaitun tempat doa yang tenang",
    arch: "eden_garden",
  },
  "c-mvph6w9f-72ba8d": {
    name: "Kota Kudus Yerusalem Baru",
    description: "Kota kudus berlapiskan permata dan dua belas pintu gerbang mutiara yang turun dari surga (Wahyu 21).",
    activity: "memancarkan kemuliaan terang surgawi di angkasa timur",
    statusLine: "Yerusalem Baru — kota kudus dengan gerbang mutiara di langit",
    arch: "new_jerusalem_sky",
  },
  "c-mvpybmri-bfab4d": {
    name: "Tiang Awan & Tiang Api Sinai",
    description: "Tanda penyertaan Tuhan yang menuntun bangsa Israel melintasi padang gurun siang dan malam (Keluaran 13).",
    activity: "melayang agung menuntun perjalanan di atas perbatasan barat laut",
    statusLine: "Tiang Awan & Tiang Api — penuntun perjalanan Keluaran",
    arch: "carmel_altar",
  },
  "c-mvsrthgc-5fc49b": {
    name: "Kereta Berapi Nabi Elia",
    description: "Kereta berapi dan kuda berapi yang menjemput Nabi Elia naik ke surga (2 Raja-raja 2).",
    activity: "melintas bercahaya di langit utara membawa pesan iman",
    statusLine: "Kereta Berapi Nabi Elia di langit utara",
    arch: "fiery_furnace",
  },
  "c-mvm7qli8-4h2k": {
    name: "Bait Suci Salomo",
    description: "Bait Allah megah dari batu putih, kayu aras Libanon, dan tiang tembaga Yakhin serta Boaz (1 Raja-raja 6).",
    activity: "menyala hangat dengan kaki dian emas dan mezbah ukupan",
    statusLine: "Bait Suci Salomo — rumah doa bagi segala bangsa",
    arch: "solomon_temple",
    accentHex: "#be3438",
  },
  "c-mvnepky4-e46ba2": {
    name: "Kemah Pertemuan Tabernakel",
    description: "Kemah suci di padang gurun lengkap dengan pelataran kain lenan, mezbah tembaga, dan Tabut Perjanjian (Keluaran 26).",
    activity: "menjaga api mezbah korban bakaran tetap menyala di pelataran",
    statusLine: "Kemah Pertemuan — Tabernakel penyertaan Allah di padang gurun",
    arch: "tabernacle_tent",
  },
  "c-mvsztlk1-1907d0": {
    name: "Bahtera Nuh di Gunung Ararat",
    description: "Bahtera kayu gofir raksasa bertingkat tiga di bawah pelangi perjanjian dengan merpati pembawa daun zaitun (Kejadian 8).",
    activity: "merpati putih mengepak di atas bahtera di bawah busur pelangi",
    statusLine: "Bahtera Nuh — lambang penyelamatan dan perjanjian pelangi",
    arch: "noah_ark",
  },
  "c-mvoehstp-db1cae": {
    name: "Menara Babel di Sinear",
    description: "Menara batu bata bertingkat tinggi di dataran Sinear dari kisah penceraiberaian bahasa manusia (Kejadian 11).",
    activity: "berdiri megah sebagai pengingat kerendahan hati di hadapan Tuhan",
    statusLine: "Menara Babel — menara batu bata bertingkat di timur kota",
    arch: "babel_ziggurat",
    accentHex: "#c86d49",
  },
  "c-mvqyc53g-60ace9": {
    name: "Perapian Menyala Babel",
    description: "Perapian api yang tujuh kali lebih panas tempat Sadrakh, Mesakh, dan Abednego dilindungi Tuhan (Daniel 3).",
    activity: "api perapian berkobar tanpa menghanguskan orang yang setia",
    statusLine: "Perapian Menyala Babel — kesetiaan Sadrakh, Mesakh, dan Abednego",
    arch: "fiery_furnace",
  },
  "c-mvnc7tlr-6784e6": {
    name: "Tambang Tembaga Timna Salomo",
    description: "Tambang batu dan tembaga di lembah Araba yang memasok perunggu bagi Bait Suci Raja Salomo.",
    activity: "menambang bijih tembaga dan batu pahatan untuk Bait Allah",
    statusLine: "Tambang Tembaga Timna — pemasok perunggu Bait Suci",
    arch: "timna_mine",
  },
  "c-mwaj8iu7-423091": {
    name: "Lumbung Gandum Yusuf di Mesir",
    description: "Lumbung-lumbung besar yang dibangun Yusuf selama tujuh tahun kelimpahan untuk menyelamatkan bangsa-bangsa dari kelaparan (Kejadian 41).",
    activity: "menyimpan gandum berlimpah untuk dibagikan kepada yang datang",
    statusLine: "Lumbung Gandum Yusuf — persediaan tujuh tahun kelimpahan",
    arch: "joseph_granary",
  },
  "c-mvoi4jxh-b16cfb": {
    name: "Tangga Yakub di Betel",
    description: "Tugu batu dan rumah Allah di Betel tempat Yakub bermimpi melihat tangga yang ujungnya sampai ke langit (Kejadian 28).",
    activity: "memancarkan terang langit di ujung utara pulau",
    statusLine: "Betel — tempat Yakub bermimpi melihat tangga ke surga",
    arch: "solomon_temple",
    accentHex: "#4c82d4",
  },
  "c-mwa46tik-ffc3ec": {
    name: "Mezbah Gunung Karmel Elia",
    description: "Mezbah dari dua belas batu yang disiram air dan disambar api dari langit pada zaman Nabi Elia (1 Raja-raja 18).",
    activity: "api kudus menyala di atas mezbah dua belas batu",
    statusLine: "Mezbah Gunung Karmel — mukjizat api turun dari langit",
    arch: "carmel_altar",
  },
  "c-mvoo26uh-4e0810": {
    name: "Kubah Bintang Orang Majus",
    description: "Kubah pengamatan langit dari Timur tempat orang Majus mengikuti Bintang Betlehem (Matius 2).",
    activity: "bintang emas berputar menuntun arah menuju Betlehem",
    statusLine: "Kubah Bintang Orang Majus — penunjuk jalan dari Timur",
    arch: "magi_observatory",
  },
  "c-mvp3gxps-14037c": {
    name: "Bukit Hermon & Tempat Tinggi",
    description: "Bukit batu berembun segar di utara Israel yang dilukiskan dalam Mazmur 133 tentang persaudaraan yang rukun.",
    activity: "memantulkan embun pagi yang menyegarkan lembah sekitar",
    statusLine: "Bukit Hermon — lambang berkat persaudaraan yang rukun",
    arch: "house_on_rock",
    accentHex: "#4c82d4",
  },
  "c-mvpy86fh-11d600": {
    name: "Menara Daud di Bukit Sion",
    description: "Menara benteng batu di Yerusalem tempat para pengawal berjaga memandang seluruh kota Daud.",
    activity: "penjaga menara mengawasi kedamaian di sekeliling Sion",
    statusLine: "Menara Daud — benteng penjaga kota Sion",
    arch: "vineyard_watchtower",
  },
  "c-mwcbn33j-344971": {
    name: "Pohon Ara & Rumah Zakeus",
    description: "Pohon ara rindang di Yerikho di sebelah rumah Zakeus yang menyambut Yesus dengan sukacita (Lukas 19).",
    activity: "memberi tempat teduh di tepi jalan Yerikho",
    statusLine: "Pohon Ara Zakeus — sukacita pertobatan di Yerikho",
    arch: "eden_garden",
  },
  "c-mwaeda45-2a64e1": {
    name: "Kolam Siloam Yerusalem",
    description: "Kolam air jernih berpelataran batu di Yerusalem tempat Yesus menyembuhkan orang yang buta sejak lahir (Yohanes 9).",
    activity: "air kolam beriak lembut memantulkan cahaya langit",
    statusLine: "Kolam Siloam — air penyembuhan di Yerusalem",
    arch: "siloam_pool",
    accentHex: "#47b0a3",
  },
  "c-safe-bld-01": {
    name: "Kolam Betesda Lima Serambi",
    description: "Kolam penyembuhan dengan lima serambi batu di dekat Pintu Gerbang Domba Yerusalem (Yohanes 5).",
    activity: "merawat para musafir dengan kasih dan kesembuhan",
    statusLine: "Kolam Betesda — lima serambi penyembuhan",
    arch: "siloam_pool",
    accentHex: "#c86d49",
  },
  "c-safe-bld-02": {
    name: "Menara Langit Betlehem",
    description: "Menara batu tempat para gembala dan orang Majus memandang kemuliaan langit pada malam Natal.",
    activity: "bintang penuntun bersinar terang di puncak kubah",
    statusLine: "Menara Langit Betlehem — pengamatan bintang Natal",
    arch: "magi_observatory",
  },
  "c-safe-bld-03": {
    name: "Penginapan Orang Samaria",
    description: "Rumah singgah di jalan Yerusalem–Yerikho tempat orang Samaria yang baik hati merawat sesamanya yang terluka (Lukas 10).",
    activity: "menampung para peziarah dengan minyak, anggur, dan keramahan",
    statusLine: "Penginapan Orang Samaria — rumah belas kasih di jalan Yerikho",
    arch: "upper_room",
    accentHex: "#c86d49",
  },
  "c-safe-bld-04": {
    name: "Pelabuhan Yope Nabi Yunus",
    description: "Rumah batu pelabuhan kuno tempat Yunus memulai pelayarannya dan tempat Rasul Petrus mendapat penglihatan (Yunus 1; Kisah 10).",
    activity: "memandu perahu-perahu nelayan menuju pantai yang aman",
    statusLine: "Pelabuhan Yope — dermaga kisah Yunus dan Petrus",
    arch: "galilee_house",
  },
  "c-safe-bld-05": {
    name: "Rumah Gulungan Kitab Ezra",
    description: "Balai kitab dan tempat Ahli Taurat Ezra membacakan hukum Tuhan kepada seluruh umat di Yerusalem (Nehemia 8).",
    activity: "menyimpan dan membacakan gulungan kitab Taurat dan Mazmur",
    statusLine: "Balai Kitab Ezra — pembacaan firman di Gerbang Air",
    arch: "synagogue_capernaum",
    accentHex: "#7a3b34",
  },
  "c-safe-bld-06": {
    name: "Benteng Gerbang Air Nehemia",
    description: "Bagian tembok Yerusalem yang dibangun kembali dengan satu tangan bekerja dan satu tangan memegang perisai (Nehemia 4).",
    activity: "menjaga pembangunan kembali tembok kota yang kokoh",
    statusLine: "Tembok Nehemia — karya iman membangun kembali Yerusalem",
    arch: "jerusalem_gate",
    accentHex: "#7a56b8",
  },
  "c-safe-bld-07": {
    name: "Pelataran Harpa Asaf & Daud",
    description: "Gedung pujian para penyanyi Lewi dan pemazmur yang memainkan kecapi, harpa, dan ceracap (1 Tawarikh 25).",
    activity: "mengalunkan mazmur syukur dengan harpa dan kecapi",
    statusLine: "Pelataran Pemazmur — rumah puji-pujian Daud dan Asaf",
    arch: "david_palace",
    accentHex: "#47b0a3",
  },
  "c-safe-bld-08": {
    name: "Rumah Balsem Gilead",
    description: "Rumah tabib tradisional tempat minyak zaitun, mur, dan rempah penyembuh dari Gilead diracik.",
    activity: "meracik minyak urapan dan balsem penyembuh dari Gilead",
    statusLine: "Rumah Balsem Gilead — perawatan bagi jiwa yang letih",
    arch: "galilee_house",
  },
  "c-safe-bld-09": {
    name: "Rumah Roti & Jelai Rut",
    description: "Rumah sederhana di Betlehem tempat Naomi dan Rut menampi jelai dan bersyukur atas pemeliharaan Tuhan.",
    activity: "berbagi roti jelai segar bersama para pekerja ladang",
    statusLine: "Rumah Jelai Betlehem — berkat kesetiaan Rut",
    arch: "house_on_rock",
    accentHex: "#d9a74a",
  },
  "c-safe-bld-10": {
    name: "Rumah Tukang Periuk Yeremia",
    description: "Bengkel tanah liat di lembah tempat Nabi Yeremia melihat tukang periuk membentuk bejana di atas pelarik (Yeremia 18).",
    activity: "membentuk bejana tanah liat di samping tungku pembakaran",
    statusLine: "Rumah Tukang Periuk — pelajaran bejana tanah liat Yeremia",
    arch: "potter_workshop",
    accentHex: "#c86d49",
  },
  "c-safe-bld-11": {
    name: "Kemah Penjaga Hebron",
    description: "Pos pengawasan di perbukitan Hebron tempat Kaleb menjaga warisan tanah perjanjian.",
    activity: "mengawasi lembah Eskol yang subur dengan buah anggur",
    statusLine: "Pos Hebron — bukit pusaka Kaleb",
    arch: "vineyard_watchtower",
  },
  "c-safe-bld-12": {
    name: "Rumah Tukang Kayu Nazaret",
    description: "Bengkel kayu sederhana milik Yusuf di Nazaret tempat Yesus bertumbuh dalam hikmat dan kasih karunia (Lukas 2).",
    activity: "memahat kuk kayu dan perabot rumah dengan teliti",
    statusLine: "Bengkel Kayu Nazaret — rumah masa kecil di Galilea",
    arch: "upper_room",
    accentHex: "#8c5630",
  },
  "c-safe-bld-13": {
    name: "Kebun Delima & Zaitun En-Gedi",
    description: "Taman mata air di padang gurun En-Gedi yang menumbuhkan pohon delima, ara, dan zaitun.",
    activity: "menyegarkan para peziarah dengan buah delima dan air mata air",
    statusLine: "Oasis En-Gedi — taman mata air di padang gurun",
    arch: "eden_garden",
  },
  "c-safe-bld-14": {
    name: "Menara Pelita Sepuluh Gadis",
    description: "Rumah penantian pengantin yang selalu menyediakan minyak zaitun dan pelita yang menyala terang (Matius 25).",
    activity: "menjaga pelita minyak tetap menyala sepanjang malam",
    statusLine: "Rumah Pelita — perumpamaan kesiagaan dan minyak cadangan",
    arch: "galilee_house",
  },
  "c-safe-bld-15": {
    name: "Gua Batu Madu Hutan",
    description: "Pondok madu alam di tepi padang tempat Yohanes Pembaptis dan Simson mengecap madu hutan yang manis.",
    activity: "mengumpulkan madu alam dari celah batu dan kebun bunga",
    statusLine: "Pondok Madu Hutan — manisnya pemeliharaan di padang gurun",
    arch: "olive_press",
    accentHex: "#f4c44e",
  },
  "c-safe-bld-16": {
    name: "Istana Hikmat Raja Salomo",
    description: "Balai penghakiman dan istana Hutan Libanon Raja Salomo tempat Ratu Syeba mengagumi hikmat dari Tuhan (1 Raja-raja 10).",
    activity: "menerima tamu dari berbagai negeri yang mencari hikmat",
    statusLine: "Istana Hikmat Salomo — tempat kunjungan Ratu Syeba",
    arch: "david_palace",
    accentHex: "#3d6b5e",
  },
  "c-safe-bld-17": {
    name: "Rumah Ikan & Jala Galilea",
    description: "Rumah pantai Danau Galilea yang mengingatkan mukjizat penangkapan 153 ekor ikan besar dan panggilan menjadi penjala manusia.",
    activity: "memperbaiki jala dan menyiapkan roti serta ikan panggang di pantai",
    statusLine: "Pantai Galilea — kisah jala penuh ikan dan panggilan murid",
    arch: "siloam_pool",
    accentHex: "#2f5696",
  },
  "c-safe-bld-18": {
    name: "Pasar Gerbang Efraim",
    description: "Pelataran niaga di Yerusalem tempat hasil bumi gandum, buah ara, minyak zaitun, dan kismis diperdagangkan dengan jujur.",
    activity: "menimbang gandum dan buah anggur dengan timbangan yang adil",
    statusLine: "Pasar Gerbang Efraim — hasil bumi tanah perjanjian",
    arch: "synagogue_capernaum",
    accentHex: "#be3438",
  },
  "c-safe-bld-19": {
    name: "Kolam Gihon & Saluran Hizkia",
    description: "Mata air dan terowongan batu Raja Hizkia yang mengalirkan air hidup masuk ke dalam kota Yerusalem (2 Raja-raja 20).",
    activity: "mengalirkan air bersih dari mata air Gihon ke tengah kota",
    statusLine: "Mata Air Gihon — saluran air Raja Hizkia",
    arch: "siloam_pool",
    accentHex: "#4c82d4",
  },
  "c-safe-bld-20": {
    name: "Menara Doa Nabi Habakuk",
    description: "Tempat jaga di atas benteng tempat Nabi Habakuk menanti jawaban Tuhan dengan iman yang teguh (Habakuk 2).",
    activity: "mengamati cakrawala dengan nyanyian iman dan syukur",
    statusLine: "Menara Habakuk — tempat penantian jawaban doa",
    arch: "magi_observatory",
  },
  "c-safe-bld-21": {
    name: "Kebun Rempah Kidung Agung",
    description: "Taman mur, narwastu, dan bunga bakung di lembah Saron yang melambangkan kasih yang tulus.",
    activity: "merawat kebun rempah dan bunga bakung di lembah",
    statusLine: "Kebun Lembah Saron — bakung di lembah dan taman rempah",
    arch: "eden_garden",
  },
  "c-safe-bld-22": {
    name: "Tempat Pengirikan Arauna",
    description: "Pelataran batu tempat pengirikan gandum di Gunung Moria yang kelak dibeli Daud menjadi lokasi Bait Suci (2 Samuel 24).",
    activity: "menampi gandum di atas bukit batu Moria",
    statusLine: "Tempat Pengirikan Arauna — Bukit Moria cikal bakal Bait Suci",
    arch: "joseph_granary",
  },
  "c-safe-bld-23": {
    name: "Perjamuan Rumah Matius",
    description: "Rumah terbuka Matius di Kapernaum tempat orang berdosa dan pemungut cukai disambut makan bersama Yesus (Matius 9).",
    activity: "menyiapkan meja jamuan bagi siapa saja yang datang bertobat",
    statusLine: "Rumah Matius — meja jamuan kasih karunia di Kapernaum",
    arch: "upper_room",
    accentHex: "#c86d49",
  },
  "c-safe-bld-24": {
    name: "Rumah Persinggahan Emaus",
    description: "Rumah di desa Emaus tempat dua murid mengenali Yesus yang bangkit saat Ia memecah-mecahkan roti (Lukas 24).",
    activity: "memecahkan roti dan menyalakan pelita senja di Emaus",
    statusLine: "Rumah di Emaus — hati yang berkobar saat firman dibukakan",
    arch: "galilee_house",
  },
  "c-safe-bld-25": {
    name: "Pelataran Kereta Kuda Salomo",
    description: "Kota perbekalan Megido tempat kereta-kereta berkuda dan pelari pembawa pesan kerajaan bersiaga.",
    activity: "menyiapkan perlengkapan perjalanan utusan kerajaan",
    statusLine: "Kota Perbekalan Megido — pos kuda dan pelari pesan",
    arch: "jericho_citadel",
  },
  "c-safe-bld-26": {
    name: "Pelataran Dua Belas Permata Efod",
    description: "Ruang seni pengukiran batu permata yakut, zamrud, krisolit, dan kecubung untuk tutup dada Imam Besar (Keluaran 28).",
    activity: "mengukir dua belas batu permata lambang dua belas suku Israel",
    statusLine: "Sanggar Permata Imam Besar — dua belas suku Israel",
    arch: "timna_mine",
  },
  "c-safe-bld-27": {
    name: "Rumah Tenun Kain Ungu Lidia",
    description: "Rumah dan tempat pewarnaan kain ungu milik Lidia dari Tiatira di Filipi yang membuka rumahnya bagi jemaat mula-mula (Kisah 16).",
    activity: "menenun kain ungu dan menyambut para rasul dengan sukacita",
    statusLine: "Rumah Lidia di Filipi — penenun kain ungu yang beriman",
    arch: "potter_workshop",
    accentHex: "#7a56b8",
  },
  "c-safe-bld-28": {
    name: "Rumah Manna & Madu Elim",
    description: "Tempat perkemahan Elim dengan dua belas mata air dan tujuh puluh pohon kurma di perjalanan Keluaran (Keluaran 15).",
    activity: "menyediakan roti manna dan istirahat teduh di Elim",
    statusLine: "Perkemahan Elim — dua belas mata air dan pohon kurma",
    arch: "tabernacle_tent",
  },
  "c-safe-bld-29": {
    name: "Ruang Penulis & Naskah Antiokhia",
    description: "Tempat para pengajar dan penulis surat jemaat di Antiokhia menyalin surat-surat penguatan iman (Kisah 11).",
    activity: "menyalin surat pengajaran dan peta perjalanan misi rasul",
    statusLine: "Balai Naskah Antiokhia — tempat pengikut Kristus pertama kali disebut Kristen",
    arch: "daniel_chamber" as BiblicalArchKind,
  },
  "c-safe-bld-30": {
    name: "Dermaga Perahu Simon Petrus",
    description: "Dermaga perahu kayu di Danau Galilea tempat Yesus mengajar orang banyak dari atas perahu dan meredakan badai (Lukas 5).",
    activity: "menambatkan perahu nelayan setelah menebar jala di air dalam",
    statusLine: "Dermaga Petrus — perahu nelayan di Danau Galilea",
    arch: "noah_ark",
  },
};

// Over 90 additional unique Biblical story places so EVERY remaining building gets its own distinct Bible story!
const BIBLICAL_BUILDING_POOL: BiblicalBuildingEntry[] = [
  {
    name: "Kandang & Palungan Betlehem",
    description: "Kandang batu sederhana di Betlehem tempat Yesus lahir dan dibaringkan di palungan di bawah Bintang Timur (Lukas 2).",
    activity: "bintang Betlehem bersinar lembut di atas palungan",
    statusLine: "Kandang Betlehem — kelahiran Sang Juruselamat",
    arch: "bethlehem_stable",
  },
  {
    name: "Istana Raja Daud di Sion",
    description: "Istana kayu aras Raja Daud yang dibangun di atas bukit Sion setelah merebut benteng Yebus (2 Samuel 5).",
    activity: "mengalunkan mazmur syukur dari pelataran istana Sion",
    statusLine: "Istana Raja Daud — pusat kerajaan Israel di Sion",
    arch: "david_palace",
    accentHex: "#be3438",
  },
  {
    name: "Istana Ratu Ester di Susan",
    description: "Istana Persia berhias pilar marmer dan tirai ungu tempat Ratu Ester mempertaruhkan nyawanya demi keselamatan umat (Ester 4–5).",
    activity: "penjaga gerbang istana Susan berjaga di pelataran raja",
    statusLine: "Istana Susan — kisah keberanian Ratu Ester",
    arch: "david_palace",
    accentHex: "#7a56b8",
  },
  {
    name: "Rumah di Atas Batu Karang",
    description: "Rumah kokoh yang didirikan di atas batu karang sehingga tetap teguh saat hujan turun, banjir datang, dan angin melanda (Matius 7).",
    activity: "berdiri teguh di atas dasar batu karang firman Tuhan",
    statusLine: "Rumah di Atas Batu Karang — perumpamaan pendengar yang melakukan firman",
    arch: "house_on_rock",
    accentHex: "#c86d49",
  },
  {
    name: "Ruang Atas Perjamuan Terakhir",
    description: "Ruang atas yang luas di Yerusalem tempat Yesus membasuh kaki murid-murid dan mengadakan Perjamuan Terakhir serta doa Pentakosta (Lukas 22).",
    activity: "menyalakan pelita persekutuan di ruang atas Yerusalem",
    statusLine: "Ruang Atas Yerusalem — Perjamuan Terakhir dan Pentakosta",
    arch: "upper_room",
    accentHex: "#7a3b34",
  },
  {
    name: "Sinagoga Kapernaum",
    description: "Rumah ibadat batu putih di tepi Danau Galilea tempat Yesus mengajar dengan kuasa dan menyembuhkan banyak orang (Markus 1).",
    activity: "umat berkumpul mendengarkan pengajaran di Sinagoga Kapernaum",
    statusLine: "Sinagoga Kapernaum — tempat pengajaran di tepi Galilea",
    arch: "synagogue_capernaum",
    accentHex: "#2f5696",
  },
  {
    name: "Sumur Yakub di Sikhar",
    description: "Sumur bersejarah di Samaria tempat Yesus bercakap-cakap dengan perempuan Samaria tentang Air Hidup (Yohanes 4).",
    activity: "menimba air jernih di bawah naungan atap kayu aras",
    statusLine: "Sumur Yakub — perjumpaan tentang Air Hidup di Samaria",
    arch: "jacob_well",
    accentHex: "#4c82d4",
  },
  {
    name: "Tembok Rahab di Yerikho",
    description: "Rumah di atas tembok Yerikho dengan tali kirmizi yang menyelamatkan Rahab dan seisi keluarganya (Yosua 2 & 6).",
    activity: "tali kirmizi berkibar di jendela tembok Yerikho",
    statusLine: "Tembok Yerikho — tali kirmizi dan iman Rahab",
    arch: "jericho_citadel",
  },
  {
    name: "Kamar Doa Nabi Daniel",
    description: "Kamar atas di Babel yang tiga jendelanya terbuka menghadap ke arah Yerusalem tempat Daniel berdoa tiga kali sehari (Daniel 6).",
    activity: "cahaya doa memancar dari jendela yang menghadap Yerusalem",
    statusLine: "Kamar Doa Daniel — kesetiaan berdoa tiga kali sehari",
    arch: "upper_room",
    accentHex: "#2f5696",
  },
  {
    name: "Rumah Marta & Maria di Betania",
    description: "Rumah sahabat Yesus—Lazarus, Marta, dan Maria—di desa Betania di lereng Bukit Zaitun (Lukas 10; Yohanes 11).",
    activity: "menyambut tamu dengan pelayanan kasih dan duduk mendengarkan firman",
    statusLine: "Rumah Betania — rumah Lazarus, Marta, dan Maria",
    arch: "galilee_house",
  },
  {
    name: "Tempat Pemerasan Zaitun Getsemani",
    description: "Alat pemerasan buah zaitun dari batu di kaki Bukit Zaitun tempat minyak murni dihasilkan.",
    activity: "roda batu berputar memeras buah zaitun menjadi minyak murni",
    statusLine: "Pemerasan Zaitun Getsemani — minyak murni Bukit Zaitun",
    arch: "olive_press",
    accentHex: "#58ad52",
  },
  {
    name: "Menara Kebun Anggur Yesaya",
    description: "Menara jaga batu di tengah kebun anggur berpagar yang dilukiskan Nabi Yesaya tentang pemeliharaan Tuhan atas umat-Nya (Yesaya 5).",
    activity: "menjaga kebun anggur yang mulai berbuah lebat",
    statusLine: "Menara Kebun Anggur — perumpamaan kebun anggur Tuhan",
    arch: "vineyard_watchtower",
  },
  {
    name: "Kemah Abraham di Mamre",
    description: "Kemah di dekat pohon-pohon tarbantin Mamre tempat Abraham menjamu tiga tamu surgawi dengan penuh hormat (Kejadian 18).",
    activity: "menyambut musafir dengan roti hangat di bawah pohon tarbantin",
    statusLine: "Kemah Mamre — keramahtamahan Abraham menerima utusan surga",
    arch: "tabernacle_tent",
  },
  {
    name: "Rumah Pernikahan Kana",
    description: "Rumah perjamuan di Kana, Galilea tempat Yesus melakukan mukjizat pertama mengubah air dalam enam tempayan menjadi anggur (Yohanes 2).",
    activity: "enam tempayan batu berdiri di serambi perjamuan sukacita",
    statusLine: "Rumah di Kana — mukjizat pertama mengubah air menjadi anggur",
    arch: "galilee_house",
  },
  {
    name: "Kemah Pertemuan Silo",
    description: "Tempat Kemah Suci berdiri selama ratusan tahun pada zaman Yosua hingga Imam Eli dan Samuel kecil (1 Samuel 1–3).",
    activity: "pelita Tuhan menyala tenang di ruang suci Silo",
    statusLine: "Kemah Silo — tempat panggilan Samuel kecil di malam hari",
    arch: "tabernacle_tent",
  },
  {
    name: "Gerbang Indah Bait Allah",
    description: "Pintu gerbang perunggu berkilauan di Bait Allah tempat Petrus dan Yohanes menyembuhkan orang lumpuh sejak lahir (Kisah 3).",
    activity: "umat melangkah dan melompat memuji Allah melewati Gerbang Indah",
    statusLine: "Gerbang Indah — mukjizat penyembuhan oleh nama Yesus",
    arch: "jerusalem_gate",
    accentHex: "#f4c44e",
  },
  {
    name: "Rumah Simon Penyamak Kulit",
    description: "Rumah di tepi laut Yope dengan atap rata tempat Petrus berdoa dan diutus menjumpai Kornelius (Kisah 10).",
    activity: "angin laut menyapu atap rumah doa di tepi pantai Yope",
    statusLine: "Rumah Simon di Yope — penglihatan Injil bagi segala bangsa",
    arch: "galilee_house",
  },
  {
    name: "Rumah Akwila & Priskila",
    description: "Bengkel pembuat tenda milik Akwila dan Priskila di Korintus tempat Rasul Paulus bekerja dan mengajar firman (Kisah 18).",
    activity: "menjahit kain tenda dan berdiskusi tentang jalan Tuhan",
    statusLine: "Rumah Akwila & Priskila — bengkel pembuat tenda dan jemaat rumah",
    arch: "tabernacle_tent",
  },
  {
    name: "Areopagus Bukit Atena",
    description: "Balai batu berkolom di Atena tempat Paulus berkhotbah tentang Allah yang menjadikan langit dan bumi di dekat mezbah 'Kepada Allah yang Tidak Dikenal' (Kisah 17).",
    activity: "berdiskusi tentang hikmat dan kebangkitan di serambi batu",
    statusLine: "Areopagus Atena — kesaksian Paulus tentang Pencipta semesta",
    arch: "synagogue_capernaum",
    accentHex: "#4c82d4",
  },
  {
    name: "Penjara Filipi yang Diguncang",
    description: "Rumah penjara batu di Filipi tempat Paulus dan Silas bernyanyi memuji Tuhan tengah malam hingga pintu-pintu terbuka (Kisah 16).",
    activity: "nyanyian pujian di tengah malam membebaskan para tahanan",
    statusLine: "Penjara Filipi — nyanyian pujian Paulus dan Silas",
    arch: "jericho_citadel",
  },
  {
    name: "Gua Batu Horeb Nabi Elia",
    description: "Gua di Gunung Horeb tempat Nabi Elia mendengar suara Tuhan bukan dalam angin ribut atau api, melainkan dalam bunyi angin sepoi-sepoi basa (1 Raja-raja 19).",
    activity: "suasana hening di mulut gua Gunung Horeb",
    statusLine: "Gua Horeb — suara lembut Tuhan kepada Nabi Elia",
    arch: "timna_mine",
  },
  {
    name: "Kamar Atas Sunem Nabi Elisa",
    description: "Kamar kecil di atas atap yang disediakan perempuan Sunem dengan tempat tidur, meja, kursi, dan kaki dian bagi Nabi Elisa (2 Raja-raja 4).",
    activity: "kaki dian kecil menyala bagi hamba Tuhan yang melintas",
    statusLine: "Kamar Atas Sunem — keramahan bagi Nabi Elisa",
    arch: "upper_room",
    accentHex: "#d9a74a",
  },
  {
    name: "Lumbung Berlimpah Tanah Mesir",
    description: "Lumbung batu bata berkubah di daerah Gosyen dan On untuk menyimpan gandum tujuh tahun panen raya (Kejadian 41).",
    activity: "menyimpan gandum emas di bawah kubah batu pasir",
    statusLine: "Lumbung Gosyen — lumbung persediaan zaman Yusuf",
    arch: "joseph_granary",
  },
  {
    name: "Gerbang Domba Yerusalem",
    description: "Pintu gerbang utara Yerusalem yang pertama kali diperbaiki oleh Imam Besar Elyasib pada masa Nehemia (Nehemia 3).",
    activity: "kawanan domba dan umat melintas menuju pelataran Bait Suci",
    statusLine: "Gerbang Domba — gerbang pertama yang dibangun kembali oleh Nehemia",
    arch: "jerusalem_gate",
    accentHex: "#58ad52",
  },
  {
    name: "Pintu Gerbang Timur Yehezkiel",
    description: "Pintu gerbang megah menghadap matahari terbit tempat sungai air kehidupan mengalir keluar dari bawah ambang pintu Bait (Yehezkiel 47).",
    activity: "air kehidupan mengalir jernih ke arah timur",
    statusLine: "Gerbang Timur Yehezkiel — sungai air kehidupan",
    arch: "solomon_temple",
    accentHex: "#47b0a3",
  },
  {
    name: "Atap Rumah Kapernaum",
    description: "Rumah bertangga atap datar di Kapernaum tempat empat sahabat menurunkan orang lumpuh lewat atap ke hadapan Yesus (Markus 2).",
    activity: "iman empat sahabat membawa kesembuhan di hadapan Yesus",
    statusLine: "Rumah di Kapernaum — orang lumpuh diturunkan dari atap",
    arch: "galilee_house",
  },
  {
    name: "Rumah Maria Ibu Yohanes Markus",
    description: "Rumah berkumpul jemaat mula-mula di Yerusalem tempat mereka tekun berdoa bagi pembebasan Petrus (Kisah 12).",
    activity: "jemaat bertekun dalam doa di ruang tengah rumah",
    statusLine: "Rumah Maria Ibu Markus — rumah doa jemaat Yerusalem",
    arch: "upper_room",
    accentHex: "#3d6b5e",
  },
  {
    name: "Rumah Yudas di Jalan Lurus",
    description: "Rumah di Jalan Lurus kota Damsyik tempat Saulus berdoa tiga hari hingga Ananias datang mendoakannya (Kisah 9).",
    activity: "sisik jatuh dari mata Saulus saat dipenuhi Roh Kudus",
    statusLine: "Jalan Lurus Damsyik — pertobatan Saulus menjadi Paulus",
    arch: "galilee_house",
  },
  {
    name: "Rumah Kornelius di Kaisarea",
    description: "Rumah perwira pasukan Italia yang saleh di Kaisarea tempat Roh Kudus dicurahkan atas bangsa-bangsa lain (Kisah 10).",
    activity: "keluarga dan sahabat mendengarkan Injil dari Rasul Petrus",
    statusLine: "Rumah Kornelius — Roh Kudus turun di Kaisarea",
    arch: "david_palace",
    accentHex: "#4c82d4",
  },
  {
    name: "Sinagoga Kota Berea",
    description: "Rumah ibadat tempat orang-orang Berea dengan rela hati menyelidiki Kitab Suci setiap hari untuk menguji kebenaran (Kisah 17).",
    activity: "menyelidiki gulungan kitab Taurat dan nabi-nabi setiap hari",
    statusLine: "Sinagoga Berea — jemaat yang rajin menyelidiki Kitab Suci",
    arch: "synagogue_capernaum",
    accentHex: "#c86d49",
  },
  {
    name: "Gereja Jemaat Efesus",
    description: "Tempat persekutuan jemaat di Efesus yang giat bekerja dan diingatkan untuk kembali kepada kasih mula-mula (Wahyu 2).",
    activity: "kaki dian jemaat Efesus bercahaya hangat",
    statusLine: "Jemaat Efesus — menjaga kasih yang mula-mula",
    arch: "solomon_temple",
    accentHex: "#c86d49",
  },
  {
    name: "Jemaat Setia Smirna",
    description: "Persekutuan jemaat di Smirna yang setia sampai mati dan dijanjikan mahkota kehidupan (Wahyu 2).",
    activity: "mahkota kesetiaan bersinar lembut di pelataran batu",
    statusLine: "Jemaat Smirna — janji mahkota kehidupan bagi yang setia",
    arch: "house_on_rock",
    accentHex: "#7a56b8",
  },
  {
    name: "Jemaat Filadelfia Pintu Terbuka",
    description: "Rumah jemaat di Filadelfia yang di hadapannya Tuhan membukakan pintu yang tidak dapat ditutup siapa pun (Wahyu 3).",
    activity: "pintu gerbang yang selalu terbuka bagi peziarah iman",
    statusLine: "Jemaat Filadelfia — pintu yang terbuka oleh Tuhan",
    arch: "jerusalem_gate",
    accentHex: "#47b0a3",
  },
  {
    name: "Taman Firdaus Sungai Pison",
    description: "Taman hijau yang dialiri sungai jernih penuh pohon buah yang sedap dipandang dan baik dimakan (Kejadian 2).",
    activity: "air sungai berkilau membasahi pepohonan taman yang asri",
    statusLine: "Sungai Taman Eden — keindahan ciptaan mula-mula",
    arch: "eden_garden",
  },
  {
    name: "Mezbah Batu Nuh di Ararat",
    description: "Mezbah batu pertama yang dibangun Nuh setelah keluar dari bahtera sebagai persembahan syukur (Kejadian 8).",
    activity: "asap syukur naik di bawah janji pelangi abadi",
    statusLine: "Mezbah Ararat — ucapan syukur Nuh setelah air bah",
    arch: "carmel_altar",
  },
  {
    name: "Sumur Bersyeba Sumpah Damai",
    description: "Sumur yang digali Abraham dan Ishak di Bersyeba sebagai tanda perjanjian damai di tepi pohon tamariska (Kejadian 21 & 26).",
    activity: "air sumur jernih menjadi sumber damai bagi seluruh kafilah",
    statusLine: "Sumur Bersyeba — sumur perjanjian damai Abraham dan Ishak",
    arch: "jacob_well",
    accentHex: "#d9a74a",
  },
  {
    name: "Rumah Laban di Padang-Aram",
    description: "Rumah keluarga di Haran tempat Yakub menggembalakan domba demi Rahel selama empat belas tahun (Kejadian 29).",
    activity: "menyambut kawanan domba pulang ke pelataran batu",
    statusLine: "Rumah Haran — kisah kesabaran Yakub dan Rahel",
    arch: "olive_press",
    accentHex: "#c86d49",
  },
  {
    name: "Kemah Kelahiran Musa di Gosyen",
    description: "Rumah sederhana suku Lewi di tepi Sungai Nil tempat Yokhebed merawat Musa kecil sebelum menghanyutkannya dalam keranjang pandan (Keluaran 2).",
    activity: "menjaga keranjang pandan di antara gelagah sungai",
    statusLine: "Rumah di Gosyen — kisah masa bayi Nabi Musa",
    arch: "galilee_house",
  },
  {
    name: "Kemah Tujuh Puluh Korma Elim",
    description: "Perhentian sejuk di padang gurun setelah menyeberangi Laut Merah yang penuh mata air dan pohon kurma (Keluaran 15).",
    activity: "memberi keteduhan dan air segar bagi kafilah Keluaran",
    statusLine: "Mata Air Elim — keteduhan di padang gurun",
    arch: "eden_garden",
  },
  {
    name: "Perkemahan Batu Gilgal",
    description: "Tugu dua belas batu yang diambil dari dasar Sungai Yordan sebagai peringatan saat umat Israel masuk Kanaan (Yosua 4).",
    activity: "dua belas batu peringatan berdiri kokoh di pelataran",
    statusLine: "Tugu Gilgal — dua belas batu peringatan Sungai Yordan",
    arch: "carmel_altar",
  },
  {
    name: "Rumah Hakim Debora di Bawah Korma",
    description: "Tempat Nabiah Debora duduk di bawah pohon korma antara Rama dan Betel untuk memberi nasihat dan mengadili Israel (Hakim-hakim 4).",
    activity: "memberi keputusan bijaksana di bawah naungan pohon korma",
    statusLine: "Pohon Korma Debora — tempat hikmat Hakim Israel",
    arch: "eden_garden",
  },
  {
    name: "Tempat Pengirikan Anggur Gideon",
    description: "Tempat pemerasan anggur di Ofra tempat Malaikat Tuhan menyapa Gideon sebagai pahlawan yang gagah berani (Hakim-hakim 6).",
    activity: "obor dan sangkakala bersinar menjaga lembah Yizreel",
    statusLine: "Tempat Pemerasan Ofra — panggilan Gideon sang pahlawan iman",
    arch: "olive_press",
    accentHex: "#be3438",
  },
  {
    name: "Pilar Kemuliaan Simson",
    description: "Pelataran dua tiang batu besar yang mengingatkan doa terakhir Simson meminta kekuatan kepada Tuhan (Hakim-hakim 16).",
    activity: "dua pilar batu raksasa berdiri megah sebagai pengingat kekuatan doa",
    statusLine: "Dua Pilar Simson — kisah kekuatan dan pertobatan hakim Israel",
    arch: "solomon_temple",
    accentHex: "#d9a74a",
  },
  {
    name: "Rumah Doa Hana di Silo",
    description: "Pelataran Kemah Suci tempat Hana mencurahkan isi hatinya dalam doa dan mempersembahkan Samuel kepada Tuhan (1 Samuel 1).",
    activity: "doa syukur nyanyian Hana bergema di pelataran suci",
    statusLine: "Pelataran Doa Hana — jawaban doa lahirnya Nabi Samuel",
    arch: "tabernacle_tent",
  },
  {
    name: "Rumah Nabi Samuel di Ramah",
    description: "Rumah hakim dan nabi terakhir Israel di Ramah tempat Samuel membimbing sekolah para nabi muda (1 Samuel 7 & 19).",
    activity: "mengajarkan nyanyian pujian dan firman kepada murid-murid nabi",
    statusLine: "Rumah Nabi Samuel di Ramah — Eben-Haezer, sampai di sini Tuhan menolong",
    arch: "upper_room",
    accentHex: "#3d6b5e",
  },
  {
    name: "Bukit Betlehem Rumah Isai",
    description: "Rumah gembala Isai di Betlehem tempat Nabi Samuel mengurapi Daud si bungsu menjadi raja (1 Samuel 16).",
    activity: "minyak urapan dan harpa gembala Daud tersimpan di pelataran",
    statusLine: "Rumah Isai di Betlehem — pengurapan Daud si gembala muda",
    arch: "house_on_rock",
    accentHex: "#4c82d4",
  },
  {
    name: "Lembah Tarbantin Ela",
    description: "Pos batu di lembah Ela tempat Daud mengambil lima batu licin dari sungai sebelum menghadapi Goliat (1 Samuel 17).",
    activity: "lima batu licin di tepi anak sungai lembah Ela",
    statusLine: "Lembah Ela — iman Daud menghadapi Goliat",
    arch: "jacob_well",
    accentHex: "#be3438",
  },
  {
    name: "Rumah Obed-Edom Pembawa Berkat",
    description: "Rumah orang Gat tempat Tabut Perjanjian Allah tinggal tiga bulan dan seluruh seisi rumahnya diberkati Tuhan (2 Samuel 6).",
    activity: "sukacita dan berkat melimpah menyertai penjagaan Tabut Allah",
    statusLine: "Rumah Obed-Edom — rumah yang diberkati karena Tabut Allah",
    arch: "tabernacle_tent",
  },
  {
    name: "Rumah Janda Sarfat",
    description: "Rumah sederhana di Sidon tempat tempayan tepung dan buli-buli minyak tidak habis-habis sepanjang masa kelaparan di zaman Nabi Elia (1 Raja-raja 17).",
    activity: "minyak dan tepung berlipat ganda mencukupi setiap hari",
    statusLine: "Rumah Janda Sarfat — mukjizat tepung dan minyak Nabi Elia",
    arch: "potter_workshop",
    accentHex: "#d9a74a",
  },
  {
    name: "Kebun Anggur Nabot di Yizreel",
    description: "Kebun anggur berpagar batu di samping istana yang mengajarkan keadilan dan penghargaan atas warisan leluhur (1 Raja-raja 21).",
    activity: "merawat sulur anggur dan menjaga pagar batu warisan",
    statusLine: "Kebun Anggur Yizreel — kisah keadilan firman Tuhan",
    arch: "vineyard_watchtower",
  },
  {
    name: "Menara Pemurnian Emas Ofir",
    description: "Tungku pemurnian emas dari Ofir untuk melapisi bejana-bejana Bait Suci seperti emas murni tujuh kali dimurnikan (Mazmur 12).",
    activity: "memurnikan emas dan perunggu untuk perlengkapan Bait Allah",
    statusLine: "Tungku Emas Ofir — emas murni perlengkapan Bait Suci",
    arch: "fiery_furnace",
  },
  {
    name: "Menara Raja Yosia & Kitab Taurat",
    description: "Bagian Bait Allah tempat Imam Hilkia menemukan kembali Kitab Taurat pada masa Raja Yosia dan membarui perjanjian (2 Raja-raja 22).",
    activity: "membacakan kembali Kitab Taurat yang ditemukan di Bait Allah",
    statusLine: "Balai Raja Yosia — pembaruan iman lewat Kitab Taurat",
    arch: "synagogue_capernaum",
    accentHex: "#7a56b8",
  },
  {
    name: "Gubuk Daun Ketapang Yunus",
    description: "Pondok kecil di sebelah timur Niniwe tempat Yunus belajar tentang belas kasihan Tuhan bagi seluruh kota (Yunus 4).",
    activity: "daun ketapang menaungi gubuk pengamatan di timur kota",
    statusLine: "Gubuk Yunus di Niniwe — pelajaran kasih dan pengampunan Allah",
    arch: "bethlehem_stable",
  },
  {
    name: "Gerbang Sumber Air Nehemia",
    description: "Gerbang selatan dekat Kolam Siloam dan tangga menuju Kota Daud yang dibangun kembali oleh umat (Nehemia 3).",
    activity: "pembangun tembok saling bahu-membahu menjaga gerbang selatan",
    statusLine: "Gerbang Sumber Air — kerja sama umat di zaman Nehemia",
    arch: "jerusalem_gate",
    accentHex: "#47b0a3",
  },
  {
    name: "Pelataran Mazmur 23 Gembala",
    description: "Padang rumput hijau dan air tenang tempat sang gembala menuntun kawanan domba menuju kandang yang aman (Mazmur 23).",
    activity: "domba-domba beristirahat aman di padang rumput hijau",
    statusLine: "Kandang Gembala Mazmur 23 — dibaringkan di padang rumput hijau",
    arch: "house_on_rock",
    accentHex: "#58ad52",
  },
  {
    name: "Menara Penjaga Yesaya 21",
    description: "Menara batu tempat penjaga berdiri siang dan malam mewartakan fajar pengharapan yang datang (Yesaya 21).",
    activity: "penjaga menara memandang fajar yang menyingsing di timur",
    statusLine: "Menara Penjaga Yesaya — menantikan fajar pengharapan",
    arch: "vineyard_watchtower",
  },
  {
    name: "Rumah Bapa yang Menyambut Anak Hilang",
    description: "Rumah ladang yang penuh sukacita tempat sang bapa berlari memeluk anaknya yang pulang dan mengenakan jubah terindah (Lukas 15).",
    activity: "mengadakan pesta sukacita menyambut anak yang kembali",
    statusLine: "Rumah Pengampunan Bapa — perumpamaan Anak yang Hilang",
    arch: "david_palace",
    accentHex: "#c86d49",
  },
  {
    name: "Lumbung & Gudang Perumpamaan",
    description: "Lumbung tuaian yang mengingatkan agar manusia kaya di hadapan Allah dan tidak hanya menimbun harta duniawi (Lukas 12).",
    activity: "mengingatkan ucapan syukur atas setiap tuaian ladang",
    statusLine: "Lumbung Tuaian — perumpamaan kekayaan sejati di hadapan Allah",
    arch: "joseph_granary",
  },
  {
    name: "Rumah Yusuf dari Arimatea",
    description: "Taman batu tenang milik Yusuf dari Arimatea di dekat Yerusalem yang menjadi saksi sukacita pagi Paskah kebangkitan (Yohanes 19–20).",
    activity: "batu terguling dan cahaya fajar Paskah menyinari taman",
    statusLine: "Taman Paskah Arimatea — sukacita kebangkitan",
    arch: "eden_garden",
  },
  {
    name: "Rumah Penabur Benih Galilea",
    description: "Pondok petani di bukit Galilea yang memandang empat jenis tanah tempat benih firman jatuh dan berbuah seratus kali lipat (Matius 13).",
    activity: "menyiapkan benih gandum baik untuk ditaburkan di ladang",
    statusLine: "Pondok Penabur — perumpamaan benih di tanah yang subur",
    arch: "olive_press",
    accentHex: "#58ad52",
  },
  {
    name: "Rumah Pesta Raja & Pelita",
    description: "Balai perjamuan pernikahan anak raja tempat semua tamu diundang mengenakan pakaian pesta kasih karunia (Matius 22).",
    activity: "mengundang setiap peziarah di persimpangan jalan ke meja perjamuan",
    statusLine: "Balai Perjamuan Raja — undangan sukacita bagi semua orang",
    arch: "david_palace",
    accentHex: "#f4c44e",
  },
  {
    name: "Rumah Janda Miskin & Dua Peser",
    description: "Serambi peti persembahan di pelataran Bait Allah tempat Yesus memuji janda miskin yang memberi seluruh nafkahnya (Markus 12).",
    activity: "mengajarkan ketulusan hati dalam memberi persembahan",
    statusLine: "Serambi Persembahan — teladan dua peser janda miskin",
    arch: "solomon_temple",
    accentHex: "#d9a74a",
  },
  {
    name: "Rumah Simon Orang Kusta di Betania",
    description: "Rumah perjamuan di Betania tempat Maria mengurapi Yesus dengan minyak narwastu murni yang harum semerbak (Markus 14).",
    activity: "keharuman minyak narwastu memenuhi seluruh ruang rumah",
    statusLine: "Rumah Perjamuan Betania — pengurapan minyak narwastu",
    arch: "upper_room",
    accentHex: "#9370cf",
  },
  {
    name: "Kolam Pemandian Naaman Yordan",
    description: "Tempat peristirahatan batu di tepi Sungai Yordan tempat Panglima Naaman mandi tujuh kali dan sembuh dari kusta (2 Raja-raja 5).",
    activity: "air jernih mengalir memulihkan tubuh dan hati yang taat",
    statusLine: "Tepian Sungai Yordan — mukjizat penyembuhan Panglima Naaman",
    arch: "siloam_pool",
    accentHex: "#4fa8de",
  },
  {
    name: "Kemah Yitro di Midian",
    description: "Perkemahan imam Midian tempat Musa belajar menggembalakan domba dan mendapat nasihat kepemimpinan bijaksana (Keluaran 3 & 18).",
    activity: "para tua-tua berunding membagi tugas memimpin dengan adil",
    statusLine: "Kemah Midian — nasihat bijaksana Yitro kepada Musa",
    arch: "tabernacle_tent",
  },
  {
    name: "Tambang Batu Putih Bait Suci",
    description: "Tambang batu pahat bawah tanah Yerusalem tempat batu-batu besar dipahat rapi sebelum dibawa ke Bait Allah tanpa suara palu (1 Raja-raja 6).",
    activity: "memahat balok batu putih rapi untuk pelataran Bait Allah",
    statusLine: "Tambang Batu Salomo — batu pahat untuk Bait Suci",
    arch: "timna_mine",
  },
  {
    name: "Menara Bintang & Sabda Balaam",
    description: "Puncak bukit pengamatan tempat nubuat tentang Bintang yang terbit dari Yakub dinyatakan (Bilangan 24).",
    activity: "memandang bintang pengharapan yang terbit dari Yakub",
    statusLine: "Bukit Pengamatan Bintang Yakub — nubuat kedatangan Raja Damai",
    arch: "magi_observatory",
  },
  {
    name: "Rumah Yusuf di Hebron",
    description: "Rumah kemah bapa leluhur Yakub di lembah Hebron tempat Yusuf mendapat jubah indah warna-warni dari ayahnya (Kejadian 37).",
    activity: "menenun kain warna-warni di perbukitan Hebron",
    statusLine: "Kemah Yakub di Hebron — kisah awal jubah Yusuf",
    arch: "tabernacle_tent",
  },
  {
    name: "Kota Perlindungan Sekhem",
    description: "Salah satu dari enam kota perlindungan di Israel tempat keadilan ditegakkan dengan adil dan berbelas kasihan (Yosua 20).",
    activity: "membuka gerbang kota perlindungan bagi pencari keadilan",
    statusLine: "Kota Perlindungan Sekhem — tempat aman dan keadilan",
    arch: "jerusalem_gate",
    accentHex: "#4c82d4",
  },
  {
    name: "Rumah Kaleb & Mata Air Atas",
    description: "Pusaka tanah Hebron dengan mata air atas dan mata air bawah yang diminta Akhsa kepada ayahnya Kaleb (Yosua 15).",
    activity: "dua mata air jernih mengairi kebun di lembah selatan",
    statusLine: "Mata Air Kaleb — berkat mata air atas dan mata air bawah",
    arch: "jacob_well",
    accentHex: "#47b0a3",
  },
  {
    name: "Gerbang Kota Betlehem",
    description: "Pintu gerbang tempat Boas memanggil sepuluh tua-tua kota untuk mengesahkan penebusan bagi Rut dan Naomi (Rut 4).",
    activity: "para tua-tua kota berunding dengan adil di pintu gerbang",
    statusLine: "Gerbang Betlehem — penebusan Boas bagi Rut dan Naomi",
    arch: "jerusalem_gate",
    accentHex: "#d9a74a",
  },
  {
    name: "Rumah Penyambutan Mefiboset",
    description: "Meja raja di Yerusalem tempat Raja Daud selalu mengundang Mefiboset makan sehidangan demi kesetiaan kepada Yonatan (2 Samuel 9).",
    activity: "menjamu keluarga sahabat lama dengan kasih setia raja",
    statusLine: "Meja Kerajaan Daud — kasih setia bagi Mefiboset",
    arch: "david_palace",
    accentHex: "#4c82d4",
  },
  {
    name: "Pelataran Nyanyian Miriam",
    description: "Pantai seberang Laut Merah tempat Nabiah Miriam dan para perempuan menabuh rebana menyanyikan kemenangan Tuhan (Keluaran 15).",
    activity: "rebana dan kidung syukur berkumandang di tepi pantai",
    statusLine: "Tepian Nyanyian Miriam — kidung pujian seberang Laut Merah",
    arch: "siloam_pool",
    accentHex: "#f4c44e",
  },
  {
    name: "Perpustakaan Hikmat Amsal",
    description: "Balai gulungan Amsal Salomo, Pengkhotbah, dan Mazmur untuk mendidik kaum muda berjalan dalam takut akan Tuhan (Amsal 1).",
    activity: "membaca amsal-amsal hikmat dan kebijaksanaan",
    statusLine: "Balai Amsal Salomo — permulaan hikmat adalah takut akan Tuhan",
    arch: "synagogue_capernaum",
    accentHex: "#8c5630",
  },
  {
    name: "Menara Doa Nabi Yesaya",
    description: "Ruang penglihatan di Bait Allah tempat Yesaya melihat kemuliaan Tuhan dan menjawab: 'Ini aku, utuslah aku!' (Yesaya 6).",
    activity: "bara api mezbah dan nyanyian 'Kudus, kudus, kuduslah Tuhan'",
    statusLine: "Ruang Penglihatan Yesaya — panggilan Sang Nabi",
    arch: "solomon_temple",
    accentHex: "#f4c44e",
  },
  {
    name: "Rumah Pertolongan Barzilai",
    description: "Rumah di Mahanaim milik Barzilai orang Gilead yang membawakan roti, tempat tidur, dan perbekalan bagi Raja Daud (2 Samuel 17).",
    activity: "menyiapkan perbekalan roti dan madu bagi rombongan raja",
    statusLine: "Rumah Barzilai di Mahanaim — kemurahan hati di masa sukar",
    arch: "galilee_house",
  },
  {
    name: "Rumah Dorotea / Dorkas di Yope",
    description: "Rumah Dorkas (Tabita) di Yope yang penuh pakaian dan jubah buatan tangannya bagi para janda dan orang miskin (Kisah 9).",
    activity: "menjahit jubah hangat penuh perbuatan baik bagi sesama",
    statusLine: "Rumah Tabita di Yope — pelayanan kasih bagi para janda",
    arch: "potter_workshop",
    accentHex: "#9370cf",
  },
  {
    name: "Rumah Filemon & Onesimus",
    description: "Rumah jemaat di Kolose tempat Rasul Paulus menulis surat agar Onesimus disambut kembali bukan sebagai hamba, melainkan saudara kekasih (Filemon 1).",
    activity: "menyambut saudara seiman dalam pengampunan Kristus",
    statusLine: "Rumah Filemon di Kolose — persaudaraan dan pengampunan",
    arch: "upper_room",
    accentHex: "#47b0a3",
  },
  {
    name: "Pulau & Gua Penglihatan Patmos",
    description: "Rumah batu tepi karang di Patmos tempat Rasul Yohanes menerima penglihatan Kitab Wahyu dan kemuliaan surga (Wahyu 1).",
    activity: "suara sangkakala kebenaran menggema di tepi pantai berbatu",
    statusLine: "Tepian Patmos — tempat penglihatan Kitab Wahyu",
    arch: "house_on_rock",
    accentHex: "#2f5696",
  },
  {
    name: "Bukit Zaitun Kapel Kenaikan",
    description: "Pelataran terbuka di puncak Bukit Zaitun tempat Yesus memberkati para murid dan terangkat ke surga (Kisah 1).",
    activity: "menengadah penuh sukacita menanti janji kedatangan-Nya",
    statusLine: "Bukit Zaitun — berkat dan amanat agung bagi para murid",
    arch: "magi_observatory",
  },
  {
    name: "Pelataran Roti & Lima Ikan",
    description: "Bukit hijau di Betsaida tempat lima roti jelai dan dua ikan diberkati Yesus hingga mengenyangkan lima ribu orang (Yohanes 6).",
    activity: "mengumpulkan dua belas bakul penuh potongan roti berkat",
    statusLine: "Bukit Betsaida — mukjizat lima roti dan dua ikan",
    arch: "olive_press",
    accentHex: "#4c82d4",
  },
  {
    name: "Rumah Yairus Pemimpin Sinagoga",
    description: "Rumah di Kapernaum tempat Yesus memegang tangan anak perempuan Yairus dan membangkitkannya (Markus 5).",
    activity: "pengharapan dan sukacita kembali memenuhi rumah Yairus",
    statusLine: "Rumah Yairus — jangan takut, percaya saja!",
    arch: "synagogue_capernaum",
    accentHex: "#d9a74a",
  },
  {
    name: "Gerbang Kota Nain",
    description: "Gerbang batu di kaki Bukit More tempat Yesus tergerak oleh belas kasihan menghidupkan kembali anak tunggal seorang janda (Lukas 7).",
    activity: "tangis berubah menjadi sorak memuji Tuhan di gerbang kota",
    statusLine: "Gerbang Kota Nain — belas kasihan Yesus membawa kehidupan",
    arch: "jerusalem_gate",
    accentHex: "#be3438",
  },
  {
    name: "Rumah Penggilingan Zaitun Tekoa",
    description: "Rumah gembala dan pemetik buah ara hutan Nabi Amos di Tekoa yang menyuarakan keadilan seperti air yang terus mengalir (Amos 5).",
    activity: "merawat pohon ara hutan dan menyuarakan keadilan",
    statusLine: "Rumah Nabi Amos di Tekoa — biarlah keadilan bergulung seperti air",
    arch: "house_on_rock",
    accentHex: "#8c5630",
  },
  {
    name: "Taman Pohon Ara Natanael",
    description: "Taman teduh dengan pohon ara tempat Natanael berdoa sebelum dipanggil Filipus menjumpai Yesus (Yohanes 1).",
    activity: "berteduh di bawah pohon ara dalam doa dan kejujuran hati",
    statusLine: "Pohon Ara Natanael — Israel sejati yang tiada kepalsuan",
    arch: "eden_garden",
  },
  {
    name: "Rumah Simeon & Hana di Bait Suci",
    description: "Serambi doa tempat Simeon tua dan Nabiah Hana berpuasa serta memuji Allah saat bayi Yesus diserahkan (Lukas 2).",
    activity: "menyambut Terang bagi segala bangsa di serambi Bait Allah",
    statusLine: "Serambi Simeon & Hana — penantian Sang Juruselamat",
    arch: "solomon_temple",
    accentHex: "#fcfaf5",
  },
  {
    name: "Kandang Domba Para Gembala",
    description: "Kandang batu di padang Efrata tempat malaikat menyanyikan 'Kemuliaan bagi Allah di tempat yang mahatinggi' kepada para gembala (Lukas 2).",
    activity: "para gembala bersukacita mendengar kidung bala tentara surga",
    statusLine: "Padang Efrata — tempat para gembala menerima kabar Natal",
    arch: "bethlehem_stable",
  },
  {
    name: "Rumah Zakharia & Elisabet",
    description: "Rumah keluarga imam di pegunungan Yehuda tempat lahirnya Yohanes Pembaptis dan kidung pujian Zakharia (Lukas 1).",
    activity: "kidung pujian Benediktus menggema di rumah pegunungan Yehuda",
    statusLine: "Pegunungan Yehuda — rumah Imam Zakharia dan Elisabet",
    arch: "upper_room",
    accentHex: "#58ad52",
  },
  {
    name: "Taman Paskah Galilea",
    description: "Tempat perjamuan pagi di pantai Tiberias tempat Yesus memulihkan Petrus tiga kali dengan pertanyaan 'Apakah engkau mengasihi Aku?' (Yohanes 21).",
    activity: "api arang menyala hangat dengan roti dan ikan di tepi danau",
    statusLine: "Pantai Tiberias — pemulihan kasih bagi Simon Petrus",
    arch: "carmel_altar",
  },
  {
    name: "Menara Kebenaran Pergamus",
    description: "Tempat kesaksian jemaat Pergamus yang berpegang teguh pada nama Tuhan serta dijanjikan manna tersembunyi dan batu putih (Wahyu 2).",
    activity: "menjaga kesaksian iman di tengah kota berbukit",
    statusLine: "Jemaat Pergamus — manna tersembunyi dan batu putih",
    arch: "vineyard_watchtower",
  },
  {
    name: "Pelataran Jemaat Tiatira",
    description: "Rumah persekutuan pengrajin tembaga dan kain di Tiatira yang dipuji karena kasih, iman, pelayanan, dan ketekunan (Wahyu 2).",
    activity: "melayani dengan kasih yang makin bertambah-tambah",
    statusLine: "Jemaat Tiatira — ketekunan dalam pelayanan kasih",
    arch: "potter_workshop",
    accentHex: "#4c82d4",
  },
  {
    name: "Pelataran Jemaat Sardis",
    description: "Menara jaga jemaat Sardis yang dipanggil untuk berjaga-jaga dan menguatkan apa yang masih tinggal (Wahyu 3).",
    activity: "menyalakan pelita agar jemaat senantiasa berjaga-jaga",
    statusLine: "Jemaat Sardis — panggilan untuk bangun dan berjaga-jaga",
    arch: "jericho_citadel",
  },
  {
    name: "Rumah Persekutuan Laodikia",
    description: "Ruang pintu hati tempat Yesus berdiri di muka pintu dan mengetuk agar siapa yang membuka pintu boleh makan bersama-Nya (Wahyu 3).",
    activity: "pintu kayu terbuka menyambut Raja Damai masuk bersantap",
    statusLine: "Jemaat Laodikia — Aku berdiri di muka pintu dan mengetuk",
    arch: "galilee_house",
  },
];

export const BIBLICAL_PROP_LABEL_BY_ID: Record<string, string> = {
  "prop-central-pond": "Kolam Air Hidup",
  "prop-stop-clocktower": "Perhentian Gerbang Daud",
  "prop-stop-bookshop": "Perhentian Gulungan Nazaret",
  "prop-stop-bakery": "Perhentian Rumah Roti Betlehem",
  "prop-grid-sign-quarry": "Jalan Tambang Timna",
  "prop-e2557a71": "Pelataran Bintang Majus",
  "prop-2bab9b6c": "Padang Susu & Madu",
  "prop-b9885870": "Jalan Bukit Sion",
  "prop-1a1450e4": "Bangku Taman Peringatan",
  "prop-001b04b7": "Pelataran Kecapi & Mazmur",
  "prop-24fbeb7a": "Jalan Gerbang Timur",
  "prop-5b493777": "Perhentian Tangga Betel",
  "prop-e7a21ebd": "Bukit Betel & Pelataran",
  "prop-91a6c182": "Kota Perlindungan Sekhem",
  "prop-a1c10e98": "Gerbang Kota Perlindungan",
  "prop-9fee8ecb": "Perhentian Menara Babel",
  "prop-64333a60": "Perhentian Sinear",
  "prop-ce5b8a0e": "Tanjung Pelayaran Yope",
  "prop-727f867b": "Bangku Pantai Galilea",
  "prop-91c67651": "Pelataran Tugu Gilgal",
  "prop-b595b44a": "Pelataran Dua Belas Batu",
  "prop-6639a268": "Bukit Hermon Bersalju",
  "prop-8a277b4b": "Balai Gulungan Kitab Berea",
  "prop-722b7df1": "Bangku Bacaan Taurat",
  "prop-c8d86ffb": "Jalan Bukit Hermon & Betania",
  "prop-93af30b4": "Bangku Kebun Delima En-Gedi",
  "prop-9a894263": "Taman En-Gedi",
  "prop-33da0fdd": "Jalan Gerbang Efraim",
  "prop-c602751a": "Bangku Serambi",
  "prop-c52044a1": "Bangku Taman En-Gedi",
  "prop-190474cc": "Kota Kudus Yerusalem Baru",
  "prop-a56b7c06": "Gerbang Mutiara Yerusalem Baru",
  "prop-c04ba725": "Pelataran Yerusalem Baru",
  "prop-83229dc7": "Menara Pandang Kota Kudus",
  "prop-37bf0e75": "Menara Pandang Yerusalem Baru",
  "prop-18a8d191": "Pelataran Dua Belas Gerbang",
  "prop-67bc71d7": "Bangku Sungai Kehidupan",
  "prop-8a702613": "Bangku Gerbang Mutiara",
  "prop-14806c89": "Bangku Peziarah Sion",
  "prop-18958121": "Balai Utusan Antiokhia",
  "prop-ff1c173f": "Bangku Pelataran Harpa",
  "prop-b51dad11": "Bangku Pelataran Damai",
  "prop-quarry-garden-bench-1": "Bangku Taman Getsemani",
  "prop-quarry-garden-bench-2": "Bangku Pohon Zaitun",
  "prop-quarry-garden-sign": "Taman Getsemani & Zaitun",
  "prop-nw-waterfall-bench": "Bangku Air Terjun Yordan",
};

export const NON_BIBLICAL_CREATION_IDS: ReadonlySet<string> = new Set([
  // Non-biblical seed vehicles/animals
  "seed-school-bus",
  "seed-meadow-pup",
  "seed-pond-duck",
  // Modern vehicles, aircraft, watercraft & transit
  "c-mvnengyt-a5d341", // Pika Jet Skyliner
  "c-mvnlor0y-0ebcf9", // F-4 Phantom Jet
  "c-mvobfiiw-3fb48e", // Sweet Swirl Ice Cream Van
  "comp-4bcf04f9", // Hearthstone Sourdough & Honey Van
  "comp-f2ce5ebd", // GYG Fiesta Burrito Express Van
  "comp-quarry-dump-truck", // Borealis Heavy Haul Dump Truck
  "comp-firehouse-pumper", // Beacon Hill Pumper Engine
  "comp-3227ab04", // Orbital & Cloud Campus Shuttle
  "c-mvpvsf0l-5d0a39", // Waratah Train & Melbourne Tram
  "c-mvpwcdki-59c778", // Victorian Steam Calliope Wagon
  "c-mvr546zk-3666c0", // Audi RS7 Sportback
  "c-mwaok7ag-3e1974", // Whale Jump Kite Surfer
  // Sci-fi, fantasy, monsters, witches, pop-culture & modern creatures
  "c-mvmvo1vh-47fbad", // Emerald Sky Drake
  "c-mvng01tx-c070df", // Rhino Bubble Bath
  "c-mvofq9cw-f479a6", // Whimsical Stepping Foot
  "c-mvofu6xi-9656b7", // Banana Hammock Lounger
  "c-mvogm9ja-6cd891", // Aegis Perimeter Titan
  "c-mvox134r-8c9d50", // Giant Caveman Drum Circle
  "c-mvpt4bbz-d3f987", // Baba Yaga Clockwork Teahouse
  "c-mvpu01ej-582b92", // Tardigrade Cosmonaut Cushion
  "c-mvpzuw7i-a4b1e3", // Ominous Emotion-Shifting Fog Cloud
  "c-mvqyf61a-23b1c2", // Extravagant Bet-Winner's Lunch
  "c-mvsqihne-bc9121", // Furtive Town Bigfoot
  "c-mvt1dwdk-28b824", // Retro High-Top Sneakers
  "c-mvu485t1-cec0f9", // B-Boy Breakdance Automaton
  "c-mvxpgcv3-5d7feb", // Escaped Silverback Gorilla
  "c-mw9tr0at-5785ad", // Cybertronian Fusion Titan
  "c-mw9vnwar-96a1e3", // Starlight Unicorn Trio
  "c-mw9vunbh-223f1c", // Atomic Fire Kaiju
  "c-mwb9af3u-3fc4c5", // Giant White Cat
  "c-mwca029g-6566fc", // Floating Sky Pool
  // Arcade games, gambling, PC, modern monuments & non-biblical props
  "c-mvolsq8o-c1a835", // Rickenbacker Rock Monument
  "c-mvoogwn8-0f4801", // Colossal Block Letter L
  "c-mvormrg7-af85ff", // Turquoise Ocean Reef Cove (modern lighthouse)
  "c-mvpr2wej-527bb5", // Park Tic-Tac-Toe Table
  "c-mvpr33zh-1e12a8", // Park Tic-Tac-Toe Table
  "c-mvpriy57-94e13e", // Giant Walk-On Floor Piano
  "c-mvprp46s-769290", // Gopher Garden Whack-A-Mole
  "c-mvprvheg-43f2f4", // Connect Four Plaza Table
  "c-mvps0ku1-fa8427", // Rune Lights-Out Shrine
  "c-mvpsk10d-fcaccb", // Simon Memory Synth Pedestal
  "c-mvpsxzhj-e65089", // Crimson Jackpot Slot Automaton
  "c-mvpta5s1-a5d90d", // Chiptune Step Sequencer
  "c-mvptms3d-065d91", // Festival Fireworks Battery
  "c-mvptvyif-00348d", // Clockwork Marble Coaster Spire
  "c-mvpuc4zc-12a084", // 1984 Retro Desktop PC
  "c-mvpvyibm-333aaf", // Crimson Origami Crane Monument
  "c-mvr59a47-24e6f5", // Designer Glass Table
  "c-mvs0l283-bf0c7c", // Clockwork Bench-Press Automaton
  "c-mwaiabwz-49f1ed", // Illuminated Letter A
]);

const BIBLICAL_NATURE_LANDMARK_BY_ID: Record<
  string,
  { name: string; description: string; statusLine: string; activity: string }
> = {
  "c-mvn0lbb4-74136e": {
    name: "Air Terjun Lembah Yordan",
    description:
      "Air terjun jernih di lereng batu karang yang mengalir menyegarkan Lembah Sungai Yordan.",
    statusLine: "Air Terjun Lembah Yordan — aliran air kehidupan di tepi barat laut",
    activity: "mengalirkan air jernih menuruni tebing batu menuju Sungai Yordan",
  },
  "c-mvo96y3f-96e304": {
    name: "Tepian Laut Galilea",
    description:
      "Tanjung batu tenang di tepi Danau Galilea tempat Yesus mengajar dari atas perahu dan menenangkan angin ribut.",
    statusLine: "Tepian Laut Galilea — perairan tenang tempat para rasul dipanggil",
    activity: "menatap perairan Danau Galilea yang damai",
  },
  "c-mwafobip-90526d": {
    name: "Oase Pohon Korma Elim",
    description:
      "Oase teduh dengan pohon-pohon korma dan dua belas mata air tempat bangsa Israel berkemah di padang gurun (Keluaran 15:27).",
    statusLine: "Oase Elim — tempat perhentian teduh dengan pohon korma dan mata air",
    activity: "memberi keteduhan bagi para musafir di bawah pohon korma",
  },
};

const FLOATING_BIBLICAL_SKY_IDS = new Set([
  "c-mvph6w9f-72ba8d",
  "c-mvpybmri-bfab4d",
  "c-mvsrthgc-5fc49b",
]);

const GROUNDED_ARK_ID = "c-mvsztlk1-1907d0";

export const BIBLICAL_MARKER = "biblical_story_building_v1";

export function applyBiblicalBuildingsToWorld(state: {
  creations: WorldCreation[];
  props: WorldProp[];
  paths?: { id: string }[];
}): boolean {
  let changed = false;

  // 1. Remove all non-Biblical creations (vehicles, jets, monsters, games, pop-culture)
  const keptCreations = state.creations.filter((c) => {
    if (NON_BIBLICAL_CREATION_IDS.has(c.id)) return false;
    if (c.companionOfId && NON_BIBLICAL_CREATION_IDS.has(c.companionOfId)) return false;
    if (c.isCompanion || c.id.startsWith("comp-")) return false;
    return true;
  });
  if (keptCreations.length !== state.creations.length) {
    state.creations.splice(0, state.creations.length, ...keptCreations);
    changed = true;
  }

  if (Array.isArray(state.paths)) {
    const keptPaths = state.paths.filter((p) => {
      for (const remId of NON_BIBLICAL_CREATION_IDS) {
        if (p.id === `spur-${remId}` || p.id === `footpath-${remId}` || p.id.endsWith(remId)) {
          return false;
        }
      }
      if (p.id.includes("comp-")) return false;
      return true;
    });
    if (keptPaths.length !== state.paths.length) {
      state.paths.splice(0, state.paths.length, ...keptPaths);
      changed = true;
    }
  }

  // 2. Ensure Noah's Ark is a grounded, enterable building landmark
  for (const c of state.creations) {
    if (c.id === GROUNDED_ARK_ID) {
      if (c.category !== "building" || c.behavior?.type !== "landmark") {
        const entry = BIBLICAL_BUILDING_BY_ID[c.id];
        c.category = "building";
        if (c.blueprint) c.blueprint.category = "building";
        c.behavior = {
          type: "landmark",
          facingYaw: typeof c.yaw === "number" ? c.yaw : 0,
          activity: entry?.activity || "merpati putih mengepak di atas bahtera",
          statusLine: entry?.statusLine || "Bahtera Nuh — lambang penyelamatan dan perjanjian pelangi",
        };
        changed = true;
      }
    }

    const natureSpec = BIBLICAL_NATURE_LANDMARK_BY_ID[c.id];
    if (natureSpec && c.name !== natureSpec.name) {
      c.name = natureSpec.name;
      c.description = natureSpec.description;
      if (c.blueprint) {
        c.blueprint.name = natureSpec.name;
        c.blueprint.description = natureSpec.description;
      }
      if (c.behavior?.type === "landmark") {
        c.behavior = {
          ...c.behavior,
          activity: natureSpec.activity,
          statusLine: natureSpec.statusLine,
        };
      }
      changed = true;
    }
  }

  let poolCursor = 0;

  for (const c of state.creations) {
    const isTargetBuilding =
      c.category === "building" ||
      FLOATING_BIBLICAL_SKY_IDS.has(c.id) ||
      c.id === GROUNDED_ARK_ID;
    if (!isTargetBuilding) continue;

    const alreadyTransformed = c.creatorPrompt === BIBLICAL_MARKER;
    if (alreadyTransformed) continue;

    let entry = BIBLICAL_BUILDING_BY_ID[c.id];
    if (!entry) {
      entry = BIBLICAL_BUILDING_POOL[poolCursor % BIBLICAL_BUILDING_POOL.length];
      poolCursor += 1;
    }

    const origFootprintX = Number(c.blueprint?.stats?.footprintX ?? 18);
    const origFootprintZ = Number(c.blueprint?.stats?.footprintZ ?? 18);
    const bp = buildBiblicalBlueprintFromSpec(
      entry,
      origFootprintX,
      origFootprintZ,
      c.scaleClass,
      c.category,
      c.blueprint?.liveFeed,
    );

    c.name = entry.name;
    c.description = entry.description;
    c.creatorPrompt = BIBLICAL_MARKER;
    c.blueprint = bp;

    if (c.behavior?.type === "landmark") {
      c.behavior = {
        ...c.behavior,
        activity: entry.activity,
        statusLine: entry.statusLine,
      };
    } else if (c.behavior?.type === "fly_circle") {
      c.behavior = {
        ...c.behavior,
        statusLine: entry.statusLine,
      };
    }

    changed = true;
  }

  for (const p of state.props) {
    if (p.kind === "bus_stop") {
      p.kind = "signpost";
      changed = true;
    }
    const mappedLabel = BIBLICAL_PROP_LABEL_BY_ID[p.id];
    if (mappedLabel && p.label !== mappedLabel) {
      p.label = mappedLabel;
      changed = true;
    }
  }

  return changed;
}
