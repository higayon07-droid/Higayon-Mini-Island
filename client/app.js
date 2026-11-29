import { createMeadowWorldEngine } from "./voxel/meadow_engine.js";
import { createCharacterBuilderController } from "./character_builder.js";
import { createMultiplayerClient } from "./multiplayer_client.js";
import {
  initFirebaseSync,
  signInWithGoogle,
  signOutGoogle,
  getSignedInUser,
  saveCloudAvatar,
  saveCloudActivePin,
  saveCloudPinRoom,
  listMyCloudPinRooms,
  getCloudCreationsForPin,
  saveCloudCreation,
} from "./firebase_sync.js";

const urlParams = new URLSearchParams(location.search);
const isOgCapture = urlParams.get("og") === "1";
if (isOgCapture) {
  document.body.dataset.ogCapture = "1";
}

const worldCanvas = document.getElementById("world-canvas");

const addBtn = document.getElementById("add-btn");
const pickSpotPill = document.getElementById("pick-spot-pill");
const cancelPickBtn = document.getElementById("cancel-pick-btn");

const bottomBuilder = document.getElementById("bottom-builder");
const moveSpotBtn = document.getElementById("move-spot-btn");
const closeBuilderBtn = document.getElementById("close-builder-btn");

const dropZone = document.getElementById("drop-zone");
const imageInput = document.getElementById("image-input");
const dropEmpty = document.getElementById("drop-empty");
const dropPreviewWrap = document.getElementById("drop-preview-wrap");
const dropPreviewImg = document.getElementById("drop-preview-img");
const clearImageBtn = document.getElementById("clear-image-btn");
const promptInput = document.getElementById("prompt-input");
const sculptBtn = document.getElementById("sculpt-btn");
const formError = document.getElementById("form-error");

const buildingPill = document.getElementById("building-pill");
const buildingPillLabel = document.getElementById("building-pill-label");
const buildingPillSub = document.getElementById("building-pill-sub");
const readyGotoBtn = document.getElementById("ready-goto-btn");
const readyGotoLabel = document.getElementById("ready-goto-label");
const locateMineBtn = document.getElementById("locate-mine-btn");
const locateMineLabel = document.getElementById("locate-mine-label");

const hoverCard = document.getElementById("hover-card");
const hoverName = document.getElementById("hover-name");
const hoverFeed = document.getElementById("hover-feed");
const hoverStatus = document.getElementById("hover-status");
const weaveToast = document.getElementById("weave-toast");

const camPanBtn = document.getElementById("cam-pan-btn");
const camOrbitBtn = document.getElementById("cam-orbit-btn");
const camWalkBtn = document.getElementById("cam-walk-btn");
const recenterBtn = document.getElementById("recenter-btn");
const recenterCompass = document.getElementById("recenter-compass");
const avatarBtn = document.getElementById("avatar-btn");
const avatarSwatchDot = document.getElementById("avatar-swatch-dot");
const onlinePill = document.getElementById("online-pill");
const onlineCountEl = document.getElementById("online-count");
const interactPromptBtn = document.getElementById("interact-prompt");
const interactKeyEl = document.getElementById("interact-key");
const interactLabelEl = document.getElementById("interact-label");
const walkEscHintBtn = document.getElementById("walk-esc-hint");
const avatarDialog = document.getElementById("avatar-dialog");
const regionBar = document.getElementById("region-bar");
const regionButtons = Array.from(regionBar ? regionBar.querySelectorAll(".region-pill-btn") : []);

function syncActiveRegionPill(regionId) {
  if (!regionId || regionButtons.length === 0) return;
  for (const btn of regionButtons) {
    const active = btn.dataset.regionId === regionId;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
  }
}

const authBtn = document.getElementById("auth-btn");
const authBtnLabel = document.getElementById("auth-btn-label");
const pinBtn = document.getElementById("pin-btn");
const pinBtnLabel = document.getElementById("pin-btn-label");
const pinDialog = document.getElementById("pin-dialog");
const pinDlgClose = document.getElementById("pin-dlg-close");
const pinActiveName = document.getElementById("pin-active-name");
const pinActiveBadge = document.getElementById("pin-active-badge");
const pinActiveCode = document.getElementById("pin-active-code");
const pinActiveActions = document.getElementById("pin-active-actions");
const pinCopyCodeBtn = document.getElementById("pin-copy-code-btn");
const pinCopyLinkBtn = document.getElementById("pin-copy-link-btn");
const pinLeaveBtn = document.getElementById("pin-leave-btn");
const pinFormError = document.getElementById("pin-form-error");
const pinJoinForm = document.getElementById("pin-join-form");
const pinJoinInput = document.getElementById("pin-join-input");
const pinJoinSubmit = document.getElementById("pin-join-submit");
const pinCreateForm = document.getElementById("pin-create-form");
const pinCreateName = document.getElementById("pin-create-name");
const pinCreateSubmit = document.getElementById("pin-create-submit");
const pinMembersCount = document.getElementById("pin-members-count");
const pinTransportBadge = document.getElementById("pin-transport-badge");
const pinMembersList = document.getElementById("pin-members-list");
const pinCreationsSection = document.getElementById("pin-creations-section");
const pinCreationsCount = document.getElementById("pin-creations-count");
const pinCreationsList = document.getElementById("pin-creations-list");
const pinCloudRoomsSection = document.getElementById("pin-cloud-rooms-section");
const pinCloudRoomsList = document.getElementById("pin-cloud-rooms-list");

const npcProximityCard = document.getElementById("npc-proximity-card");
const npcProxName = document.getElementById("npc-prox-name");
const npcProxLocation = document.getElementById("npc-prox-location");
const npcProxThought = document.getElementById("npc-prox-thought");
const npcProxQuote = document.getElementById("npc-prox-quote");
const npcProxTalkBtn = document.getElementById("npc-prox-talk-btn");

const npcDialog = document.getElementById("npc-dialog");
const npcDlgName = document.getElementById("npc-dlg-name");
const npcDlgRole = document.getElementById("npc-dlg-role");
const npcDlgMeta = document.getElementById("npc-dlg-meta");
const npcDlgClose = document.getElementById("npc-dlg-close");
const npcDlgThought = document.getElementById("npc-dlg-thought");
const npcDlgQuote = document.getElementById("npc-dlg-quote");
const npcDlgChips = document.getElementById("npc-dlg-chips");
const npcDlgMessages = document.getElementById("npc-dlg-messages");
const npcDlgForm = document.getElementById("npc-dlg-form");
const npcDlgInput = document.getElementById("npc-dlg-input");
const npcDlgSend = document.getElementById("npc-dlg-send");

const walkJoystick = document.getElementById("walk-joystick");
const walkJoystickKnob = document.getElementById("walk-joystick-knob");
const walkJoyUp = document.getElementById("walk-joy-up");
const walkJoyDown = document.getElementById("walk-joy-down");
const walkJoyLeft = document.getElementById("walk-joy-left");
const walkJoyRight = document.getElementById("walk-joy-right");

// UI states: "idle" | "picking" | "composing" | "building" | "ready" | "placed"
let uiState = "idle";
const MY_CREATION_STORAGE_KEY = "higayon_my_creation_id_v1";
const PIN_STORAGE_KEY = "higayon_active_pin_v1";

function normalizePinCode(raw) {
  if (typeof raw !== "string") return "PUBLIC";
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!cleaned || cleaned === "PUBLIC") return "PUBLIC";
  return /^[A-Z0-9]{4,8}$/.test(cleaned) ? cleaned : "PUBLIC";
}

let activeRoomPin = (() => {
  const fromUrl = normalizePinCode(urlParams.get("pin"));
  if (fromUrl !== "PUBLIC") return fromUrl;
  try {
    const saved = typeof localStorage !== "undefined" ? localStorage.getItem(PIN_STORAGE_KEY) : null;
    return normalizePinCode(saved);
  } catch {
    return "PUBLIC";
  }
})();
let activeRoomName = "Pulau Umum Bersama";
let connectedPeers = new Map();
let cloudPinRooms = [];
let pinBusy = false;

let myCreationId = (() => {
  try {
    return typeof localStorage !== "undefined" ? localStorage.getItem(MY_CREATION_STORAGE_KEY) : null;
  } catch {
    return null;
  }
})();
let readyCreation = null;
let serverWorldData = null;
let cloudCreationsList = [];
let worldData = null;
let selectedImageDataUrl = null;
let chosenSpot = null;
let toastTimer = null;
let signedInUser = null;
let nearestNpcInfo = null;
let activeNpcDialogue = null;
let npcChatHistory = [];
let npcChatBusy = false;

// Live multi-user build queue state
let activeJob = null;
let jobPollInterval = null;
let jobPollInFlight = false;

const VISITOR_STORAGE_KEY = "higayon_visitor_token_v1";
const LEGACY_VISITOR_STORAGE_KEY = "geminisland_visitor_token_v1";
let cachedVisitorToken = (() => {
  try {
    if (typeof localStorage === "undefined") return null;
    return localStorage.getItem(VISITOR_STORAGE_KEY) || localStorage.getItem(LEGACY_VISITOR_STORAGE_KEY);
  } catch {
    return null;
  }
})();

