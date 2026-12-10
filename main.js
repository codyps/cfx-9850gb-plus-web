import init, { WebEmulator } from "./pkg/hcd62121.js";

const WIDTH = 128;
const HEIGHT = 64;
const CYCLES_PER_FRAME = Math.floor(4_300_000 / 60);
const TAP_FRAMES = 2;
const ALPHA_INDEX = 7;
const ALPHA_BIT = 0x40;

// Palette as 0xAABBGGRR (little-endian RGBA for ImageData).
const COLORS = [
  [0xbb, 0xdd, 0xaa],
  [0x22, 0x55, 0xaa],
  [0x22, 0xaa, 0x55],
  [0xff, 0x55, 0x22],
].map(([r, g, b]) => (0xff000000 | (b << 16) | (g << 8) | r) >>> 0);

// label, shift legend, alpha letter, x, y, w, h (in a 6x9 grid), KO index, bit
const k = (label, shift, alpha, x, y, w, h, index, bit) => ({
  label, shift, alpha, x, y, w, h, index, bit,
});

const BUTTONS = [
  k("F1", "TRACE", "", 0, 0, 1, 1, 9, 0x40),
  k("F2", "ZOOM", "", 1, 0, 1, 1, 9, 0x20),
  k("F3", "V-WIN", "", 2, 0, 1, 1, 9, 0x10),
  k("F4", "SKETCH", "", 3, 0, 1, 1, 9, 0x08),
  k("F5", "G-SOLV", "", 4, 0, 1, 1, 9, 0x04),
  k("F6", "G↔T", "", 5, 0, 1, 1, 9, 0x02),
  k("SHIFT", "", "", 0, 1, 1, 1, 8, 0x40),
  k("OPTN", "", "", 1, 1, 1, 1, 8, 0x20),
  k("VARS", "PRGM", "", 2, 1, 1, 1, 8, 0x10),
  k("MENU", "SET UP", "", 3, 1, 1, 1, 8, 0x08),
  k("UP", "", "", 4.5, 1.0, 1.0, 0.7, 8, 0x02),
  k("ALPHA", "A-LOCK", "", 0, 2, 1, 1, 7, 0x40),
  k("χ²", "√", "", 1, 2, 1, 1, 7, 0x20),
  k("^", "ˣ√", "θ", 2, 2, 1, 1, 7, 0x10),
  k("EXIT", "QUIT", "", 3, 2, 1, 1, 7, 0x08),
  k("LEFT", "", "", 4.0, 1.7, 1.0, 0.7, 8, 0x04),
  k("RIGHT", "", "", 5.0, 1.7, 1.0, 0.7, 7, 0x02),
  k("DOWN", "", "", 4.5, 2.4, 1.0, 0.6, 7, 0x04),
  k("X,θ,T", "", "A", 0, 3, 1, 1, 6, 0x40),
  k("LOG", "10ˣ", "B", 1, 3, 1, 1, 6, 0x20),
  k("LN", "eˣ", "C", 2, 3, 1, 1, 6, 0x10),
  k("SIN", "sin⁻¹", "D", 3, 3, 1, 1, 6, 0x08),
  k("COS", "cos⁻¹", "E", 4, 3, 1, 1, 6, 0x04),
  k("TAN", "tan⁻¹", "F", 5, 3, 1, 1, 6, 0x02),
  k("a b/c", "d/c", "G", 0, 4, 1, 1, 5, 0x40),
  k("F↔D", "", "H", 1, 4, 1, 1, 5, 0x20),
  k("(", "", "I", 2, 4, 1, 1, 5, 0x10),
  k(")", "χ⁻¹", "J", 3, 4, 1, 1, 5, 0x08),
  k(",", "", "K", 4, 4, 1, 1, 5, 0x04),
  k("→", "", "L", 5, 4, 1, 1, 5, 0x02),
  // Bottom four rows: five equal columns spanning the full keypad width.
  k("7", "", "M", 0, 5, 1.2, 1, 4, 0x40),
  k("8", "", "N", 1.2, 5, 1.2, 1, 4, 0x20),
  k("9", "", "O", 2.4, 5, 1.2, 1, 4, 0x10),
  k("DEL", "INS", "", 3.6, 5, 1.2, 1, 4, 0x08),
  k("AC/ON", "OFF", "", 4.8, 5, 1.2, 1, 0, 0x01),
  k("4", "", "P", 0, 6, 1.2, 1, 3, 0x40),
  k("5", "", "Q", 1.2, 6, 1.2, 1, 3, 0x20),
  k("6", "", "R", 2.4, 6, 1.2, 1, 3, 0x10),
  k("*", "", "S", 3.6, 6, 1.2, 1, 3, 0x08),
  k("/", "", "T", 4.8, 6, 1.2, 1, 3, 0x04),
  k("1", "", "U", 0, 7, 1.2, 1, 2, 0x40),
  k("2", "", "V", 1.2, 7, 1.2, 1, 2, 0x20),
  k("3", "", "W", 2.4, 7, 1.2, 1, 2, 0x10),
  k("+", "", "X", 3.6, 7, 1.2, 1, 2, 0x08),
  k("-", "", "Y", 4.8, 7, 1.2, 1, 2, 0x04),
  k("0", "", "Z", 0, 8, 1.2, 1, 1, 0x40),
  k(".", "SPACE", "", 1.2, 8, 1.2, 1, 1, 0x20),
  k("EXP", "π", "", 2.4, 8, 1.2, 1, 1, 0x10),
  k("(-)", "ANS", "", 3.6, 8, 1.2, 1, 1, 0x08),
  k("EXE", "↵", "", 4.8, 8, 1.2, 1, 1, 0x04),
];

