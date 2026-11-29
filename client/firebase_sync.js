// Cross-device cloud persistence via Firebase Authentication (Google Sign-In) & Firestore.
// Stores user avatar profile (`/users/{uid}`) and user-built voxel creations (`/world_creations/{id}`)
// strictly matching `/firestore.rules` (native maps, serverTimestamp, no undefined fields, no nested arrays).

import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
} from "firebase/auth";
import {
  getFirestore,
  collection,
  doc,
  getDocFromServer,
  getDoc,
  getDocs,
  setDoc,
  query,
  where,
  onSnapshot,
  serverTimestamp,
  limit,
} from "firebase/firestore";
import firebaseConfig from "../firebase-applet-config.json";

export const OperationType = Object.freeze({
  CREATE: "create",
  UPDATE: "update",
  DELETE: "delete",
  LIST: "list",
  GET: "get",
  WRITE: "write",
});

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

let currentUser = null;
let unsubPublic = null;
let unsubMine = null;
const publicCache = new Map();
const privateCache = new Map();
let cachedCloudAvatar = {};
let cachedCloudActivePin = "";
let callbacks = {
  onAuthChange: null,
  onSyncedCreations: null,
  onSyncedAvatar: null,
  onSyncedActivePin: null,
  onSyncError: null,
};

function handleFirestoreError(error, operationType, path) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: auth.currentUser?.uid || null,
      email: auth.currentUser?.email || null,
      emailVerified: Boolean(auth.currentUser?.emailVerified),
      providerCount: auth.currentUser?.providerData?.length || 0,
    },
  };
  console.error("Firestore Error:", JSON.stringify(errInfo));
  callbacks.onSyncError?.(error, operationType, path);
  return errInfo;
}

// Firestore rejects nested arrays (`[[x, z], ...]`) and `undefined` values.
// Convert nested arrays inside `blueprint` / `behavior` into `{ __fsPair: [...] }` objects transparently.
function encodeFirestoreValue(val, inArray = false) {
  if (val === undefined) return undefined;
  if (val === null) return null;
  if (typeof val === "number") return Number.isFinite(val) ? val : 0;
  if (typeof val === "boolean" || typeof val === "string") return val;
  if (Array.isArray(val)) {
    const mapped = val
      .map((item) => encodeFirestoreValue(item, true))
      .filter((item) => item !== undefined);
    if (inArray) {
      return { __fsPair: mapped };
    }
    return mapped;
  }
  if (typeof val === "object") {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      const cleaned = encodeFirestoreValue(v, false);
      if (cleaned !== undefined) {
        out[k] = cleaned;
      }
    }
    return out;
  }
  return undefined;
}

function decodeFirestoreValue(val) {
  if (val === null || val === undefined) return val;
  if (Array.isArray(val)) {
    return val.map((item) => decodeFirestoreValue(item));
  }
  if (typeof val === "object") {
    if (Array.isArray(val.__fsPair)) {
      return val.__fsPair.map((item) => decodeFirestoreValue(item));
    }
    if (typeof val.toMillis === "function") {
      return val.toMillis();
    }
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      out[k] = decodeFirestoreValue(v);
    }
    return out;
  }
  return val;
}

const VALID_CATEGORIES = new Set(["building", "prop", "creature", "vehicle", "watercraft", "aircraft"]);
const VALID_SCALES = new Set(["tiny", "small", "medium", "large", "colossal"]);

function sanitizeDocId(rawId) {
  const cleaned = String(rawId || "")
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, "-")
    .slice(0, 64);
  if (cleaned.length >= 3) return cleaned;
  return `cr-${Date.now().toString(36)}`;
}