const CLIENT_TIMEZONE = (() => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  } catch {
    return "";
  }
})();

function storeVisitorToken(token) {
  if (typeof token !== "string" || !token.includes(".")) return;
  cachedVisitorToken = token;
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(VISITOR_STORAGE_KEY, token);
    }
  } catch {
    // Sandboxed iframes without storage access fall back to in-memory cachedVisitorToken
  }
}

function buildVisitorHeaders(extra = {}) {
  const headers = { ...extra };
  if (cachedVisitorToken) {
    headers["x-meadow-visitor"] = cachedVisitorToken;
  }
  if (CLIENT_TIMEZONE) {
    headers["x-meadow-tz"] = CLIENT_TIMEZONE;
  }
  return headers;
}
window.__geminIslandVisitorHeaders = buildVisitorHeaders;

function setMyCreationId(id) {
  myCreationId = id || null;
  try {
    if (typeof localStorage !== "undefined") {
      if (myCreationId) {
        localStorage.setItem(MY_CREATION_STORAGE_KEY, myCreationId);
      } else {
        localStorage.removeItem(MY_CREATION_STORAGE_KEY);
      }
    }
  } catch {
    // ignore storage errors in restricted contexts
  }
}

function showToast(text, durationMs = 4200) {
  if (!text || isOgCapture) return;
  weaveToast.textContent = text;
  weaveToast.hidden = false;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    weaveToast.hidden = true;
  }, durationMs);
}

function persistActiveRoomPin(pin) {
  const clean = normalizePinCode(pin);
  activeRoomPin = clean;
  try {
    if (typeof localStorage !== "undefined") {
      if (clean === "PUBLIC") {
        localStorage.removeItem(PIN_STORAGE_KEY);
      } else {
        localStorage.setItem(PIN_STORAGE_KEY, clean);
      }
    }
  } catch {
    // ignore storage errors
  }
  try {
    const nextUrl = new URL(location.href);
    if (clean === "PUBLIC") {
      nextUrl.searchParams.delete("pin");
    } else {
      nextUrl.searchParams.set("pin", clean);
    }
    history.replaceState(null, "", nextUrl.toString());
  } catch {
    // ignore history errors
  }
}

function updatePinRoomUI() {
  const inPin = activeRoomPin !== "PUBLIC";
  if (pinBtn && pinBtnLabel) {
    pinBtn.classList.toggle("is-room-active", inPin);
    pinBtnLabel.textContent = inPin ? `PIN: ${activeRoomPin}` : "PIN Bersama";
    pinBtn.title = inPin
      ? `Sedang di ruang PIN ${activeRoomPin} (${activeRoomName}) — tersimpan otomatis`
      : "Buat atau gabung PIN untuk main real-time multi-perangkat";
  }
  if (pinActiveName) {
    pinActiveName.textContent = inPin ? activeRoomName || `Ruang Higayon #${activeRoomPin}` : "Pulau Umum Bersama";
  }
  if (pinActiveBadge) {
    pinActiveBadge.textContent = inPin
      ? "Tersimpan di Ruang PIN · Real-time"
      : "Pulau Umum · Real-time";
  }
  if (pinActiveCode) {
    pinActiveCode.textContent = inPin ? activeRoomPin : "UMUM";
  }
  if (pinActiveActions) {
    pinActiveActions.hidden = !inPin;
  }
  renderPinMembersList();
  renderPinCreationsList();
  renderCloudPinRooms();
}

function renderPinMembersList() {
  if (!pinMembersList) return;
  const localApp = engine?.getLocalAppearance?.() || {};
  const localName =
    (typeof localApp.name === "string" && localApp.name.trim()) ||
    signedInUser?.displayName ||
    "Anda";
  const rows = [{ id: "self", name: `${localName} (Anda)`, self: true }];
  for (const [pid, peer] of connectedPeers.entries()) {
    rows.push({
      id: pid,
      name: (typeof peer?.name === "string" && peer.name.trim()) || "Peziarah",
      self: false,
    });
  }
  if (pinMembersCount) {
    pinMembersCount.textContent = String(rows.length);
  }
  if (pinTransportBadge) {
    const tr = mpClient?.getTransport?.();
    pinTransportBadge.textContent =
      tr === "ws" ? "Live WS" : tr === "http" ? "Live Sync" : "Menghubungkan…";
  }
  pinMembersList.innerHTML = "";
  for (const row of rows) {
    const li = document.createElement("li");
    li.className = "pin-member-chip";
    const dot = document.createElement("span");
    dot.className = "pin-member-dot";
    const span = document.createElement("span");
    span.textContent = row.name;
    li.appendChild(dot);
    li.appendChild(span);
    pinMembersList.appendChild(li);
  }
}

function renderPinCreationsList() {
  if (!pinCreationsSection || !pinCreationsList) return;
  if (activeRoomPin === "PUBLIC") {
    pinCreationsSection.hidden = true;
    pinCreationsList.innerHTML = "";
    return;
  }
  const list = Array.isArray(worldData?.creations)
    ? worldData.creations.filter((c) => c && c.roomPin === activeRoomPin)
    : [];
  if (pinCreationsCount) {
    pinCreationsCount.textContent = String(list.length);
  }
  pinCreationsList.innerHTML = "";
  if (list.length === 0) {
    pinCreationsSection.hidden = false;
    const empty = document.createElement("span");
    empty.className = "pin-dlg-sub";
    empty.textContent = "Belum ada karya tambahan di PIN ini — klik + Add untuk membangun bersama!";
    pinCreationsList.appendChild(empty);
    return;
  }
  pinCreationsSection.hidden = false;
  for (const c of list) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pin-focus-chip";
    btn.textContent = c.name || "Karya Alkitab";
    btn.addEventListener("click", () => {
      pinDialog?.close();
      engine?.focusCreationById?.(c.id);
      showToast(`${c.name} — tersimpan di PIN ${activeRoomPin}`, 3600);
    });
    pinCreationsList.appendChild(btn);
  }
}

function renderCloudPinRooms() {
  if (!pinCloudRoomsSection || !pinCloudRoomsList) return;
  if (!signedInUser || cloudPinRooms.length === 0) {
    pinCloudRoomsSection.hidden = true;
    pinCloudRoomsList.innerHTML = "";
    return;
  }
  pinCloudRoomsSection.hidden = false;
  pinCloudRoomsList.innerHTML = "";
  for (const r of cloudPinRooms) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pin-focus-chip";
    btn.textContent = `${r.pin} · ${r.name}`;
    btn.addEventListener("click", () => {
      void joinPinRoomFlow(r.pin, { allowRestoreIfMissing: true, fallbackName: r.name });
    });
    pinCloudRoomsList.appendChild(btn);
  }
}

function applyMergedWorldSnapshot() {
  const baseCreations = Array.isArray(serverWorldData?.creations) ? serverWorldData.creations : [];
  if (serverWorldData?.roomName && activeRoomPin !== "PUBLIC") {
    activeRoomName = serverWorldData.roomName;
  } else if (activeRoomPin === "PUBLIC") {
    activeRoomName = "Pulau Umum Bersama";
  }

  const merged = new Map();
  for (const c of baseCreations) {
    if (c && c.id) merged.set(c.id, c);
  }
  const targetPinKey = activeRoomPin === "PUBLIC" ? "" : activeRoomPin;
  for (const c of cloudCreationsList) {
    if (!c || !c.id) continue;
    const cPin = normalizePinCode(c.roomPin || "");
    const cPinKey = cPin === "PUBLIC" ? "" : cPin;
    if (cPinKey === targetPinKey && !merged.has(c.id)) {
      merged.set(c.id, c);
    }
  }
  const creations = Array.from(merged.values());
  if (activeRoomPin === "PUBLIC" && !myCreationId && signedInUser?.uid) {
    const cloudMine = cloudCreationsList.find(
      (c) => c.authorUid === signedInUser.uid && !c.roomPin,
    );
    if (cloudMine?.id) {
      setMyCreationId(cloudMine.id);
    }
  }
  worldData = {
    ...(serverWorldData || {}),
    creations,
    myCreationId:
      activeRoomPin === "PUBLIC"
        ? (myCreationId || serverWorldData?.myCreationId || null)
        : (serverWorldData?.myCreationId || null),
  };
  engine?.applyWorldSnapshot?.(worldData);
  updatePinRoomUI();
  if (!isOgCapture && uiState !== "building" && uiState !== "ready") {
    if (activeRoomPin === "PUBLIC" && myCreationId && creations.some((c) => c.id === myCreationId)) {
      uiState = "placed";
    } else if (activeRoomPin !== "PUBLIC" && uiState === "placed") {
      uiState = "idle";
    }
    syncDockUI();
  }
}