// Small non-letter labels that can use more of their key.
const LARGE_GLYPHS = new Set([
  "→", "(", ")", ",", ".", "-", "+", "*", "/", "^", "(-)",
  "χ²", "χ⁻¹", "√", "ˣ√", "F↔D",
]);

// Very small glyphs get another size step so they stay readable.
const TINY_GLYPHS = new Set(["-", ".", ",", "+", "*", "^"]);

const canvas = document.getElementById("lcd");
const keypadEl = document.getElementById("keypad");
const statusEl = document.getElementById("status");
const cpuInput = document.getElementById("cpu-rom");
const mainInput = document.getElementById("main-rom");
const resetBtn = document.getElementById("reset");
const clearBtn = document.getElementById("clear");
const editToggle = document.getElementById("edit-toggle");
const setupEl = document.getElementById("setup");
const dropzone = document.getElementById("dropzone");
const menuEl = document.getElementById("menu");
const menuButton = document.getElementById("menu-button");
const menuClose = document.getElementById("menu-close");
const chooseBtn = document.getElementById("choose");
const setupClose = document.getElementById("setup-close");
const modelEl = document.getElementById("model");

let emu = null;
let running = false;
let raf = 0;
let ctx = null;
let img = null;
let img32 = null;
let fb = new Uint8Array(WIDTH * HEIGHT);
let held = new Set();
let activePointers = new Map();
let taps = [];
let editMode = false;
let lastMatrix = new Uint8Array(12);
let buttonEls = [];
let cpuBytes = null;
let mainBytes = null;

// Small automation/debug surface (handy in the console and for checks).
window.hcd = {
  get pc() { return emu ? emu.pc() : null; },
  get matrix() { return Array.from(lastMatrix); },
  get held() { return [...held]; },
  get pointers() { return [...activePointers.values()]; },
  get editMode() { return editMode; },
  step(n = 1) {
    if (!emu) return;
    for (let i = 0; i < n; i++) if (!tick()) break;
    emu.copy_framebuffer(fb);
    render();
  },
};

const LETTERS = new Set(
  Array.from({ length: 26 }, (_, i) => `Key${String.fromCharCode(65 + i)}`),
);

function showSetup() {
  setupEl.hidden = false;
}

function hideSetup() {
  setupEl.hidden = true;
}

function setStatus(text, isError = false) {
  statusEl.textContent = text;
  statusEl.classList.toggle("error", isError);
  statusEl.hidden = text === "";
  if (isError) showSetup();
}

// --- keyboard matrix -------------------------------------------------------