function sanitizeAvatarMap(appearance) {
  const src = appearance && typeof appearance === "object" ? appearance : {};
  const allowed = [
    "name",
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
  const out = {};
  for (const k of allowed) {
    if (typeof src[k] === "string") {
      out[k] = src[k].slice(0, 48);
    }
  }
  return out;
}

function sanitizeBlueprintForFirestore(blueprint) {
  const bp = blueprint && typeof blueprint === "object" ? blueprint : {};
  const allowedKeys = [
    "version",
    "name",
    "description",
    "category",
    "scaleClass",
    "palette",
    "ops",
    "parts",
    "liveFeed",
    "interaction",
    "stats",
  ];
  const out = {};
  for (const k of allowedKeys) {
    if (bp[k] !== undefined) {
      const encoded = encodeFirestoreValue(bp[k], false);
      if (encoded !== undefined) out[k] = encoded;
    }
  }
  if (!out.palette || typeof out.palette !== "object") out.palette = {};
  if (!Array.isArray(out.ops)) out.ops = [];
  return out;
}

function sanitizeBehaviorForFirestore(behavior) {
  const beh = behavior && typeof behavior === "object" ? behavior : { type: "landmark" };
  const encoded = encodeFirestoreValue(beh, false);
  const out = encoded && typeof encoded === "object" ? encoded : { type: "landmark" };
  // Enforce <= 16 keys per firestore.rules
  const keys = Object.keys(out);
  if (keys.length > 16) {
    const trimmed = {};
    for (const k of keys.slice(0, 16)) trimmed[k] = out[k];
    return trimmed;
  }
  return out;
}

function emitMergedCreations() {
  const merged = new Map();
  for (const [id, c] of publicCache.entries()) {
    merged.set(id, c);
  }
  for (const [id, c] of privateCache.entries()) {
    merged.set(id, c);
  }
  callbacks.onSyncedCreations?.(Array.from(merged.values()));
}

function normalizePinValue(rawPin) {
  if (typeof rawPin !== "string") return "";
  const cleaned = rawPin.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!cleaned || cleaned === "PUBLIC") return "";
  return /^[A-Z0-9]{4,8}$/.test(cleaned) ? cleaned : "";
}

function hydrateCreationDoc(docSnap) {
  const data = decodeFirestoreValue(docSnap.data() || {});
  if (!data || typeof data !== "object" || !data.id || !data.blueprint) return null;
  const roomPin = normalizePinValue(data.roomPin);
  return {
    id: String(data.id),
    authorUid: data.authorUid || null,
    authorName: data.authorName || null,
    visibility: data.visibility || "public",
    roomPin: roomPin || null,
    name: String(data.name || data.blueprint?.name || "Bangunan Alkitab"),
    description: String(data.description || ""),
    creatorPrompt: typeof data.creatorPrompt === "string" ? data.creatorPrompt : undefined,
    category: VALID_CATEGORIES.has(data.category) ? data.category : "building",
    scaleClass: VALID_SCALES.has(data.scaleClass) ? data.scaleClass : "medium",
    x: Number(data.x) || 0,
    z: Number(data.z) || 0,
    yaw: Number(data.yaw) || 0,
    createdAt: typeof data.createdAt === "number" ? data.createdAt : Date.now(),
    blueprint: data.blueprint,
    behavior: data.behavior || { type: "landmark" },
    isCloudSynced: true,
  };
}

function startPublicCreationsListener() {
  if (unsubPublic) return;
  const q = query(
    collection(db, "world_creations"),
    where("visibility", "==", "public"),
    limit(60),
  );
  unsubPublic = onSnapshot(
    q,
    (snap) => {
      publicCache.clear();
      snap.forEach((docSnap) => {
        const c = hydrateCreationDoc(docSnap);
        if (c) publicCache.set(c.id, c);
      });
      emitMergedCreations();
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, "world_creations");
    },
  );
}

function startUserCreationsListener(uid) {
  if (unsubMine) {
    unsubMine();
    unsubMine = null;
  }
  privateCache.clear();
  if (!uid) {
    emitMergedCreations();
    return;
  }
  const q = query(
    collection(db, "world_creations"),
    where("authorUid", "==", uid),
    limit(30),
  );
  unsubMine = onSnapshot(
    q,
    (snap) => {
      privateCache.clear();
      snap.forEach((docSnap) => {
        const c = hydrateCreationDoc(docSnap);
        if (c) privateCache.set(c.id, c);
      });
      emitMergedCreations();
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, `world_creations(authorUid=${uid})`);
    },
  );
}