function updateAuthButtonUI(user) {
  signedInUser = user || null;
  if (!authBtn || !authBtnLabel) return;
  if (signedInUser) {
    authBtn.classList.add("is-signed-in");
    const shortName = (signedInUser.displayName || "Tersinkron").split(/\s+/)[0].slice(0, 14);
    authBtnLabel.textContent = `${shortName} · Tersinkron`;
    authBtn.title = `Masuk sebagai ${signedInUser.displayName || signedInUser.email} — klik untuk keluar`;
  } else {
    authBtn.classList.remove("is-signed-in");
    authBtnLabel.textContent = "Masuk Google";
    authBtn.title = "Masuk Google agar karya dan tokoh tersimpan di semua perangkat";
  }
}

function renderNpcProximityCard(info) {
  nearestNpcInfo = info || null;
  if (!npcProximityCard) return;
  if (!info || isOgCapture || npcDialog?.open || avatarDialog?.open) {
    npcProximityCard.hidden = true;
    return;
  }
  const prof = info.npcProfile || {};
  if (npcProxName) npcProxName.textContent = prof.name || "Tokoh Alkitab";
  if (npcProxLocation) npcProxLocation.textContent = info.buildingName || prof.locationName || "Higayon Island";
  if (npcProxThought) npcProxThought.textContent = prof.thought ? `"${prof.thought}"` : "";
  if (npcProxQuote) npcProxQuote.textContent = info.quote || info.contextQuote || "";
  npcProximityCard.hidden = false;
}

function appendNpcDialogueMessage(role, text, isError = false) {
  if (!npcDlgMessages) return null;
  const bubble = document.createElement("div");
  bubble.className = `npc-msg ${
    isError ? "npc-msg-error" : role === "user" ? "npc-msg-user" : "npc-msg-npc"
  }`;
  bubble.textContent = text;
  npcDlgMessages.appendChild(bubble);
  npcDlgMessages.scrollTop = npcDlgMessages.scrollHeight;
  return bubble;
}

function setNpcDialogueBusy(busy) {
  npcChatBusy = Boolean(busy);
  if (npcDlgSend) npcDlgSend.disabled = npcChatBusy;
  if (npcDlgInput) npcDlgInput.disabled = npcChatBusy;
  if (npcDlgChips) {
    for (const btn of npcDlgChips.querySelectorAll("button")) {
      btn.disabled = npcChatBusy;
    }
  }
}

