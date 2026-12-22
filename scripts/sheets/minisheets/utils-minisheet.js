// ─── MINISHEETS ──────────────────────────────────────────────────────────────

const _minisheets = new Set();

/** Keeps a minisheet, so a change of setting can render it again. */
export function trackMinisheet(minisheet) {
  _minisheets.add(minisheet);
}

/** Renders the open minisheets again, after a setting that changes their look. */
export function renderMinisheets() {
  for (const minisheet of _minisheets) minisheet.render();
}

// ─── MACROBAR ────────────────────────────────────────────────────────────────

function hideMacrobar() {
  const hotbar = document.getElementById("hotbar");
  if (hotbar) hotbar.style.display = "none";
}

function showMacrobar() {
  const hotbar = document.getElementById("hotbar");
  if (!hotbar) return;
  hotbar.style.transition = "";
  hotbar.style.transform = "";
  hotbar.style.display = "";
}

// ─── MINISHEET COLLAPSE STATE ─────────────────────────────────────────────────

function isMinisheetCollapsed() {
  return game.user.getFlag("daggerheart-sleek-ui", "minisheetCollapsed") ?? false;
}

function setMinisheetCollapsed(value) {
  if (_active) _active.collapsed = value;
  game.user.setFlag("daggerheart-sleek-ui", "minisheetCollapsed", value);
}

export function triggerMinisheetToggle() {
  const toggleBtn = document.getElementById("minisheet-toggle-btn");
  if (toggleBtn) {
    toggleBtn.click();
    return;
  }
  document.querySelector("#sleek-ui-sheet .toggle-minisheet.close")?.click();
}

export function registerMinisheetKeybinding() {
  game.keybindings.register("daggerheart-sleek-ui", "toggleMinisheet", {
    name: "daggerheart-sleek-ui.keybindings.toggleMinisheet",
    editable: [{ key: "KeyC", modifiers: ["Alt"] }],
    onDown: () => triggerMinisheetToggle(),
  });
}

// ─── MINISHEET PLACEMENT ─────────────────────────────────────────────────────
// With "Keep macro bar visible" on, the minisheet sits above the macro bar, with a single open/close
// button beside the bar. With it off, the minisheet and the macro bar take each other's place.

const MACROBAR_GAP = 8; // same as between the macro slots

let _active = null; // { element, collapsed, onOpen, onClose, timer }

/**
 * Places a minisheet that was just rendered and adds its open/close button. Call it on every render.
 * @param {HTMLElement} element The minisheet's container
 * @param {object} [options]
 * @param {Function} [options.onOpen] Called after the user opens the minisheet
 * @param {Function} [options.onClose] Called after the user closes the minisheet, once it is out of view
 * @returns {boolean} Whether the minisheet is open
 */
export function presentMinisheet(element, { onOpen, onClose } = {}) {
  if (_active?.element !== element) {
    clearTimeout(_active?.timer);
    _active = { element, collapsed: isMinisheetCollapsed() };
  }
  Object.assign(_active, { onOpen, onClose });
  refreshMinisheetPlacement();
  return !_active.collapsed;
}

/** Gives the macro bar back when a minisheet is removed. Does nothing for a minisheet that isn't the one on screen. */
export function dismissMinisheet(element) {
  if (!element || _active?.element !== element) return;
  clearTimeout(_active.timer);
  _active = null;
  _removeToggleButtons();
  showMacrobar();
}

export function refreshMinisheetPlacement() {
  if (!_active) return;
  const { element, collapsed } = _active;

  element.style.transition = "none";
  _removeToggleButtons();

  if (_keepsMacrobar()) {
    showMacrobar();
    _placeAboveMacrobar();
    _setAboveState();
    _addMacrobarButton();
    return;
  }

  element.classList.remove("above-hotbar");
  Object.assign(element.style, { left: "50%", bottom: "0", opacity: "", visibility: "" });
  _addCloseButton();

  if (collapsed) {
    element.style.transform = _loweredTransform(element);
    showMacrobar();
    _addMacrobarButton();
  } else {
    element.style.transform = "translateX(-50%)";
    hideMacrobar();
  }
}

/** Keeps the minisheet in place when the window, the sidebar or the macro bar change. */
export function registerMinisheetPlacement() {
  window.addEventListener("resize", _placeAboveMacrobar);

  const observer = new ResizeObserver(_placeAboveMacrobar);
  const observe = () => {
    observer.disconnect();
    for (const id of ["ui-bottom", "resources", "hotbar", "action-bar"]) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
  };
  observe();

  // The Fear tracker can be docked above the macro bar, or taken away, at any time
  const bottom = document.getElementById("ui-bottom");
  if (bottom) {
    new MutationObserver(() => {
      observe();
      _placeAboveMacrobar();
    }).observe(bottom, { childList: true });
  }

  // Foundry moves the macro bar sideways, with an animation, to keep it clear of the sidebar
  document.addEventListener("transitionend", (event) => {
    if (event.target.id === "hotbar") _placeAboveMacrobar();
  });

  // Changing pages rebuilds the macro bar, which removes our button
  Hooks.on("renderHotbar", () => {
    observe();
    if (!_active) return;
    if (_keepsMacrobar() || _active.collapsed) _addMacrobarButton();
    _placeAboveMacrobar();
  });
}