function keyMatrix(code, shift) {
  switch (code) {
    case "Escape": return [0, 0x01];
    case "Enter": case "NumpadEnter": return [1, 0x04];
    case "Backquote": return [1, 0x08];
    case "PageDown": return [1, 0x10];
    case "Period": case "NumpadDecimal": case "Space": return [1, 0x20];
    case "Digit0": return shift ? [5, 0x08] : [1, 0x40];
    case "Numpad0": case "KeyZ": return [1, 0x40];
    case "Digit1": case "Numpad1": case "KeyU": return [2, 0x40];
    case "Digit2": case "Numpad2": case "KeyV": return [2, 0x20];
    case "Digit3": case "Numpad3": case "KeyW": return [2, 0x10];
    case "Equal": case "NumpadAdd": case "KeyX": return [2, 0x08];
    case "Minus": case "NumpadSubtract": case "KeyY": return [2, 0x04];
    case "Digit4": case "Numpad4": case "KeyP": return [3, 0x40];
    case "Digit5": case "Numpad5": case "KeyQ": return [3, 0x20];
    case "Digit6": return shift ? [7, 0x10] : [3, 0x10];
    case "Numpad6": case "KeyR": return [3, 0x10];
    case "NumpadMultiply": case "KeyS": return [3, 0x08];
    case "Slash": case "NumpadDivide": case "KeyT": return [3, 0x04];
    case "Digit7": case "Numpad7": case "KeyM": return [4, 0x40];
    case "Digit8": return shift ? [3, 0x08] : [4, 0x20];
    case "Numpad8": case "KeyN": return [4, 0x20];
    case "Digit9": return shift ? [5, 0x10] : [4, 0x10];
    case "Numpad9": case "KeyO": return [4, 0x10];
    case "Delete": return [4, 0x08];
    case "KeyL": return [5, 0x02];
    case "Comma": case "KeyK": return [5, 0x04];
    case "KeyJ": return [5, 0x08];
    case "KeyI": return [5, 0x10];
    case "KeyH": return [5, 0x20];
    case "KeyG": return [5, 0x40];
    case "KeyF": return [6, 0x02];
    case "KeyE": return [6, 0x04];
    case "KeyD": return [6, 0x08];
    case "KeyC": return [6, 0x10];
    case "KeyB": return [6, 0x20];
    case "KeyA": return [6, 0x40];
    case "ArrowRight": return [7, 0x02];
    case "ArrowDown": return [7, 0x04];
    case "Backspace": return [7, 0x08];
    case "PageUp": return [7, 0x10];
    case "Home": return [7, 0x20];
    case "CapsLock": return [7, 0x40];
    case "ArrowUp": return [8, 0x02];
    case "ArrowLeft": return [8, 0x04];
    case "Tab": case "ContextMenu": return [8, 0x08];
    case "F7": return [8, 0x10];
    case "F8": case "ControlLeft": return [8, 0x20];
    case "ControlRight": case "AltLeft": case "AltRight": return [8, 0x40];
    case "F6": return [9, 0x02];
    case "F5": return [9, 0x04];
    case "F4": return [9, 0x08];
    case "F3": return [9, 0x10];
    case "F2": return [9, 0x20];
    case "F1": return [9, 0x40];
    case "F12": return [11, 0x08];
    default: return null;
  }
}

function alphaTap(code, shift) {
  if (code === "Space") return [1, 0x20]; // "." with ALPHA is SPACE
  if (LETTERS.has(code)) return keyMatrix(code, shift);
  return null;
}

function buildMatrix() {
  const m = new Uint8Array(12);
  const shift = held.has("ShiftLeft") || held.has("ShiftRight");
  for (const code of held) {
    const p = keyMatrix(code, shift);
    if (p) m[p[0]] |= p[1];
  }
  for (const index of activePointers.values()) {
    const b = BUTTONS[index];
    if (b) m[b.index] |= b.bit;
  }
  return m;
}

function matricesEqual(a, b) {
  for (let i = 0; i < 12; i++) if (a[i] !== b[i]) return false;
  return true;
}

function enqueueAlpha(index, bit) {
  const alpha = new Uint8Array(12);
  alpha[ALPHA_INDEX] |= ALPHA_BIT;
  const key = new Uint8Array(12);
  key[index] |= bit;
  const zero = new Uint8Array(12);
  taps.push(
    { matrix: alpha, frames: TAP_FRAMES },
    { matrix: zero, frames: TAP_FRAMES },
    { matrix: key, frames: TAP_FRAMES },
    { matrix: zero, frames: TAP_FRAMES },
  );
}