async function submitNpcQuestion(rawQuestion) {
  const question = String(rawQuestion || "").trim();
  if (!question || !activeNpcDialogue || npcChatBusy) return;
  const prof = activeNpcDialogue.npcProfile || {};
  appendNpcDialogueMessage("user", question);
  if (npcDlgInput) npcDlgInput.value = "";
  setNpcDialogueBusy(true);
  const waitingBubble = appendNpcDialogueMessage("npc", "Sedang merenung…");

  try {
    const res = await fetch("/api/npc-chat", {
      method: "POST",
      headers: buildVisitorHeaders({
        "content-type": "application/json",
        "x-meadow-client": "1",
      }),
      body: JSON.stringify({
        npcName: prof.name || "Tokoh Alkitab",
        roleTitle: prof.roleTitle || "Tokoh Alkitab",
        locationName: activeNpcDialogue.buildingName || prof.locationName || "Higayon Island",
        thought: prof.thought || "",
        quote: activeNpcDialogue.quote || activeNpcDialogue.contextQuote || "",
        question,
        history: npcChatHistory.slice(-6),
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok || !data?.reply) {
      if (waitingBubble) {
        waitingBubble.className = "npc-msg npc-msg-error";
        waitingBubble.textContent = data?.error || "Maaf, tokoh tidak dapat menjawab saat ini.";
      }
      return;
    }
    if (waitingBubble) {
      waitingBubble.textContent = data.reply;
    }
    npcChatHistory.push({ role: "user", text: question });
    npcChatHistory.push({ role: "npc", text: data.reply });
  } catch {
    if (waitingBubble) {
      waitingBubble.className = "npc-msg npc-msg-error";
      waitingBubble.textContent = "Gangguan jaringan saat menghubungi tokoh ini — coba lagi sebentar.";
    }
  } finally {
    setNpcDialogueBusy(false);
    npcDlgInput?.focus?.();
  }
}

function openNpcDialogue(payload) {
  if (isOgCapture || !payload?.npcProfile || !npcDialog) return;
  const prof = payload.npcProfile;
  const quoteText = payload.contextQuote || payload.quote || prof.quotes?.[0] || "";
  const locText = payload.buildingName || prof.locationName || "Higayon Island";
  activeNpcDialogue = {
    npcProfile: prof,
    buildingName: locText,
    quote: quoteText,
  };
  npcChatHistory = [];
  hoverCard.hidden = true;
  if (npcProximityCard) npcProximityCard.hidden = true;
  resetWalkJoystick();
  engine?.releaseWalkPointerLock?.();

  if (npcDlgName) npcDlgName.textContent = prof.name || "Tokoh Alkitab";
  if (npcDlgRole) npcDlgRole.textContent = prof.roleTitle || "Tokoh Alkitab";
  if (npcDlgMeta) npcDlgMeta.textContent = [locText, prof.era].filter(Boolean).join(" · ");
  if (npcDlgThought) npcDlgThought.textContent = prof.thought || "";
  if (npcDlgQuote) npcDlgQuote.textContent = quoteText;
  if (npcDlgMessages) npcDlgMessages.innerHTML = "";
  if (npcDlgChips) {
    npcDlgChips.innerHTML = "";
    const qs = Array.isArray(prof.suggestedQuestions) ? prof.suggestedQuestions.slice(0, 3) : [];
    for (const q of qs) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "npc-q-chip";
      btn.textContent = q;
      btn.addEventListener("click", () => {
        void submitNpcQuestion(q);
      });
      npcDlgChips.appendChild(btn);
    }
  }
  setNpcDialogueBusy(false);
  if (!npcDialog.open) {
    npcDialog.showModal();
  }
  queueMicrotask(() => npcDlgInput?.focus?.());
}

function renderActiveJobLabel() {
  if (buildingPillSub) {
    buildingPillSub.textContent = "Being built with Gemini 4 Hydrogen";
  }
  if (!activeJob) {
    buildingPillLabel.textContent = "Approving query…";
    return;
  }
  if (activeJob.status === "queued" && activeJob.position >= 1) {
    buildingPillLabel.textContent =
      activeJob.position === 1 ? "Next in queue…" : `Waiting in queue (#${activeJob.position})…`;
  } else if (activeJob.phase === "approving") {
    buildingPillLabel.textContent = "Approving query…";
  } else if (activeJob.phase === "reviewing") {
    buildingPillLabel.textContent = "Reviewing 3D model…";
  } else if (activeJob.phase === "refining") {
    buildingPillLabel.textContent = "Polishing details…";
  } else if (activeJob.phase === "placing") {
    buildingPillLabel.textContent = "Placing on island…";
  } else {
    buildingPillLabel.textContent = "Sculpting voxels…";
  }
}

function stopJobTracking() {
  activeJob = null;
  if (jobPollInterval) {
    clearInterval(jobPollInterval);
    jobPollInterval = null;
  }
}

let engine = null;
let characterBuilder = null;
let mpClient = null;
let activeInteractionPrompt = null;
let pendingEnterBuildingId = null;
let lastAvatarDialogCloseMs = -1000;
let currentCamMode = "pan";
let sawTouchInput = false;
let joyPointerId = null;

function syncAvatarSwatchDot(app) {
  if (!avatarSwatchDot || !app || typeof app !== "object") return;
  const swatchColor =
    (typeof app.topColor === "string" && app.topColor) ||
    (typeof app.hatColor === "string" && app.hatColor) ||
    "#4c82d4";
  avatarSwatchDot.style.backgroundColor = swatchColor;
}

function updateOnlinePill(count) {
  if (!onlinePill) return;
  if (isOgCapture || typeof count !== "number" || !Number.isFinite(count) || count < 1) {
    onlinePill.hidden = true;
    return;
  }
  const clean = Math.max(1, Math.trunc(count));
  if (onlineCountEl) {
    onlineCountEl.textContent = String(clean);
  }
  onlinePill.hidden = false;
}

function isMobileWalkViewport() {
  if (sawTouchInput) return true;
  if (window.matchMedia?.("(pointer: coarse)")?.matches) return true;
  return window.innerWidth <= 768;
}

function resetWalkJoystick() {
  joyPointerId = null;
  walkJoystick?.classList.remove("is-active");
  walkJoystickKnob?.setAttribute("transform", "translate(0 0)");
  walkJoyUp?.classList.remove("is-lit");
  walkJoyDown?.classList.remove("is-lit");
  walkJoyLeft?.classList.remove("is-lit");
  walkJoyRight?.classList.remove("is-lit");
  engine?.setJoystickInput(0, 0);
}

function syncWalkJoystickVisibility() {
  const show = !isOgCapture && currentCamMode === "walk" && isMobileWalkViewport();
  if (walkJoystick) {
    walkJoystick.hidden = !show;
  }
  if (show) {
    document.body.dataset.walkMobile = "1";
  } else {
    delete document.body.dataset.walkMobile;
    resetWalkJoystick();
  }
}

function syncCameraModeUI(mode) {
  currentCamMode = mode;
  const isPan = mode === "pan";
  const isOrbit = mode === "orbit";
  const isWalk = mode === "walk";
  if (camPanBtn) {
    camPanBtn.classList.toggle("is-active", isPan);
    camPanBtn.setAttribute("aria-pressed", isPan ? "true" : "false");
  }
  if (camOrbitBtn) {
    camOrbitBtn.classList.toggle("is-active", isOrbit);
    camOrbitBtn.setAttribute("aria-pressed", isOrbit ? "true" : "false");
  }
  if (camWalkBtn) {
    camWalkBtn.classList.toggle("is-active", isWalk);
    camWalkBtn.setAttribute("aria-pressed", isWalk ? "true" : "false");
  }
  syncWalkJoystickVisibility();
  if (walkEscHintBtn) {
    walkEscHintBtn.hidden = isOgCapture || !isWalk || isMobileWalkViewport();
  }
}

const demoClickTimers = new WeakMap();

function triggerCameraButtonClickFX(mode) {
  syncCameraModeUI(mode);
  const btn = mode === "walk" ? camWalkBtn : mode === "orbit" ? camOrbitBtn : camPanBtn;
  if (!btn || isOgCapture) return;
  const prevTimer = demoClickTimers.get(btn);
  if (prevTimer) clearTimeout(prevTimer);
  btn.classList.remove("is-demo-click");
  void btn.offsetWidth;
  btn.classList.add("is-demo-click");
  demoClickTimers.set(
    btn,
    setTimeout(() => {
      btn.classList.remove("is-demo-click");
    }, 740),
  );
}

const lastIncidentSentByVehicle = new Map();

async function reportTrafficIncidentToObserver(incident) {
  if (isOgCapture || !incident || typeof incident.vehicleId !== "string") return;
  const nowMs = Date.now();
  const prevMs = lastIncidentSentByVehicle.get(incident.vehicleId) || 0;
  if (nowMs - prevMs < 25_000) return;
  lastIncidentSentByVehicle.set(incident.vehicleId, nowMs);
  try {
    await fetch("/api/traffic-incident", {
      method: "POST",
      headers: buildVisitorHeaders({
        "content-type": "application/json",
        "x-meadow-client": "1",
      }),
      body: JSON.stringify({
        vehicleId: incident.vehicleId,
        peerVehicleId: incident.peerVehicleId || null,
        x: incident.x,
        z: incident.z,
        reason: incident.reason || "self_restored",
      }),
    });
  } catch {
    // Ignore transient network errors during background telemetry
  }
}

engine = createMeadowWorldEngine(
  worldCanvas,
  {
    onHoverCreation(creation, clientX, clientY, reading) {
      if (
        !creation ||
        uiState === "picking" ||
        isOgCapture ||
        (activeInteractionPrompt && engine?.isFirstPerson?.())
      ) {
        hoverCard.hidden = true;
        return;
      }
      hoverName.textContent = creation.name;
      if (reading?.summary) {
        hoverFeed.textContent = reading.summary;
        hoverFeed.hidden = false;
      } else {
        hoverFeed.hidden = true;
      }
      hoverStatus.textContent = creation.description || creation.behavior?.statusLine || "";
      hoverCard.style.left = `${clientX}px`;
      hoverCard.style.top = `${clientY}px`;
      hoverCard.hidden = false;
    },
    onSelectCreation(creation, reading) {
      if (isOgCapture) return;
      if (!creation) {
        pendingEnterBuildingId = null;
        if (!engine?.isFirstPerson?.() && interactPromptBtn && !activeInteractionPrompt) {
          interactPromptBtn.hidden = true;
        }
        return;
      }
      const baseDesc = creation.description || creation.behavior?.statusLine || "";
      const detail = reading?.summary
        ? baseDesc
          ? `${reading.summary} · ${baseDesc}`
          : reading.summary
        : baseDesc;
      showToast(detail ? `${creation.name} — ${detail}` : creation.name);

      if (!engine?.isFirstPerson?.() && creation.id && engine?.canEnterBuilding?.(creation.id)) {
        pendingEnterBuildingId = creation.id;
        if (interactKeyEl) interactKeyEl.textContent = "Masuk";
        if (interactLabelEl) interactLabelEl.textContent = creation.name;
        if (interactPromptBtn) interactPromptBtn.hidden = false;
      } else if (!engine?.isFirstPerson?.()) {
        pendingEnterBuildingId = null;
        if (interactPromptBtn && !activeInteractionPrompt) interactPromptBtn.hidden = true;
      }
    },
    onInteractiveEvent(_creation, message) {
      if (!message || isOgCapture) return;
      showToast(message);
    },
    onPickGroundSpot(x, z) {
      pendingEnterBuildingId = null;
      if (interactPromptBtn && !activeInteractionPrompt) interactPromptBtn.hidden = true;
      chosenSpot = { x, z };
      uiState = "composing";
      syncDockUI();
      if (window.innerWidth > 640) {
        promptInput.focus({ preventScroll: true });
      }
    },
    onAutoNudgeSpot(x, z) {
      if (chosenSpot) {
        chosenSpot = { x, z };
      }
    },
    onDragModeChange(mode) {
      if (mode === "walk") {
        pendingEnterBuildingId = null;
      } else if (!pendingEnterBuildingId && interactPromptBtn) {
        interactPromptBtn.hidden = true;
      }
      syncCameraModeUI(mode);
    },
    onIntroDemoStep(mode) {
      triggerCameraButtonClickFX(mode);
    },
    onCameraChange(camState) {
      if (recenterCompass && typeof camState?.azDeltaFromHome === "number") {
        const deg = ((camState.azDeltaFromHome * 180) / Math.PI).toFixed(1);
        recenterCompass.setAttribute("transform", `rotate(${deg} 12 12)`);
      }
    },
    onInteractionPromptChange(promptInfo) {
      activeInteractionPrompt = promptInfo || null;
      if (!interactPromptBtn) return;
      if (!promptInfo || isOgCapture) {
        if (!pendingEnterBuildingId || engine?.isFirstPerson?.()) {
          interactPromptBtn.hidden = true;
        }
        return;
      }
      pendingEnterBuildingId = null;
      if (interactKeyEl) {
        interactKeyEl.textContent = promptInfo.keyHint || "E";
      }
      if (interactLabelEl) {
        interactLabelEl.textContent = promptInfo.label || "Interaksi";
      }
      interactPromptBtn.hidden = false;
      if (engine?.isFirstPerson?.()) {
        hoverCard.hidden = true;
      }
    },
    onLocalEmote(kind) {
      mpClient?.sendEmote(kind);
    },
    onInteriorChange(roomInfo) {
      pendingEnterBuildingId = null;
      if (roomInfo) {
        document.body.dataset.inInterior = "1";
        if (uiState === "picking" || uiState === "composing") {
          hideError();
          chosenSpot = null;
          uiState = "idle";
          syncDockUI();
        }
        if (roomInfo.name) {
          showToast(
            roomInfo.description ? `${roomInfo.name} — ${roomInfo.description}` : roomInfo.name,
            4800,
          );
        }
      } else {
        delete document.body.dataset.inInterior;
      }
      hoverCard.hidden = true;
      mpClient?.forcePoseSync();
    },
    onRegionChange(region) {
      if (region?.id) {
        syncActiveRegionPill(region.id);
      }
    },
    onNpcProximity(info) {
      renderNpcProximityCard(info);
    },
    onOpenNpcDialogue(payload) {
      openNpcDialogue(payload);
    },
    onTrafficIncident(incident) {
      void reportTrafficIncidentToObserver(incident);
    },
  },
  { ogMode: isOgCapture },
);

npcProxTalkBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  if (nearestNpcInfo) {
    openNpcDialogue(nearestNpcInfo);
  }
  npcProxTalkBtn.blur();
});

npcDlgClose?.addEventListener("click", () => {
  npcDialog?.close();
});

npcDialog?.addEventListener("close", () => {
  activeNpcDialogue = null;
  setNpcDialogueBusy(false);
  if (nearestNpcInfo && !isOgCapture) {
    renderNpcProximityCard(nearestNpcInfo);
  }
});

npcDlgForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  void submitNpcQuestion(npcDlgInput?.value || "");
});

function showPinFormError(msg) {
  if (!pinFormError) return;
  pinFormError.textContent = msg;
  pinFormError.hidden = false;
}

function hidePinFormError() {
  if (pinFormError) pinFormError.hidden = true;
}

async function copyTextWithFeedback(text, okMessage) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    showToast(okMessage, 3200);
  } catch {
    showToast(`PIN aktif: ${activeRoomPin}`, 4000);
  }
}