function _keepsMacrobar() {
  return game.settings.get("daggerheart-sleek-ui", "keepMacrobar");
}

function _placeAboveMacrobar() {
  if (!_active || !_keepsMacrobar()) return;
  const { element } = _active;
  element.classList.add("above-hotbar");

  const slots = document.getElementById("action-bar");
  const bar = slots?.getBoundingClientRect();
  if (!bar?.height) {
    Object.assign(element.style, { left: "50%", bottom: `${MACROBAR_GAP}px` });
    return;
  }

  // The slots grow and shrink with Foundry's interface scale, so the gap follows them
  const gap = MACROBAR_GAP * (bar.height / slots.offsetHeight);

  // The system can dock the Fear tracker right above the macro bar
  const fear = document.querySelector("#ui-bottom #resources")?.getBoundingClientRect();
  const top = fear?.height ? Math.min(bar.top, fear.top) : bar.top;
  element.style.left = `${bar.left + bar.width / 2}px`;
  element.style.bottom = `${window.innerHeight - top + gap}px`;
}

function _setAboveState() {
  const { element, collapsed } = _active;
  element.style.transform = `translateX(-50%) translateY(${collapsed ? 24 : 0}px)`;
  element.style.opacity = collapsed ? "0" : "1";
  element.style.visibility = collapsed ? "hidden" : "visible";
}

function _loweredTransform(element) {
  return `translateX(-50%) translateY(${element.offsetHeight + 58}px)`;
}

function _openMinisheet() {
  const state = _active;
  if (!state) return;
  const wasClosing = !!state.timer; // reopened before onClose ran
  clearTimeout(state.timer);
  state.timer = null;
  setMinisheetCollapsed(false);

  if (_keepsMacrobar()) {
    state.element.style.transition = "transform 0.3s ease, opacity 0.2s ease, visibility 0.3s";
    _setAboveState();
    _addMacrobarButton();
  } else {
    document.getElementById("minisheet-toggle-btn")?.remove();
    hideMacrobar();
    state.element.style.transition = "transform 0.3s ease";
    state.element.style.transform = "translateX(-50%)";
  }
  if (!wasClosing) state.onOpen?.();
}

function _closeMinisheet() {
  const state = _active;
  if (!state) return;
  clearTimeout(state.timer);
  setMinisheetCollapsed(true);

  const above = _keepsMacrobar();
  if (above) {
    state.element.style.transition = "transform 0.3s ease, opacity 0.2s ease, visibility 0.3s";
    _setAboveState();
    _addMacrobarButton();
  } else {
    state.element.style.transition = "transform 0.3s ease";
    state.element.style.transform = _loweredTransform(state.element);
  }

  state.timer = setTimeout(() => {
    state.timer = null;
    state.onClose?.();
    if (above) return;
    _addMacrobarButton();
    _raiseMacrobar();
  }, 300);
}

function _raiseMacrobar() {
  const hotbar = document.getElementById("hotbar");
  if (!hotbar) return;
  hotbar.style.transition = "none";
  hotbar.style.transform = "translateY(100%)";
  hotbar.style.display = "";
  hotbar.offsetHeight; // applies the starting position before animating
  hotbar.style.transition = "transform 0.3s ease";
  hotbar.style.transform = "translateY(0)";
}

// ─── OPEN AND CLOSE BUTTONS ──────────────────────────────────────────────────

function _createToggleButton(opens, onClick) {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.classList.add("toggle-minisheet");
  btn.dataset.tooltip = game.i18n.localize(`daggerheart-sleek-ui.minisheet.${opens ? "open" : "close"}`);
  btn.innerHTML = `<i class="fa-solid ${opens ? "fa-chevron-up" : "fa-chevron-down"}"></i>`;
  btn.addEventListener("click", onClick);
  return btn;
}

/** The button beside the macro bar. It opens the minisheet, or closes it when both are visible. */
function _addMacrobarButton() {
  document.getElementById("minisheet-toggle-btn")?.remove();
  const opens = _active.collapsed;
  const btn = _createToggleButton(opens, opens ? _openMinisheet : _closeMinisheet);
  btn.id = "minisheet-toggle-btn";
  document.getElementById("hotbar")?.appendChild(btn);
}

/** The button beside the minisheet, used while the macro bar is hidden. */
function _addCloseButton() {
  const root = _active.element.querySelector(".scene-environ-minisheets") ?? _active.element.querySelector(".minisheet");
  if (!root) return;
  const btn = _createToggleButton(false, _closeMinisheet);
  btn.classList.add("close");
  root.appendChild(btn);
}

function _removeToggleButtons() {
  document.getElementById("minisheet-toggle-btn")?.remove();
  document.querySelector("#sleek-ui-sheet .toggle-minisheet.close")?.remove();
}
