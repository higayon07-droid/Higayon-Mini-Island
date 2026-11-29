import nodeCrypto from "node:crypto";
import fs from "node:fs";
import fsPromises from "node:fs/promises";
import path from "node:path";
import { sanitizePlainText } from "./security";
import type {
  MultiplayerAppearance,
  PinMemberRecord,
  PinRoomSummary,
  WorldCreation,
} from "./types";

export const PUBLIC_ROOM_PIN = "PUBLIC";
const PIN_RE = /^[A-Z0-9]{4,8}$/;
const MAX_ROOMS = 600;
const MAX_CREATIONS_PER_ROOM = 30;
const MAX_MEMBERS_PER_ROOM = 40;

export interface PinCreatorBuildRecord {
  creationId: string;
  cookieId: string;
  dayKey: string;
  createdAt: number;
}

export interface PersistedPinRoom {
  pin: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  version: number;
  hostVisitorId: string;
  customCreations: WorldCreation[];
  creatorBuilds: PinCreatorBuildRecord[];
  members: Record<string, PinMemberRecord>;
}

interface PersistedPinsFile {
  version: number;
  rooms: PersistedPinRoom[];
}

export function normalizeRoomPin(raw: unknown): string {
  if (typeof raw !== "string") return PUBLIC_ROOM_PIN;
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!cleaned || cleaned === PUBLIC_ROOM_PIN) return PUBLIC_ROOM_PIN;
  return PIN_RE.test(cleaned) ? cleaned : PUBLIC_ROOM_PIN;
}

export function isValidCustomPin(raw: unknown): raw is string {
  if (typeof raw !== "string") return false;
  const cleaned = raw.trim().toUpperCase();
  return cleaned !== PUBLIC_ROOM_PIN && PIN_RE.test(cleaned);
}

function sanitizeMemberAppearance(raw: unknown): Partial<MultiplayerAppearance> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const src = raw as Record<string, unknown>;
  const keys: (keyof MultiplayerAppearance)[] = [
    "skin",
    "hairStyle",
    "hairColor",
    "hatStyle",
    "hatColor",
    "eyeStyle",
    "accessory",
    "accessoryColor",
    "topStyle",
    "topColor",
    "bottomStyle",
    "bottomColor",
    "shoeColor",
  ];
  const out: Partial<MultiplayerAppearance> = {};
  for (const k of keys) {
    if (typeof src[k] === "string") {
      const cleaned = sanitizePlainText(src[k], 24, true);
      if (cleaned) out[k] = cleaned;
    }
  }
  return out;
}

export class PinStore {
  private persistPath: string;
  private rooms = new Map<string, PersistedPinRoom>();
  private writeQueue: Promise<void> = Promise.resolve();

  constructor(persistPath?: string) {
    this.persistPath =
      persistPath ||
      process.env.PIN_STATE_PATH ||
      path.resolve(process.cwd(), "src", "data", ".higayon-pins.json");
    this.loadFromDisk();
  }

  private loadFromDisk(): void {
    try {
      if (!fs.existsSync(this.persistPath)) return;
      const raw = JSON.parse(fs.readFileSync(this.persistPath, "utf8")) as Partial<PersistedPinsFile>;
      if (!Array.isArray(raw.rooms)) return;
      for (const item of raw.rooms) {
        if (!item || typeof item.pin !== "string" || !isValidCustomPin(item.pin)) continue;
        const pin = item.pin.toUpperCase();
        const customCreations = Array.isArray(item.customCreations)
          ? item.customCreations.slice(0, MAX_CREATIONS_PER_ROOM).map((c) => ({
              ...c,
              roomPin: pin,
            }))
          : [];
        const creatorBuilds = Array.isArray(item.creatorBuilds) ? item.creatorBuilds : [];
        const members =
          item.members && typeof item.members === "object" && !Array.isArray(item.members)
            ? item.members
            : {};
        this.rooms.set(pin, {
          pin,
          name: sanitizePlainText(item.name, 48, true) || `Ruang Higayon #${pin}`,
          createdAt: Number(item.createdAt) || Date.now(),
          updatedAt: Number(item.updatedAt) || Date.now(),
          version: Number(item.version) || 1,
          hostVisitorId: sanitizePlainText(item.hostVisitorId, 64, true),
          customCreations,
          creatorBuilds,
          members,
        });
      }
    } catch {
      // Keep clean empty map if persisted file is absent or corrupt
    }
  }