async function testFirestoreConnection() {
  try {
    await getDocFromServer(doc(db, "test", "connection"));
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.error("Firestore connection offline — check Firebase configuration.");
    }
  }
}

async function syncUserProfileOnSignIn(user) {
  if (!user?.uid) return;
  const path = `users/${user.uid}`;
  const ref = doc(db, "users", user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      if (data?.avatarAppearance && typeof data.avatarAppearance === "object") {
        cachedCloudAvatar = sanitizeAvatarMap(data.avatarAppearance);
        callbacks.onSyncedAvatar?.(data.avatarAppearance);
      }
      const syncedPin = normalizePinValue(data?.activePin);
      cachedCloudActivePin = syncedPin;
      if (syncedPin) {
        callbacks.onSyncedActivePin?.(syncedPin);
      }
      return;
    }
    const displayName = (user.displayName || user.email?.split("@")[0] || "Peziarah").slice(0, 48);
    cachedCloudAvatar = {};
    cachedCloudActivePin = "";
    await setDoc(ref, {
      uid: user.uid,
      displayName,
      avatarAppearance: {},
      activePin: "",
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function initFirebaseSync(opts = {}) {
  callbacks = { ...callbacks, ...opts };
  startPublicCreationsListener();

  onAuthStateChanged(auth, (user) => {
    currentUser = user || null;
    if (currentUser) {
      void testFirestoreConnection();
      void syncUserProfileOnSignIn(currentUser);
      startUserCreationsListener(currentUser.uid);
    } else {
      cachedCloudAvatar = {};
      cachedCloudActivePin = "";
      startUserCreationsListener(null);
    }
    callbacks.onAuthChange?.(
      currentUser
        ? {
            uid: currentUser.uid,
            displayName: currentUser.displayName || currentUser.email?.split("@")[0] || "Peziarah",
            email: currentUser.email || "",
            photoURL: currentUser.photoURL || "",
          }
        : null,
    );
  });
}

export async function signInWithGoogle() {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutGoogle() {
  await signOut(auth);
}

export function getSignedInUser() {
  return currentUser;
}

export function getCloudCreationsForPin(rawPin) {
  const pin = normalizePinValue(rawPin);
  const out = [];
  for (const c of privateCache.values()) {
    if ((c.roomPin || "") === pin) out.push(c);
  }
  for (const c of publicCache.values()) {
    if ((c.roomPin || "") === pin && !privateCache.has(c.id)) out.push(c);
  }
  return out;
}

export async function saveCloudAvatar(appearance, overrideActivePin) {
  if (!currentUser?.uid) return false;
  const path = `users/${currentUser.uid}`;
  const ref = doc(db, "users", currentUser.uid);
  try {
    const cleanAvatar = sanitizeAvatarMap(appearance);
    if (Object.keys(cleanAvatar).length > 0) {
      cachedCloudAvatar = cleanAvatar;
    }
    if (overrideActivePin !== undefined) {
      cachedCloudActivePin = normalizePinValue(overrideActivePin);
    }
    const displayName = (
      appearance?.name ||
      cachedCloudAvatar?.name ||
      currentUser.displayName ||
      currentUser.email?.split("@")[0] ||
      "Peziarah"
    ).slice(0, 48);
    await setDoc(ref, {
      uid: currentUser.uid,
      displayName,
      avatarAppearance: cachedCloudAvatar,
      activePin: cachedCloudActivePin,
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    return false;
  }
}

export async function saveCloudActivePin(rawPin, currentAppearance) {
  if (!currentUser?.uid) return false;
  const pin = normalizePinValue(rawPin);
  cachedCloudActivePin = pin;
  return saveCloudAvatar(currentAppearance || cachedCloudAvatar, pin);
}

export async function saveCloudPinRoom(rawPin, roomName) {
  if (!currentUser?.uid) return false;
  const pin = normalizePinValue(rawPin);
  if (!pin) return false;
  const path = `pin_rooms/${pin}`;
  const ref = doc(db, "pin_rooms", pin);
  try {
    const existing = await getDoc(ref);
    const cleanName = String(roomName || `Ruang Higayon #${pin}`).trim().slice(0, 48) || `Ruang Higayon #${pin}`;
    if (existing.exists()) {
      const prev = existing.data();
      if (prev.ownerUid !== currentUser.uid) {
        return false;
      }
      await setDoc(ref, {
        pin,
        name: cleanName,
        ownerUid: prev.ownerUid,
        createdAt: prev.createdAt,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        pin,
        name: cleanName,
        ownerUid: currentUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    return false;
  }
}

export async function listMyCloudPinRooms() {
  if (!currentUser?.uid) return [];
  try {
    const q = query(
      collection(db, "pin_rooms"),
      where("ownerUid", "==", currentUser.uid),
      limit(12),
    );
    const snap = await getDocs(q);
    const out = [];
    snap.forEach((d) => {
      const data = d.data();
      if (data?.pin) {
        out.push({
          pin: String(data.pin),
          name: String(data.name || `Ruang Higayon #${data.pin}`),
        });
      }
    });
    return out;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, "pin_rooms");
    return [];
  }
}

export async function saveCloudCreation(creation, visibility = "public", rawRoomPin = "") {
  if (!currentUser?.uid || !creation || !creation.blueprint) return false;
  const cleanId = sanitizeDocId(creation.id);
  const path = `world_creations/${cleanId}`;
  const ref = doc(db, "world_creations", cleanId);
  try {
    const existing = await getDoc(ref);
    const authorName = (
      currentUser.displayName ||
      currentUser.email?.split("@")[0] ||
      "Peziarah"
    ).slice(0, 48);
    const x = Math.max(-420, Math.min(420, Number(creation.x) || 0));
    const z = Math.max(-420, Math.min(420, Number(creation.z) || 0));
    const yaw = Number(creation.yaw) || 0;
    const category = VALID_CATEGORIES.has(creation.category) ? creation.category : "building";
    const scaleClass = VALID_SCALES.has(creation.scaleClass) ? creation.scaleClass : "medium";
    const roomPin = normalizePinValue(rawRoomPin || creation.roomPin || "");
    const vis = roomPin ? "private" : visibility === "private" ? "private" : "public";
    const name = String(creation.name || "Karya Alkitab").slice(0, 64) || "Karya Alkitab";
    const description = String(creation.description || "").slice(0, 260);
    const creatorPrompt =
      typeof creation.creatorPrompt === "string" && creation.creatorPrompt.trim()
        ? creation.creatorPrompt.trim().slice(0, 500)
        : undefined;

    if (existing.exists()) {
      const prev = existing.data();
      if (prev.authorUid !== currentUser.uid) {
        return false;
      }
      await setDoc(ref, {
        id: cleanId,
        authorUid: prev.authorUid,
        authorName,
        visibility: vis,
        name,
        description,
        ...(prev.creatorPrompt ? { creatorPrompt: prev.creatorPrompt } : creatorPrompt ? { creatorPrompt } : {}),
        ...(prev.roomPin ? { roomPin: prev.roomPin } : roomPin ? { roomPin } : {}),
        category,
        scaleClass,
        x,
        z,
        yaw,
        blueprint: sanitizeBlueprintForFirestore(creation.blueprint),
        behavior: sanitizeBehaviorForFirestore(creation.behavior),
        createdAt: prev.createdAt,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id: cleanId,
        authorUid: currentUser.uid,
        authorName,
        visibility: vis,
        name,
        description,
        ...(creatorPrompt ? { creatorPrompt } : {}),
        ...(roomPin ? { roomPin } : {}),
        category,
        scaleClass,
        x,
        z,
        yaw,
        blueprint: sanitizeBlueprintForFirestore(creation.blueprint),
        behavior: sanitizeBehaviorForFirestore(creation.behavior),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
    return false;
  }
}