async function syncCloudPinBackupToServer(pin, roomName) {
  if (!signedInUser || !pin || pin === "PUBLIC") return;
  const cloudCreations = getCloudCreationsForPin(pin);
  if (cloudCreations.length === 0) return;
  try {
    const res = await fetch("/api/pin/restore", {
      method: "POST",
      headers: buildVisitorHeaders({
        "content-type": "application/json",
        "x-meadow-client": "1",
      }),
      body: JSON.stringify({
        pin,
        roomName,
        creations: cloudCreations,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data?.ok && data.world && data.addedCount > 0 && activeRoomPin === pin) {
      serverWorldData = data.world;
      applyMergedWorldSnapshot();
    }
  } catch {
    // Non-fatal
  }
}

async function refreshCloudPinRoomsList() {
  if (!signedInUser) {
    cloudPinRooms = [];
    renderCloudPinRooms();
    return;
  }
  cloudPinRooms = await listMyCloudPinRooms();
  renderCloudPinRooms();
}

async function createPinRoomFlow(roomNameInput) {
  if (pinBusy) return;
  hidePinFormError();
  pinBusy = true;
  if (pinCreateSubmit) pinCreateSubmit.disabled = true;
  try {
    const localApp = engine?.getLocalAppearance?.() || {};
    const res = await fetch("/api/pin/create", {
      method: "POST",
      headers: buildVisitorHeaders({
        "content-type": "application/json",
        "x-meadow-client": "1",
      }),
      body: JSON.stringify({
        name: String(roomNameInput || "").trim().slice(0, 48),
        playerName: localApp.name || signedInUser?.displayName || "Peziarah",
        appearance: localApp,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (data?.visitorToken) storeVisitorToken(data.visitorToken);
    if (!res.ok || !data?.ok || !data?.pin) {
      showPinFormError(data?.error || "Gagal membuat PIN baru — coba lagi.");
      return;
    }

    persistActiveRoomPin(data.pin);
    activeRoomName = data.room?.name || `Ruang Higayon #${data.pin}`;
    if (data.world) {
      serverWorldData = data.world;
    }
    connectedPeers.clear();
    mpClient?.setRoomPin?.(data.pin);
    applyMergedWorldSnapshot();
    if (pinCreateName) pinCreateName.value = "";
    if (pinJoinInput) pinJoinInput.value = "";

    if (signedInUser) {
      void saveCloudPinRoom(data.pin, activeRoomName).then(() => refreshCloudPinRoomsList());
      void saveCloudActivePin(data.pin, localApp);
    }
    showToast(`PIN ${data.pin} dibuat & tersimpan! Bagikan ke perangkat lain untuk main bersama.`, 5200);
  } catch {
    showPinFormError("Gangguan jaringan saat membuat PIN.");
  } finally {
    pinBusy = false;
    if (pinCreateSubmit) pinCreateSubmit.disabled = false;
  }
}

async function joinPinRoomFlow(rawPin, opts = {}) {
  const cleanPin = normalizePinCode(rawPin);
  if (cleanPin === "PUBLIC") {
    showPinFormError("Masukkan kode PIN 4–8 huruf atau angka.");
    return false;
  }
  if (pinBusy && !opts.allowDuringBoot) return false;
  hidePinFormError();
  pinBusy = true;
  if (pinJoinSubmit) pinJoinSubmit.disabled = true;
  try {
    const localApp = engine?.getLocalAppearance?.() || {};
    const hasCloudFallback =
      Boolean(opts.allowRestoreIfMissing) || getCloudCreationsForPin(cleanPin).length > 0;
    const res = await fetch("/api/pin/join", {
      method: "POST",
      headers: buildVisitorHeaders({
        "content-type": "application/json",
        "x-meadow-client": "1",
      }),
      body: JSON.stringify({
        pin: cleanPin,
        playerName: localApp.name || signedInUser?.displayName || "Peziarah",
        appearance: localApp,
        allowRestoreIfMissing: hasCloudFallback,
        fallbackName: opts.fallbackName || undefined,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (data?.visitorToken) storeVisitorToken(data.visitorToken);
    if (!res.ok || !data?.ok) {
      if (!opts.silent) {
        showPinFormError(data?.error || `PIN ${cleanPin} tidak ditemukan.`);
      }
      return false;
    }

    persistActiveRoomPin(data.pin);
    activeRoomName = data.room?.name || `Ruang Higayon #${data.pin}`;
    if (data.world) {
      serverWorldData = data.world;
    }
    connectedPeers.clear();
    mpClient?.setRoomPin?.(data.pin);
    applyMergedWorldSnapshot();
    if (pinJoinInput) pinJoinInput.value = "";

    if (signedInUser) {
      void saveCloudActivePin(data.pin, localApp);
      void syncCloudPinBackupToServer(data.pin, activeRoomName);
    }
    if (!opts.silent) {
      showToast(`Terhubung ke ${activeRoomName} (PIN ${data.pin}) secara real-time!`, 4600);
    }
    return true;
  } catch {
    if (!opts.silent) {
      showPinFormError("Gangguan jaringan saat bergabung ke PIN.");
    }
    return false;
  } finally {
    pinBusy = false;
    if (pinJoinSubmit) pinJoinSubmit.disabled = false;
  }
}

async function leavePinRoomFlow() {
  hidePinFormError();
  persistActiveRoomPin("PUBLIC");
  activeRoomName = "Pulau Umum Bersama";
  connectedPeers.clear();
  mpClient?.setRoomPin?.("PUBLIC");
  if (signedInUser) {
    void saveCloudActivePin("", engine?.getLocalAppearance?.());
  }
  try {
    const res = await fetch("/api/world", { headers: buildVisitorHeaders() });
    if (res.ok) {
      serverWorldData = await res.json();
      applyMergedWorldSnapshot();
    }
  } catch {
    applyMergedWorldSnapshot();
  }
  showToast("Kembali ke Pulau Umum Bersama.", 3400);
}

pinBtn?.addEventListener("click", () => {
  if (isOgCapture || !pinDialog) return;
  pinBtn.blur();
  hoverCard.hidden = true;
  hidePinFormError();
  resetWalkJoystick();
  engine?.releaseWalkPointerLock?.();
  updatePinRoomUI();
  if (!pinDialog.open) {
    pinDialog.showModal();
  }
  if (signedInUser) {
    void refreshCloudPinRoomsList();
  }
});

pinDlgClose?.addEventListener("click", () => {
  pinDialog?.close();
});

pinCreateForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  void createPinRoomFlow(pinCreateName?.value || "");
});

pinJoinForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  void joinPinRoomFlow(pinJoinInput?.value || "");
});

pinCopyCodeBtn?.addEventListener("click", () => {
  if (activeRoomPin === "PUBLIC") return;
  void copyTextWithFeedback(activeRoomPin, `PIN ${activeRoomPin} berhasil disalin!`);
});

pinCopyLinkBtn?.addEventListener("click", () => {
  if (activeRoomPin === "PUBLIC") return;
  const inviteUrl = new URL(location.href);
  inviteUrl.searchParams.set("pin", activeRoomPin);
  void copyTextWithFeedback(inviteUrl.toString(), `Link undangan PIN ${activeRoomPin} disalin!`);
});

pinLeaveBtn?.addEventListener("click", () => {
  void leavePinRoomFlow();
});

authBtn?.addEventListener("click", async () => {
  if (isOgCapture) return;
  authBtn.blur();
  if (getSignedInUser()) {
    await signOutGoogle();
    showToast("Keluar dari akun Google. Karya lokal tetap aman.");
    return;
  }
  try {
    await signInWithGoogle();
    showToast("Berhasil masuk Google! Karya & tokoh disinkronkan antar perangkat.");
  } catch (err) {
    if (err?.code !== "auth/popup-closed-by-user" && err?.code !== "auth/cancelled-popup-request") {
      showToast("Gagal masuk Google — coba izinkan popup lalu ulangi.", 4600);
    }
  }
});

if (!isOgCapture) {
  initFirebaseSync({
    onAuthChange(user) {
      updateAuthButtonUI(user);
      if (user) {
        const localMine =
          activeRoomPin === "PUBLIC"
            ? worldData?.creations?.find((c) => c.id === myCreationId && !c.roomPin)
            : null;
        if (localMine && !localMine.isCloudSynced) {
          void saveCloudCreation(localMine, "public", "");
        }
        const localApp = engine?.getLocalAppearance?.();
        if (localApp && Object.keys(localApp).length > 0) {
          void saveCloudAvatar(localApp, activeRoomPin === "PUBLIC" ? "" : activeRoomPin);
        }
        if (activeRoomPin !== "PUBLIC") {
          void saveCloudPinRoom(activeRoomPin, activeRoomName);
          void syncCloudPinBackupToServer(activeRoomPin, activeRoomName);
        }
        void refreshCloudPinRoomsList();
      } else {
        cloudPinRooms = [];
        renderCloudPinRooms();
      }
      applyMergedWorldSnapshot();
    },
    onSyncedCreations(list) {
      cloudCreationsList = Array.isArray(list) ? list : [];
      if (activeRoomPin !== "PUBLIC" && signedInUser) {
        void syncCloudPinBackupToServer(activeRoomPin, activeRoomName);
      }
      applyMergedWorldSnapshot();
    },
    onSyncedAvatar(appearance) {
      if (appearance && typeof appearance === "object" && Object.keys(appearance).length > 0) {
        engine?.setLocalAppearance?.(appearance);
        characterBuilder?.setAppearance?.(appearance);
        syncAvatarSwatchDot(appearance);
        renderPinMembersList();
      }
    },
    onSyncedActivePin(syncedPin) {
      const cleanSynced = normalizePinCode(syncedPin);
      if (
        cleanSynced !== "PUBLIC" &&
        activeRoomPin === "PUBLIC" &&
        normalizePinCode(urlParams.get("pin")) === "PUBLIC"
      ) {
        void joinPinRoomFlow(cleanSynced, {
          silent: true,
          allowRestoreIfMissing: true,
        });
      }
    },
    onSyncError() {
      // Handled gracefully with local fallback
    },
  });
}

regionButtons.forEach((btn) => {
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const regionId = btn.dataset.regionId;
    if (!regionId || isOgCapture) return;
    hoverCard.hidden = true;
    const reg = engine?.focusRegion?.(regionId);
    if (reg) {
      syncActiveRegionPill(reg.id);
      showToast(`${reg.name} — ${reg.subtitle}`, 4400);
    }
    btn.blur();
  });
});

window.__geminIslandCam = () => engine.getCameraState();
window.__geminIslandEngine = engine;

interactPromptBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  if (!engine?.isFirstPerson?.() && pendingEnterBuildingId) {
    const bId = pendingEnterBuildingId;
    pendingEnterBuildingId = null;
    engine?.enterBuildingById?.(bId);
    interactPromptBtn.blur();
    return;
  }
  engine?.triggerActiveInteraction?.();
  interactPromptBtn.blur();
});

characterBuilder = createCharacterBuilderController({
  dialogEl: avatarDialog,
  onChange(app) {
    engine?.setLocalAppearance?.(app);
    syncAvatarSwatchDot(app);
  },
  onSave(app) {
    engine?.setLocalAppearance?.(app);
    syncAvatarSwatchDot(app);
    mpClient?.sendProfile(app);
    if (getSignedInUser()) {
      void saveCloudAvatar(app);
    }
  },
});

avatarDialog?.addEventListener("close", () => {
  lastAvatarDialogCloseMs = performance.now();
  avatarBtn?.blur();
  queueMicrotask(() => avatarBtn?.blur());
});

avatarDialog?.querySelector('[data-cb-action="wave"]')?.addEventListener("click", () => {
  engine?.triggerLocalWave?.();
  mpClient?.sendEmote("wave");
});

syncAvatarSwatchDot(engine?.getLocalAppearance?.() || characterBuilder?.getAppearance?.());

avatarBtn?.addEventListener("click", () => {
  if (isOgCapture) return;
  avatarBtn?.blur();
  hoverCard.hidden = true;
  resetWalkJoystick();
  engine?.releaseWalkPointerLock?.();
  characterBuilder?.open(engine?.getLocalAppearance?.());
});

walkEscHintBtn?.addEventListener("click", () => {
  hoverCard.hidden = true;
  engine?.setDragMode("pan");
  walkEscHintBtn.blur();
});

window.__geminIslandCharacterBuilder = characterBuilder;

camPanBtn?.addEventListener("click", () => {
  engine.setDragMode("pan");
});

camOrbitBtn?.addEventListener("click", () => {
  engine.setDragMode("orbit");
});

camWalkBtn?.addEventListener("click", () => {
  hoverCard.hidden = true;
  if (engine.isFirstPerson()) {
    engine.setDragMode("pan");
    return;
  }
  if (uiState === "picking" || uiState === "composing") {
    hideError();
    chosenSpot = null;
    uiState = "idle";
    syncDockUI();
  }
  engine.setDragMode("walk");
  camWalkBtn.blur();
});

recenterBtn?.addEventListener("click", () => {
  engine.recenterCamera();
  engine.setDragMode("pan");
});

window.addEventListener(
  "pointerdown",
  (e) => {
    if (e.pointerType === "touch" && !sawTouchInput) {
      sawTouchInput = true;
      syncWalkJoystickVisibility();
    }
  },
  { passive: true },
);

window.addEventListener("resize", () => {
  syncWalkJoystickVisibility();
  if (walkEscHintBtn) {
    walkEscHintBtn.hidden = isOgCapture || currentCamMode !== "walk" || isMobileWalkViewport();
  }
});

window.addEventListener("blur", () => {
  if (joyPointerId !== null) resetWalkJoystick();
});

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible" && joyPointerId !== null) {
    resetWalkJoystick();
  }
});