  private persistNow(): Promise<void> {
    const snapshot: PersistedPinsFile = {
      version: 1,
      rooms: Array.from(this.rooms.values()),
    };
    const nextWrite = this.writeQueue.then(async () => {
      try {
        const dir = path.dirname(this.persistPath);
        await fsPromises.mkdir(dir, { recursive: true });
        const tmp = `${this.persistPath}.${process.pid}.${Date.now()}.tmp`;
        await fsPromises.writeFile(tmp, JSON.stringify(snapshot), "utf8");
        await fsPromises.rename(tmp, this.persistPath);
      } catch {
        // Non-fatal in ephemeral environments; in-memory state stays intact
      }
    });
    this.writeQueue = nextWrite.catch(() => {});
    return nextWrite;
  }

  private evictIfFull(): void {
    if (this.rooms.size < MAX_ROOMS) return;
    let oldestPin: string | null = null;
    let oldestTs = Infinity;
    for (const [pin, room] of this.rooms.entries()) {
      if (room.customCreations.length === 0 && room.updatedAt < oldestTs) {
        oldestTs = room.updatedAt;
        oldestPin = pin;
      }
    }
    if (!oldestPin) {
      for (const [pin, room] of this.rooms.entries()) {
        if (room.updatedAt < oldestTs) {
          oldestTs = room.updatedAt;
          oldestPin = pin;
        }
      }
    }
    if (oldestPin) {
      this.rooms.delete(oldestPin);
    }
  }

  private generateUniquePin(): string {
    for (let i = 0; i < 64; i++) {
      const candidate = String(nodeCrypto.randomInt(100_000, 1_000_000));
      if (!this.rooms.has(candidate)) {
        return candidate;
      }
    }
    // High-entropy fallback if numeric space gets dense
    for (let i = 0; i < 64; i++) {
      const candidate = nodeCrypto.randomBytes(4).toString("hex").toUpperCase().slice(0, 6);
      if (isValidCustomPin(candidate) && !this.rooms.has(candidate)) {
        return candidate;
      }
    }
    return String(nodeCrypto.randomInt(100_000, 1_000_000));
  }

  public getRoom(rawPin: unknown): PersistedPinRoom | null {
    const pin = normalizeRoomPin(rawPin);
    if (pin === PUBLIC_ROOM_PIN) return null;
    return this.rooms.get(pin) ?? null;
  }

  public hasRoom(rawPin: unknown): boolean {
    return this.getRoom(rawPin) !== null;
  }

  public summarizeRoom(room: PersistedPinRoom): PinRoomSummary {
    return {
      pin: room.pin,
      name: room.name,
      createdAt: room.createdAt,
      updatedAt: room.updatedAt,
      creationCount: room.customCreations.length,
      memberCount: Object.keys(room.members).length,
    };
  }

  public async createRoom(input: {
    name?: string;
    requestedPin?: string;
    hostVisitorId: string;
    hostName?: string;
    appearance?: unknown;
  }): Promise<{ ok: true; room: PersistedPinRoom } | { ok: false; error: string }> {
    const now = Date.now();
    let pin = "";
    if (typeof input.requestedPin === "string" && input.requestedPin.trim()) {
      const cleaned = input.requestedPin.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (!isValidCustomPin(cleaned)) {
        return { ok: false, error: "PIN harus terdiri dari 4–8 huruf atau angka (A-Z, 0-9)." };
      }
      if (this.rooms.has(cleaned)) {
        return { ok: false, error: `PIN ${cleaned} sudah digunakan — coba PIN lain atau buat otomatis.` };
      }
      pin = cleaned;
    } else {
      pin = this.generateUniquePin();
    }

    this.evictIfFull();

    const cleanRoomName = sanitizePlainText(input.name, 48, true) || `Ruang Higayon #${pin}`;
    const cleanHostName = sanitizePlainText(input.hostName, 24, true) || "Peziarah";
    const memberKey = sanitizePlainText(input.hostVisitorId, 64, true) || `v-${now.toString(36)}`;

    const room: PersistedPinRoom = {
      pin,
      name: cleanRoomName,
      createdAt: now,
      updatedAt: now,
      version: 1,
      hostVisitorId: memberKey,
      customCreations: [],
      creatorBuilds: [],
      members: {
        [memberKey]: {
          visitorId: memberKey,
          name: cleanHostName,
          appearance: sanitizeMemberAppearance(input.appearance),
          lastSeenAt: now,
        },
      },
    };

    this.rooms.set(pin, room);
    await this.persistNow();
    return { ok: true, room };
  }