function setEditMode(on) {
  editMode = on;
  if (!editMode) taps.length = 0;
  if (editToggle) editToggle.checked = editMode;
}

function toggleEdit() {
  setEditMode(!editMode);
}

// --- emulator loop ---------------------------------------------------------

// One emulated frame, including input.  Returns false when there is no
// emulator to run.
function tick() {
  if (!emu) return false;
  let matrix;
  if (taps.length) {
    const tap = taps[0];
    matrix = tap.matrix;
    if (--tap.frames <= 0) taps.shift();
  } else {
    matrix = buildMatrix();
  }
  if (!matricesEqual(matrix, lastMatrix)) {
    emu.set_matrix(matrix);
    lastMatrix = matrix;
  }
  emu.run(CYCLES_PER_FRAME);
  return true;
}

function frame() {
  if (!tick()) {
    running = false;
    raf = 0;
    return;
  }
  emu.copy_framebuffer(fb);
  render();
  raf = requestAnimationFrame(frame);
}

function render() {
  for (let i = 0; i < fb.length; i++) img32[i] = COLORS[fb[i]];
  ctx.putImageData(img, 0, 0);
  for (let i = 0; i < BUTTONS.length; i++) {
    const b = BUTTONS[i];
    buttonEls[i]?.classList.toggle(
      "pressed",
      (lastMatrix[b.index] & b.bit) !== 0,
    );
  }
}

// --- keypad ----------------------------------------------------------------

function buildKeypad() {
  keypadEl.replaceChildren();
  buttonEls = [];

  BUTTONS.forEach((b, i) => {
    const el = document.createElement("button");
    el.type = "button";
    el.className = "key";
    if (b.label === "SHIFT") el.classList.add("key-shift");
    if (b.label === "ALPHA") el.classList.add("key-alpha");
    if (b.y >= 5) el.classList.add("row-bottom");
    if (LARGE_GLYPHS.has(b.label)) el.classList.add("glyph");
    if (TINY_GLYPHS.has(b.label)) el.classList.add("tiny-glyph");
    el.style.left = `${(b.x / 6) * 100}%`;
    el.style.top = `${(b.y / 9) * 100}%`;
    el.style.width = `${(b.w / 6) * 100}%`;
    el.style.height = `${(b.h / 9) * 100}%`;
    el.setAttribute("aria-label", [b.label, b.shift, b.alpha].filter(Boolean).join(" "));

    const primary = document.createElement("span");
    primary.className = "primary";
    if (b.label === "a b/c") {
      primary.innerHTML =
        'a <span class="frac"><span class="num">b</span><span class="slash">⁄</span><span class="den">c</span></span>';
    } else {
      primary.textContent = b.label;
    }
    el.append(primary);
    if (b.shift) {
      const s = document.createElement("span");
      s.className = "shift";
      if (b.label === "a b/c" && b.shift === "d/c") {
        s.classList.add("frac");
        s.innerHTML =
          '<span class="frac"><span class="num">d</span><span class="slash">⁄</span><span class="den">c</span></span>';
      } else {
        s.textContent = b.shift;
      }
      el.append(s);
    }
    if (b.alpha) {
      const a = document.createElement("span");
      a.className = "alpha";
      a.textContent = b.alpha;
      el.append(a);
    }

    const release = (e) => activePointers.delete(e.pointerId);
    el.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      // Synthetic test pointers cannot be captured; real ones can, so a drag
      // off the button still releases it.
      if (e.isTrusted) {
        try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      }
      activePointers.set(e.pointerId, i);
    });
    el.addEventListener("pointerup", release);
    el.addEventListener("pointercancel", release);
    el.addEventListener("lostpointercapture", release);

    buttonEls.push(el);
    keypadEl.append(el);
  });
}

// --- ROM loading and persistence ------------------------------------------

function validate(cpu, main) {
  if (cpu.length !== 0x8000) {
    throw new Error(`The CPU ROM must be 32 KB; this one is ${cpu.length} bytes.`);
  }
  if (main.length !== 0x80000 && main.length !== 0x100000) {
    throw new Error(
      `The calculator ROM must be 512 KB or 1 MB; this one is ${main.length} bytes.`,
    );
  }
}