function updateWalkJoystickFromPoint(clientX, clientY) {
  if (!walkJoystick) return;
  const rect = walkJoystick.getBoundingClientRect();
  const cx = rect.left + rect.width * 0.5;
  const cy = rect.top + rect.height * 0.5;
  const maxPx = Math.max(24, rect.width * 0.31);
  const dx = clientX - cx;
  const dy = clientY - cy;
  const dist = Math.hypot(dx, dy);
  const clampedPx = Math.min(maxPx, dist);
  const ux = dist > 1e-4 ? dx / dist : 0;
  const uy = dist > 1e-4 ? dy / dist : 0;

  const maxSvg = 34;
  const svgX = ux * (clampedPx / maxPx) * maxSvg;
  const svgY = uy * (clampedPx / maxPx) * maxSvg;
  walkJoystickKnob?.setAttribute("transform", `translate(${svgX.toFixed(1)} ${svgY.toFixed(1)})`);

  const rawMag = clampedPx / maxPx;
  const deadzone = 0.08;
  const eff = rawMag <= deadzone ? 0 : (rawMag - deadzone) / (1 - deadzone);
  const moveRight = ux * eff;
  const moveFwd = -uy * eff;

  walkJoyUp?.classList.toggle("is-lit", moveFwd > 0.28);
  walkJoyDown?.classList.toggle("is-lit", moveFwd < -0.28);
  walkJoyLeft?.classList.toggle("is-lit", moveRight < -0.28);
  walkJoyRight?.classList.toggle("is-lit", moveRight > 0.28);

  engine?.setJoystickInput(moveRight, moveFwd);
}

if (walkJoystick) {
  walkJoystick.addEventListener("contextmenu", (e) => e.preventDefault());

  walkJoystick.addEventListener("pointerdown", (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (joyPointerId !== null) return;
    joyPointerId = e.pointerId;
    walkJoystick.classList.add("is-active");
    hoverCard.hidden = true;
    try {
      walkJoystick.setPointerCapture(e.pointerId);
    } catch {
      // Synthetic pointer events in tests may omit active capture handles
    }
    updateWalkJoystickFromPoint(e.clientX, e.clientY);
  });

  walkJoystick.addEventListener("pointermove", (e) => {
    if (joyPointerId !== e.pointerId) return;
    e.stopPropagation();
    e.preventDefault();
    updateWalkJoystickFromPoint(e.clientX, e.clientY);
  });

  const endJoystickGesture = (e) => {
    if (joyPointerId !== e.pointerId) return;
    e.stopPropagation();
    resetWalkJoystick();
  };

  walkJoystick.addEventListener("pointerup", endJoystickGesture);
  walkJoystick.addEventListener("pointercancel", endJoystickGesture);
  walkJoystick.addEventListener("lostpointercapture", endJoystickGesture);
}

function syncDockUI() {
  if (isOgCapture) return;

  addBtn.hidden = true;
  pickSpotPill.hidden = true;
  bottomBuilder.hidden = true;
  buildingPill.hidden = true;
  readyGotoBtn.hidden = true;
  locateMineBtn.hidden = true;

  if (activeRoomPin === "PUBLIC" && myCreationId && uiState !== "ready") {
    uiState = "placed";
  }

  switch (uiState) {
    case "picking":
      pickSpotPill.hidden = false;
      engine.setSpotPickerState({
        mode: "picking",
        ...(chosenSpot ? { x: chosenSpot.x, z: chosenSpot.z } : {}),
      });
      break;
    case "composing":
      bottomBuilder.hidden = false;
      engine.setPreviewPrompt(promptInput.value);
      engine.setSpotPickerState({
        mode: "staked",
        x: chosenSpot?.x ?? 16,
        z: chosenSpot?.z ?? 10,
      });
      break;
    case "building":
      buildingPill.hidden = false;
      renderActiveJobLabel();
      engine.setSpotPickerState({
        mode: "building",
        x: chosenSpot?.x ?? 16,
        z: chosenSpot?.z ?? 10,
      });
      break;
    case "ready": {
      readyGotoBtn.hidden = false;
      const name = readyCreation?.name || "your creation";
      readyGotoLabel.textContent = `Ready · Go to ${name}`;
      engine.setSpotPickerState({ mode: "hidden" });
      break;
    }
    case "placed": {
      locateMineBtn.hidden = false;
      const mine = worldData?.creations?.find((c) => c.id === myCreationId);
      locateMineLabel.textContent = mine ? `Locate · ${mine.name}` : "Locate yours";
      engine.setSpotPickerState({ mode: "hidden" });
      break;
    }
    default:
      addBtn.hidden = false;
      engine.setSpotPickerState({ mode: "hidden" });
      break;
  }
}