  public async joinOrEnsureRoom(input: {
    pin: string;
    visitorId: string;
    playerName?: string;
    appearance?: unknown;
    allowCreateIfMissing?: boolean;
    fallbackName?: string;
  }): Promise<PersistedPinRoom | null> {
    const pin = normalizeRoomPin(input.pin);
    if (pin === PUBLIC_ROOM_PIN) return null;

    const now = Date.now();
    let room = this.rooms.get(pin) ?? null;
    if (!room) {
      if (!input.allowCreateIfMissing) return null;
      this.evictIfFull();
      room = {
        pin,
        name: sanitizePlainText(input.fallbackName, 48, true) || `Ruang Higayon #${pin}`,
        createdAt: now,
        updatedAt: now,
        version: 1,
        hostVisitorId: sanitizePlainText(input.visitorId, 64, true) || `v-${now.toString(36)}`,
        customCreations: [],
        creatorBuilds: [],
        members: {},
      };
      this.rooms.set(pin, room);
    }

    const memberKey = sanitizePlainText(input.visitorId, 64, true);
    if (memberKey) {
      const existingMember = room.members[memberKey];
      const memberKeys = Object.keys(room.members);
      if (!existingMember && memberKeys.length >= MAX_MEMBERS_PER_ROOM) {
        let oldestKey = memberKeys[0];
        let oldestSeen = Infinity;
        for (const k of memberKeys) {
          if (room.members[k].lastSeenAt < oldestSeen) {
            oldestSeen = room.members[k].lastSeenAt;
            oldestKey = k;
          }
        }
        if (oldestKey) delete room.members[oldestKey];
      }
      const nextApp = sanitizeMemberAppearance(input.appearance);
      room.members[memberKey] = {
        visitorId: memberKey,
        name:
          sanitizePlainText(input.playerName, 24, true) ||
          existingMember?.name ||
          "Peziarah",
        appearance:
          Object.keys(nextApp).length > 0 ? nextApp : (existingMember?.appearance ?? {}),
        lastSeenAt: now,
      };
    }

    room.updatedAt = now;
    await this.persistNow();
    return room;
  }

  public async recordCreation(
    rawPin: string,
    creation: WorldCreation,
    cookieId: string,
    dayKey: string,
  ): Promise<{ ok: true; room: PersistedPinRoom } | { ok: false; error: string }> {
    const pin = normalizeRoomPin(rawPin);
    if (pin === PUBLIC_ROOM_PIN) {
      return { ok: false, error: "Invalid PIN room." };
    }
    const room = this.rooms.get(pin);
    if (!room) {
      return { ok: false, error: `PIN ${pin} tidak ditemukan.` };
    }
    const existingIdx = room.customCreations.findIndex((c) => c.id === creation.id);
    const tagged: WorldCreation = { ...creation, roomPin: pin };
    if (existingIdx >= 0) {
      room.customCreations[existingIdx] = tagged;
    } else {
      if (room.customCreations.length >= MAX_CREATIONS_PER_ROOM) {
        return {
          ok: false,
          error: `Ruang PIN ${pin} sudah mencapai batas ${MAX_CREATIONS_PER_ROOM} karya tersimpan.`,
        };
      }
      room.customCreations.push(tagged);
    }

    if (cookieId) {
      room.creatorBuilds.push({
        creationId: tagged.id,
        cookieId,
        dayKey,
        createdAt: Date.now(),
      });
    }
    room.version += 1;
    room.updatedAt = Date.now();
    await this.persistNow();
    return { ok: true, room };
  }

  public async mergeRestoredCreations(
    rawPin: string,
    creations: WorldCreation[],
  ): Promise<{ addedCount: number; room: PersistedPinRoom | null }> {
    const pin = normalizeRoomPin(rawPin);
    if (pin === PUBLIC_ROOM_PIN) return { addedCount: 0, room: null };
    const room = this.rooms.get(pin);
    if (!room) return { addedCount: 0, room: null };

    const existingIds = new Set(room.customCreations.map((c) => c.id));
    let addedCount = 0;
    for (const c of creations) {
      if (!c || typeof c.id !== "string" || existingIds.has(c.id)) continue;
      if (room.customCreations.length >= MAX_CREATIONS_PER_ROOM) break;
      room.customCreations.push({ ...c, roomPin: pin });
      existingIds.add(c.id);
      addedCount += 1;
    }

    if (addedCount > 0) {
      room.version += 1;
      room.updatedAt = Date.now();
      await this.persistNow();
    }
    return { addedCount, room };
  }

  public lookupLatestMemberCreation(rawPin: string, cookieId: string): string | null {
    if (!cookieId) return null;
    const room = this.getRoom(rawPin);
    if (!room) return null;
    for (let i = room.creatorBuilds.length - 1; i >= 0; i--) {
      if (room.creatorBuilds[i].cookieId === cookieId) {
        return room.creatorBuilds[i].creationId;
      }
    }
    return null;
  }

  public getRoomCreationCount(rawPin: string): number {
    const room = this.getRoom(rawPin);
    return room ? room.customCreations.length : 0;
  }
}