function start(cpu, main) {
  validate(cpu, main);
  if (emu) {
    emu.free();
    emu = null;
  }
  emu = new WebEmulator(cpu, main);
  held.clear();
  activePointers.clear();
  taps.length = 0;
  setEditMode(false);
  lastMatrix = new Uint8Array(12);
  fb.fill(0);
  cpuBytes = cpu;
  mainBytes = main;
  modelEl.textContent = emu.model();
  hideSetup();
  if (menuEl.open) menuEl.close();
  setStatus("");
  resetBtn.disabled = false;
  saveRoms(cpu, main);
  if (!running) {
    running = true;
    raf = requestAnimationFrame(frame);
  }
}

function stop() {
  if (raf) cancelAnimationFrame(raf);
  raf = 0;
  running = false;
  if (emu) {
    emu.free();
    emu = null;
  }
  cpuBytes = null;
  mainBytes = null;
  resetBtn.disabled = true;
  cpuInput.value = "";
  mainInput.value = "";
  held.clear();
  activePointers.clear();
  taps.length = 0;
  setEditMode(false);
  lastMatrix = new Uint8Array(12);
  fb.fill(0);
  render();
  showSetup();
  if (menuEl.open) menuEl.close();
  setStatus("Saved ROMs forgotten. Choose both ROMs to start again.");
}

// Minimal IndexedDB cache so the user does not reselect the ROMs each visit.
const DB_NAME = "hcd62121";
const STORE = "roms";

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) {
        req.result.createObjectStore(STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet(key) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const q = db.transaction(STORE, "readonly").objectStore(STORE).get(key);
    q.onsuccess = () => resolve(q.result);
    q.onerror = () => reject(q.error);
  });
}

async function idbPut(key, value) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function idbClear() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function saveRoms(cpu, main) {
  try {
    await idbPut("cpu", cpu);
    await idbPut("main", main);
  } catch {
    /* persistence is optional */
  }
}

// --- wiring ----------------------------------------------------------------

async function onFilesChanged() {
  try {
    if (cpuInput.files[0]) {
      cpuBytes = new Uint8Array(await cpuInput.files[0].arrayBuffer());
    }
    if (mainInput.files[0]) {
      mainBytes = new Uint8Array(await mainInput.files[0].arrayBuffer());
    }
    if (cpuBytes && mainBytes) {
      start(cpuBytes, mainBytes);
    } else {
      setStatus("Choose both the CPU ROM and the calculator ROM.");
    }
  } catch (e) {
    setStatus(e.message, true);
  }
}

async function onDropped(files) {
  try {
    let cpu = cpuBytes;
    let main = mainBytes;
    const bad = [];
    for (const file of files) {
      const data = new Uint8Array(await file.arrayBuffer());
      if (data.length === 0x8000) {
        cpu = data;
      } else if (data.length === 0x80000 || data.length === 0x100000) {
        main = data;
      } else {
        bad.push(`${file.name} (${data.length} bytes)`);
      }
    }
    if (bad.length) {
      setStatus(
        `Unexpected file size: ${bad.join(", ")}. The CPU ROM is 32 KB; the calculator ROM is 512 KB or 1 MB.`,
        true,
      );
      return;
    }
    if (!cpu || !main) {
      showSetup();
      setStatus("Drop both the CPU ROM (32 KB) and the calculator ROM (512 KB or 1 MB).");
      return;
    }
    cpuBytes = cpu;
    mainBytes = main;
    start(cpu, main);
  } catch (e) {
    setStatus(e.message, true);
  }
}

function setupCanvas() {
  ctx = canvas.getContext("2d", { alpha: false });
  img = ctx.createImageData(WIDTH, HEIGHT);
  img32 = new Uint32Array(img.data.buffer);
  for (let i = 3; i < img.data.length; i += 4) img.data[i] = 255;
  fb = new Uint8Array(WIDTH * HEIGHT);
}