async function pollActiveJob() {
  if (!activeJob || jobPollInFlight) return;
  jobPollInFlight = true;
  try {
    const pinQuery =
      activeRoomPin !== "PUBLIC" ? `&pin=${encodeURIComponent(activeRoomPin)}` : "";
    const res = await fetch(`/api/job?id=${encodeURIComponent(activeJob.jobId)}${pinQuery}`, {
      headers: buildVisitorHeaders(),
    });
    if (!res.ok) return;
    const data = await res.json();
    if (data?.visitorToken) storeVisitorToken(data.visitorToken);
    if (!data.ok || !data.job) return;

    const job = data.job;
    if (job.status === "done") {
      stopJobTracking();
      sculptBtn.disabled = false;
      if (data.world) {
        serverWorldData = data.world;
      }
      if (data.feeds) {
        engine.applyLiveFeeds(data.feeds);
      }
      setMyCreationId(job.creationId || data.world?.myCreationId || myCreationId);
      applyMergedWorldSnapshot();
      readyCreation =
        job.creation || worldData?.creations?.find((c) => c.id === myCreationId) || null;
      if (readyCreation) {
        if (getSignedInUser()) {
          const pinTag = activeRoomPin !== "PUBLIC" ? activeRoomPin : "";
          void saveCloudCreation(readyCreation, pinTag ? "private" : "public", pinTag);
        } else if (activeRoomPin !== "PUBLIC") {
          showToast(`"${readyCreation.name}" tersimpan otomatis di PIN ${activeRoomPin}!`, 4800);
        } else {
          showToast("Karya selesai! Masuk Google atau buat PIN agar tersimpan di perangkat lain.", 5600);
        }
      }
      uiState = "ready";
      syncDockUI();
      return;
    }

    if (job.status === "failed") {
      stopJobTracking();
      sculptBtn.disabled = false;
      if (job.creationId) {
        setMyCreationId(job.creationId);
        uiState = "placed";
        syncDockUI();
        return;
      }
      uiState = "composing";
      syncDockUI();
      showFormError(job.error || "Could not build that right now — try again.");
      return;
    }

    activeJob = { ...job };
    renderActiveJobLabel();
  } catch {
    // ignore transient poll hiccups; next tick or WS broadcast will recover
  } finally {
    jobPollInFlight = false;
  }
}

function startTrackingJob(jobInfo) {
  stopJobTracking();
  activeJob = { ...jobInfo };
  uiState = "building";
  syncDockUI();

  jobPollInterval = setInterval(() => {
    if (uiState === "building" && activeJob) {
      pollActiveJob();
    }
  }, 2500);
}

// Dynamically resize the 3D staked plot on the island as the visitor describes tiny vs colossal subjects!
promptInput.addEventListener("input", () => {
  engine.setPreviewPrompt(promptInput.value);
});

// 1. Click "+ Add" -> pick where on the island it will go
addBtn.addEventListener("click", () => {
  if (engine.isFirstPerson()) {
    engine.setDragMode("pan");
  }
  if (activeRoomPin === "PUBLIC" && myCreationId) {
    uiState = "placed";
    syncDockUI();
    return;
  }
  hoverCard.hidden = true;
  engine.setPreviewPrompt(promptInput.value);
  uiState = "picking";
  syncDockUI();
});

cancelPickBtn.addEventListener("click", () => {
  chosenSpot = null;
  uiState = "idle";
  syncDockUI();
});

moveSpotBtn.addEventListener("click", () => {
  uiState = "picking";
  syncDockUI();
});

closeBuilderBtn.addEventListener("click", () => {
  hideError();
  chosenSpot = null;
  uiState = "idle";
  syncDockUI();
});

window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (
      characterBuilder?.isOpen?.() ||
      (avatarDialog &&
        (avatarDialog.open || (e.target instanceof Node && avatarDialog.contains(e.target)))) ||
      (npcDialog &&
        (npcDialog.open || (e.target instanceof Node && npcDialog.contains(e.target)))) ||
      (pinDialog &&
        (pinDialog.open || (e.target instanceof Node && pinDialog.contains(e.target)))) ||
      performance.now() - lastAvatarDialogCloseMs < 80
    ) {
      return;
    }
    if (uiState === "picking" || uiState === "composing") {
      e.preventDefault();
      hideError();
      chosenSpot = null;
      uiState = "idle";
      syncDockUI();
    } else if (engine.isFirstPerson()) {
      e.preventDefault();
      hoverCard.hidden = true;
      engine.setDragMode("pan");
    } else if (pendingEnterBuildingId) {
      pendingEnterBuildingId = null;
      if (interactPromptBtn && !activeInteractionPrompt) {
        interactPromptBtn.hidden = true;
      }
    }
  }
});

worldCanvas.addEventListener("pointerleave", () => {
  hoverCard.hidden = true;
});

readyGotoBtn.addEventListener("click", () => {
  const focusId = readyCreation?.id || myCreationId;
  if (!focusId) return;
  hoverCard.hidden = true;
  uiState = activeRoomPin === "PUBLIC" ? "placed" : "idle";
  syncDockUI();
  engine.focusCreationById(focusId);
  const mine = worldData?.creations?.find((c) => c.id === focusId) || readyCreation;
  if (mine) {
    const desc = mine.description || mine.behavior?.statusLine || "";
    showToast(desc ? `${mine.name} — ${desc}` : mine.name, 4600);
  }
});

locateMineBtn.addEventListener("click", () => {
  if (!myCreationId) return;
  hoverCard.hidden = true;
  engine.focusCreationById(myCreationId);
  const mine = worldData?.creations?.find((c) => c.id === myCreationId);
  if (mine) {
    const desc = mine.description || mine.behavior?.statusLine || "";
    showToast(desc ? `${mine.name} — ${desc}` : mine.name);
  }
});

async function resizeImageFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Unsupported image format"));
      img.onload = () => {
        const maxSide = 960;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const c = document.createElement("canvas");
        c.width = Math.max(1, width);
        c.height = Math.max(1, height);
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL("image/jpeg", 0.86));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function showFormError(msg) {
  formError.textContent = msg;
  formError.hidden = false;
}

function hideError() {
  formError.hidden = true;
}

async function handleSelectedFile(file) {
  if (!file || !file.type.startsWith("image/")) {
    showFormError("Choose a PNG, JPG, or WebP image.");
    return;
  }
  hideError();
  try {
    selectedImageDataUrl = await resizeImageFile(file);
    dropPreviewImg.src = selectedImageDataUrl;
    dropEmpty.hidden = true;
    dropPreviewWrap.hidden = false;
  } catch (err) {
    showFormError(err.message || "Could not process that image.");
  }
}

imageInput.addEventListener("change", () => {
  const file = imageInput.files?.[0];
  if (file) handleSelectedFile(file);
});

clearImageBtn.addEventListener("click", (e) => {
  e.preventDefault();
  e.stopPropagation();
  selectedImageDataUrl = null;
  imageInput.value = "";
  dropPreviewImg.removeAttribute("src");
  dropPreviewWrap.hidden = true;
  dropEmpty.hidden = false;
});

dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropZone.classList.add("dragover");
});
dropZone.addEventListener("dragleave", () => {
  dropZone.classList.remove("dragover");
});
dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("dragover");
  const file = e.dataTransfer?.files?.[0];
  if (file) handleSelectedFile(file);
});

window.addEventListener("paste", (e) => {
  if (uiState !== "composing") return;
  const items = e.clipboardData?.items || [];
  for (const item of items) {
    if (item.type.startsWith("image/")) {
      const f = item.getAsFile();
      if (f) handleSelectedFile(f);
      break;
    }
  }
});

// Enqueue build into the multi-user workshop queue -> close builder immediately so visitor can explore while watching live build stages!
sculptBtn.addEventListener("click", async () => {
  if (uiState === "building") return;
  hideError();
  const prompt = promptInput.value.trim();
  if (!prompt && !selectedImageDataUrl) {
    showFormError("Add a photo or short description first.");
    return;
  }

  engine.setPreviewPrompt(prompt);
  const spotX = chosenSpot?.x ?? null;
  const spotZ = chosenSpot?.z ?? null;

  uiState = "building";
  sculptBtn.disabled = true;
  buildingPillLabel.textContent = "Approving query…";
  if (buildingPillSub) {
    buildingPillSub.textContent = "Being built with Gemini 4 Hydrogen";
  }
  syncDockUI();

  try {
    const res = await fetch("/api/build", {
      method: "POST",
      headers: buildVisitorHeaders({
        "content-type": "application/json",
        "x-meadow-client": "1",
      }),
      body: JSON.stringify({
        prompt,
        imageDataUrl: selectedImageDataUrl || undefined,
        x: spotX,
        z: spotZ,
        ...(activeRoomPin !== "PUBLIC" ? { roomPin: activeRoomPin } : {}),
      }),
    });
    const data = await res.json();
    if (data?.visitorToken) storeVisitorToken(data.visitorToken);

    if (!res.ok || !data.ok) {
      sculptBtn.disabled = false;
      if (activeRoomPin === "PUBLIC" && data.alreadyPlaced && data.myCreationId) {
        myCreationId = data.myCreationId;
        uiState = "placed";
        syncDockUI();
        return;
      }
      uiState = "composing";
      syncDockUI();
      showFormError(data.error || "Could not build that right now — try again.");
      return;
    }

    if (data.job) {
      startTrackingJob(data.job);
      return;
    }

    // Direct synchronous fallback if ever returned
    sculptBtn.disabled = false;
    serverWorldData = data.world;
    setMyCreationId(data.creation.id);
    readyCreation = data.creation;
    if (data.feeds) engine.applyLiveFeeds(data.feeds);
    applyMergedWorldSnapshot();
    if (readyCreation && getSignedInUser()) {
      const pinTag = activeRoomPin !== "PUBLIC" ? activeRoomPin : "";
      void saveCloudCreation(readyCreation, pinTag ? "private" : "public", pinTag);
    }
    uiState = "ready";
    syncDockUI();
  } catch {
    sculptBtn.disabled = false;
    uiState = "composing";
    syncDockUI();
    showFormError("Network hiccup while building — try again.");
  }
});

promptInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sculptBtn.click();
  }
});

async function refreshLiveFeeds() {
  try {
    const res = await fetch("/api/feeds");
    if (!res.ok) return;
    const data = await res.json();
    if (data.ok && data.feeds) {
      engine.applyLiveFeeds(data.feeds);
    }
  } catch {
    // ignore transient feed errors
  }
}

async function refreshDailyEligibility() {
  if (isOgCapture || uiState === "building" || uiState === "ready") return;
  try {
    const worldUrl =
      activeRoomPin !== "PUBLIC"
        ? `/api/world?pin=${encodeURIComponent(activeRoomPin)}`
        : "/api/world";
    const res = await fetch(worldUrl, {
      headers: buildVisitorHeaders(),
    });
    if (!res.ok) return;
    const latest = await res.json();
    if (latest?.visitorToken) storeVisitorToken(latest.visitorToken);
    serverWorldData = latest;
    if (latest.myCreationId && activeRoomPin === "PUBLIC") {
      setMyCreationId(latest.myCreationId);
    }
    applyMergedWorldSnapshot();
    if (latest.myActiveJob && (activeRoomPin !== "PUBLIC" || !myCreationId)) {
      startTrackingJob(latest.myActiveJob);
    } else if (activeRoomPin === "PUBLIC" && !myCreationId && uiState === "placed") {
      uiState = "idle";
      syncDockUI();
    }
  } catch {
    // ignore transient network errors
  }
}

document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    if (uiState === "building" && activeJob) {
      pollActiveJob();
    } else {
      refreshDailyEligibility();
    }
  }
});

function handleWorldMessage(msg) {
  if (!msg || typeof msg !== "object") return;
  if (msg.type === "queue_tick" && activeJob && uiState === "building") {
    const qIdx = Array.isArray(msg.queuedIds) ? msg.queuedIds.indexOf(activeJob.jobId) : -1;
    const activeEntry = Array.isArray(msg.sculpting)
      ? msg.sculpting.find((s) => s.jobId === activeJob.jobId)
      : null;
    if (qIdx >= 0) {
      activeJob.status = "queued";
      activeJob.phase = "queued";
      activeJob.position = qIdx + 1;
      renderActiveJobLabel();
    } else if (activeEntry) {
      activeJob.status = "sculpting";
      if (activeEntry.phase) {
        activeJob.phase = activeEntry.phase;
      } else if (activeJob.phase === "queued") {
        activeJob.phase = "sculpting";
      }
      activeJob.position = 0;
      renderActiveJobLabel();
    }
    pollActiveJob();
    return;
  }

  if ((msg.type === "creation_placed" || msg.type === "world_updated") && msg.world) {
    const msgPin = normalizePinCode(msg.roomPin || msg.world?.roomPin || "PUBLIC");
    if (msgPin !== activeRoomPin) return;
    serverWorldData = msg.world;
    applyMergedWorldSnapshot();
    if (uiState === "building" && activeJob) {
      pollActiveJob();
    } else if (uiState === "placed" || uiState === "ready") {
      syncDockUI();
    }
    refreshLiveFeeds();

    if (
      msg.type === "creation_placed" &&
      msg.creation &&
      msg.creation.id !== myCreationId &&
      uiState !== "building"
    ) {
      const label =
        activeRoomPin !== "PUBLIC" ? `ruang PIN ${activeRoomPin}` : "Higayon Island";
      showToast(`Seseorang menambahkan "${msg.creation.name}" ke ${label}!`, 4200);
    }
  }
}

if (!isOgCapture) {
  mpClient = createMultiplayerClient({
    multiplayerEnabled: !isOgCapture,
    getLocalPose: () => engine?.getLocalMultiplayerPose?.(),
    getLocalProfile: () => engine?.getLocalAppearance?.(),
    getRoomPin: () => activeRoomPin,
    getExtraHeaders: () => buildVisitorHeaders(),
    onWorldMessage: handleWorldMessage,
    onWelcome(msg) {
      connectedPeers.clear();
      const players = Array.isArray(msg?.players) ? msg.players : [];
      for (const p of players) {
        if (p?.id) connectedPeers.set(p.id, p);
      }
      engine?.syncMultiplayerWelcome?.(players);
      if (typeof msg?.onlineCount === "number") {
        updateOnlinePill(msg.onlineCount);
      }
      renderPinMembersList();
    },
    onPeerJoin(player, msg) {
      if (player?.id) connectedPeers.set(player.id, player);
      engine?.upsertRemotePlayer?.(player);
      if (typeof msg?.onlineCount === "number") {
        updateOnlinePill(msg.onlineCount);
      }
      renderPinMembersList();
    },
    onPeerPose(poseMsg) {
      engine?.updateRemotePlayerPose?.(poseMsg);
    },
    onPeerProfile(profileMsg) {
      if (profileMsg?.id && connectedPeers.has(profileMsg.id)) {
        const prev = connectedPeers.get(profileMsg.id);
        connectedPeers.set(profileMsg.id, {
          ...prev,
          name: profileMsg.name || prev.name,
          appearance: profileMsg.appearance || prev.appearance,
        });
        renderPinMembersList();
      }
      engine?.updateRemotePlayerProfile?.(profileMsg);
    },
    onPeerEmote(emoteMsg) {
      engine?.triggerRemotePlayerEmote?.(emoteMsg);
    },
    onPeerLeave(id, msg) {
      if (id) connectedPeers.delete(id);
      engine?.removeRemotePlayer?.(id);
      if (typeof msg?.onlineCount === "number") {
        updateOnlinePill(msg.onlineCount);
      }
      renderPinMembersList();
    },
    onOnlineCountChange(count) {
      updateOnlinePill(count);
      renderPinMembersList();
    },
  });
}

window.__geminIslandMp = mpClient;

async function initWorld() {
  updatePinRoomUI();
  if (!isOgCapture && activeRoomPin !== "PUBLIC") {
    const joinedOk = await joinPinRoomFlow(activeRoomPin, {
      silent: true,
      allowDuringBoot: true,
      allowRestoreIfMissing: getCloudCreationsForPin(activeRoomPin).length > 0,
    });
    if (joinedOk) {
      showToast(`Terhubung kembali ke PIN ${activeRoomPin} (${activeRoomName})`, 4000);
      refreshLiveFeeds();
      setInterval(refreshLiveFeeds, 90_000);
      setInterval(refreshDailyEligibility, 10 * 60_000);
      return;
    }
    persistActiveRoomPin("PUBLIC");
    activeRoomName = "Pulau Umum Bersama";
    mpClient?.setRoomPin?.("PUBLIC");
    showToast("PIN sebelumnya tidak ditemukan — kembali ke Pulau Umum.", 4200);
  }

  try {
    const res = await fetch("/api/world", {
      headers: buildVisitorHeaders(),
    });
    if (res.ok) {
      serverWorldData = await res.json();
      if (serverWorldData?.visitorToken) storeVisitorToken(serverWorldData.visitorToken);
      if (serverWorldData?.myCreationId && activeRoomPin === "PUBLIC") {
        setMyCreationId(serverWorldData.myCreationId);
      }
      applyMergedWorldSnapshot();
      if (!isOgCapture) {
        if (
          activeRoomPin === "PUBLIC" &&
          myCreationId &&
          worldData?.creations?.some((c) => c.id === myCreationId)
        ) {
          uiState = "placed";
          syncDockUI();
        } else if (serverWorldData?.myActiveJob) {
          startTrackingJob(serverWorldData.myActiveJob);
        } else {
          uiState = "idle";
          syncDockUI();
        }
      }
    }
  } catch (err) {
    console.error("Failed to fetch initial world:", err);
  }

  refreshLiveFeeds();
  if (!isOgCapture) {
    setInterval(refreshLiveFeeds, 90_000);
    setInterval(refreshDailyEligibility, 10 * 60_000);
  }
}

initWorld();