async function fetchArray(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`);
  return new Uint8Array(await r.arrayBuffer());
}

async function boot() {
  await init();
  setupCanvas();
  buildKeypad();

  cpuInput.addEventListener("change", onFilesChanged);
  mainInput.addEventListener("change", onFilesChanged);
  resetBtn.addEventListener("click", () => {
    if (cpuBytes && mainBytes) {
      try {
        start(cpuBytes, mainBytes);
      } catch (e) {
        setStatus(e.message, true);
      }
    }
  });
  clearBtn.addEventListener("click", async () => {
    try { await idbClear(); } catch { /* ignore */ }
    stop();
  });
  editToggle.addEventListener("change", () => setEditMode(editToggle.checked));

  menuButton.addEventListener("click", () => menuEl.showModal());
  menuClose.addEventListener("click", () => menuEl.close());
  menuEl.addEventListener("click", (e) => {
    if (e.target === menuEl) menuEl.close();
  });
  chooseBtn.addEventListener("click", () => {
    menuEl.close();
    showSetup();
    setStatus("Choose your CPU ROM (32 KB) and calculator ROM (512 KB or 1 MB).");
  });
  setupClose.addEventListener("click", () => {
    hideSetup();
    setStatus("");
  });

  // Drag and drop anywhere; classify the files by size.
  let dragDepth = 0;
  window.addEventListener("dragenter", (e) => {
    e.preventDefault();
    dragDepth++;
    if (!setupEl.hidden) dropzone.classList.add("dragging");
  });
  window.addEventListener("dragover", (e) => e.preventDefault());
  window.addEventListener("dragleave", (e) => {
    e.preventDefault();
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) dropzone.classList.remove("dragging");
  });
  window.addEventListener("drop", async (e) => {
    e.preventDefault();
    dragDepth = 0;
    dropzone.classList.remove("dragging");
    const files = [...(e.dataTransfer?.files ?? [])];
    if (files.length) await onDropped(files);
  });

  window.addEventListener("keydown", (e) => {
    if (menuEl.open || !setupEl.hidden || !emu) return;
    if (e.code === "F9" && !e.repeat) {
      e.preventDefault();
      toggleEdit();
      return;
    }
    if (editMode && !e.repeat) {
      const shift = held.has("ShiftLeft") || held.has("ShiftRight");
      const pair = alphaTap(e.code, shift);
      if (pair) {
        e.preventDefault();
        enqueueAlpha(pair[0], pair[1]);
        return;
      }
    }
    if (keyMatrix(e.code, false)) e.preventDefault();
    if (!e.repeat) held.add(e.code);
  });
  window.addEventListener("keyup", (e) => held.delete(e.code));
  window.addEventListener("blur", () => {
    held.clear();
    activePointers.clear();
  });

  // Optional ?cpu=...&rom=... loading for self-hosted ROMs and local testing.
  const params = new URLSearchParams(location.search);
  const cpuUrl = params.get("cpu");
  const romUrl = params.get("rom");
  if (cpuUrl && romUrl) {
    try {
      const [cpu, main] = await Promise.all([fetchArray(cpuUrl), fetchArray(romUrl)]);
      start(cpu, main);
      return;
    } catch (e) {
      setStatus(`Could not load the URL ROMs: ${e.message}`, true);
    }
  }

  // Default: the local/bundled roms/ directory, if present.  It is tried
  // before IndexedDB so a checkout or a self-hosted deployment can drop the
  // dumps in roms/ and have the page start without a file picker.
  let bundled = null;
  try {
    bundled = await Promise.all([
      fetchArray("roms/hcd62121.bin"),
      fetchArray("roms/r27v802d-34.lsi2"),
    ]);
  } catch {
    /* no bundled ROMs; use the saved copies or the file inputs */
  }
  if (bundled) {
    try {
      start(bundled[0], bundled[1]);
      return;
    } catch (e) {
      setStatus(`The ROMs in roms/ are not valid: ${e.message}`, true);
      return;
    }
  }

  try {
    const cpu = await idbGet("cpu");
    const main = await idbGet("main");
    if (cpu && main) {
      start(new Uint8Array(cpu), new Uint8Array(main));
      return;
    }
  } catch {
    /* IndexedDB may be unavailable */
  }

  showSetup();
  setStatus("Choose your CPU ROM (32 KB) and calculator ROM (512 KB or 1 MB).");
}

boot().catch((e) => setStatus(`Failed to start: ${e.message}`, true));
