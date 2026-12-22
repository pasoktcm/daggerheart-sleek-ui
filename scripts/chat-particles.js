const MODULE = "daggerheart-sleek-ui";

/**
 * Fire embers on critical chat cards: a burst from the total when the roll arrives, then embers blown across the bottom.
 * Only the newest critical is animated, and only while it is in view.
 * The colors and opacities are the --sleekUI-*-ember variables in style.css. The movement is set here.
 */
const AMOUNT = 0.8;
const SIZE = 2;
const SPEED = 0.4;
const BURST_SPEED = 0.8;
const WIND = 1.2;
const HEIGHT = 1.5;

// The flying height is tuned on an attack card with this height, in pixels. Other cards scale it, so the fire fills the same share of them
const CARD_HEIGHT = 487;

const TAU = Math.PI * 2;
const random = (min, max) => min + Math.random() * (max - min);

/* ====================
   EFFECT
   ==================== */

/**
 * Plays the effect on a card.
 * @param {HTMLElement} card
 * @param {object} options
 * @param {boolean} options.burst     Start with the burst
 * @param {object} [options.previous] The effect of the same card before it was redrawn, to carry on from
 * @param {Function} options.onStop
 */
function playEmbers(card, { burst, previous, onStop }) {
  const addCanvas = (className) => {
    const canvas = document.createElement("canvas");
    canvas.className = className;
    card.prepend(canvas);
    return canvas.getContext("2d");
  };

  // The burst and the embers have a canvas each, so each fades as a whole
  const emberLayer = addCanvas("critical-embers");
  let burstLayer = burst || previous?.embers.some((ember) => ember.burst) ? addCanvas("critical-embers burst") : null;

  // From the hottest (just lit) to the coolest (burning out). The canvas turns any CSS color into a hex one
  const style = getComputedStyle(card);
  const colors = ["hot", "warm", "cool"].map((heat) => {
    emberLayer.fillStyle = style.getPropertyValue(`--sleekUI-color-ember-${heat}`).trim();
    return emberLayer.fillStyle;
  });

  const cursor = { active: false, x: 0, y: 0 };
  let width = 0;
  let height = 0;
  let resolution = 1;
  let request = 0;
  let last = 0;
  let due = 0;
  let visible = true;
  let stopped = false;

  const effect = {
    card,
    stop,
    embers: [],
    clock: previous?.clock ?? random(0, 50),
    // After a burst, the fire below builds up over a second
    fire: burst ? 0 : (previous?.fire ?? 1),
    get height() {
      return height;
    },
  };
  const { embers } = effect;

  // The interface can be scaled, and pointer positions are in screen pixels
  const getScale = () => card.getBoundingClientRect().width / card.offsetWidth || 1;

  const measure = () => {
    width = card.clientWidth;
    height = card.clientHeight;
    resolution = Math.min(3, (window.devicePixelRatio || 1) * getScale());
    for (const layer of [emberLayer, burstLayer]) {
      if (!layer) continue;
      layer.canvas.width = Math.round(width * resolution);
      layer.canvas.height = Math.round(height * resolution);
    }
  };

  // The wind never fully drops, and every few seconds a gust passes
  const getGust = (time) =>
    0.75 + 0.25 * Math.sin(time * 0.9) + 0.55 * Math.max(0, Math.sin(time * 0.47 + 1.3) * Math.sin(time * 1.31));

  // Lit along the bottom edge, and a little before the left side, so the wind carries them in
  const lightEmber = () => {
    const rise = (HEIGHT * height) / CARD_HEIGHT;
    embers.push({
      x: random(-0.45 * width, 0.95 * width),
      y: height + random(-6, 10),
      vx: random(20, 90) * WIND,
      vy: random(-90, -30) * rise,
      lift: (45 + 215 * Math.random() ** 1.6) * rise,
      drift: random(0.65, 1.35),
      size: Math.random() < 0.18 ? random(1.9, 2.8) : random(0.8, 1.7),
      phase: random(0, TAU),
      age: 0,
      life: random(1, 2.6),
    });
  };

  // Thrown in every direction from the roll's total
  const lightBurst = () => {
    const scale = getScale();
    const bounds = card.getBoundingClientRect();
    const total = (card.querySelector(".roll-result-container") ?? card).getBoundingClientRect();
    const x = (total.x + total.width / 2 - bounds.x) / scale;
    const y = (total.y + total.height / 2 - bounds.y) / scale;
    for (let i = 0; i < 80 * AMOUNT; i++) {
      const angle = random(0, TAU);
      const force = random(60, 380);
      embers.push({
        burst: true,
        x,
        y,
        vx: Math.cos(angle) * force,
        vy: Math.sin(angle) * force,
        lift: random(10, 60),
        drift: random(0.5, 1.1),
        size: random(0.6, 1.9),
        phase: random(0, TAU),
        age: 0,
        life: random(0.6, 1.6),
      });
    }
  };

  const drawHeat = (gust) => {
    const size = Math.min(130, height * 0.35);
    const gradient = emberLayer.createLinearGradient(0, height, 0, height - size);
    gradient.addColorStop(0, `${colors[2]}66`);
    gradient.addColorStop(0.45, `${colors[2]}1f`);
    gradient.addColorStop(1, `${colors[2]}00`);
    const flicker = 0.12 * Math.sin(effect.clock * 5.3) * Math.sin(effect.clock * 3.1);
    emberLayer.globalAlpha = effect.fire * (0.55 + flicker + 0.2 * (gust - 0.75));
    emberLayer.fillStyle = gradient;
    emberLayer.fillRect(0, height - size, width, size);
  };

  /** Moves an ember, and returns false once it is gone. */
  const moveEmber = (ember, step, gust) => {
    ember.age += step;
    if (ember.age >= ember.life || ember.x > width + 20 || ember.y < -20) return false;

    // Eddies: neighbours swirl together, instead of each ember wobbling on its own
    const { clock } = effect;
    const eddy = ember.burst ? 1 : height / CARD_HEIGHT;
    const swirl = Math.sin(ember.x * 0.021 + clock * 2.3) + Math.sin(ember.y * 0.034 - clock * 3.1 + ember.phase * 0.35);
    let windX = 165 * WIND * gust * ember.drift + swirl * 38;
    let windY = -ember.lift + Math.cos(ember.x * 0.027 - clock * 2.7 + ember.phase * 0.35) * 62 * eddy;

    // The cursor pushes them away
    if (cursor.active) {
      const dx = ember.x - cursor.x;
      const dy = ember.y - cursor.y;
      const distance = Math.hypot(dx, dy) || 1;
      const push = Math.max(0, 1 - distance / 70) * 420;
      windX += (dx / distance) * push;
      windY += (dy / distance) * push;
    }

    const ease = 1 - Math.exp(-3.4 * step);
    ember.vx += (windX - ember.vx) * ease;
    ember.vy += (windY - ember.vy) * ease;
    ember.x += ember.vx * step;
    ember.y += ember.vy * step;
    return true;
  };

  const drawEmber = (ember, speed) => {
    const layer = ember.burst ? burstLayer : emberLayer;
    const burnt = ember.age / ember.life;
    const flicker = 0.72 + 0.28 * Math.sin(ember.age * 23 + ember.phase) * Math.sin(ember.age * 11 + ember.phase * 2);
    const alpha = Math.min(1, ember.age / 0.08) * (1 - burnt) ** 0.7 * flicker;
    const size = ember.size * SIZE * (1 - 0.45 * burnt);
    // A short trail against its movement, longer when it goes faster
    const trail = 0.022 * Math.sqrt(speed);

    const stroke = (opacity, lineWidth, x, y) => {
      layer.globalAlpha = alpha * opacity;
      layer.lineWidth = lineWidth;
      layer.beginPath();
      layer.moveTo(ember.x, ember.y);
      layer.lineTo(x, y);
      layer.stroke();
    };
    layer.strokeStyle = colors[burnt < 0.22 ? 0 : burnt < 0.6 ? 1 : 2];
    stroke(0.13, size * 9, ember.x + 0.01, ember.y);
    stroke(0.25, size * 4.5, ember.x + 0.01, ember.y);
    stroke(1, size * 1.5, ember.x - ember.vx * trail, ember.y - ember.vy * trail);
  };

  const drawFrame = (now) => {
    request = 0;
    if (stopped) return;
    if (!card.isConnected) return stop();

    const elapsed = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    effect.clock += elapsed * SPEED;
    effect.fire = Math.min(1, effect.fire + elapsed);

    // The card grows and shrinks, such as when its sections open
    if (Math.abs(card.clientHeight - height) > 1 || Math.abs(card.clientWidth - width) > 1) measure();

    // The burst's canvas goes away with its last spark
    if (burstLayer && !embers.some((ember) => ember.burst)) {
      burstLayer.canvas.remove();
      burstLayer = null;
    }

    for (const layer of [emberLayer, burstLayer]) {
      if (!layer) continue;
      layer.setTransform(resolution, 0, 0, resolution, 0, 0);
      layer.clearRect(0, 0, width, height);
      layer.globalCompositeOperation = "lighter";
      layer.lineCap = "round";
    }

    const gust = getGust(effect.clock);
    drawHeat(gust);

    due += 105 * AMOUNT * gust * effect.fire * elapsed * SPEED;
    for (; due >= 1; due--) lightEmber();

    for (let i = embers.length - 1; i >= 0; i--) {
      const speed = embers[i].burst ? BURST_SPEED : SPEED;
      if (moveEmber(embers[i], elapsed * speed, gust)) drawEmber(embers[i], speed);
      else embers.splice(i, 1);
    }

    if (visible) request = requestAnimationFrame(drawFrame);
  };

  const viewObserver = new IntersectionObserver((entries) => {
    if (!card.isConnected) return stop();
    visible = entries.at(-1).isIntersecting;
    if (!visible || request || stopped) return;
    last = 0;
    request = requestAnimationFrame(drawFrame);
  });

  const onPointerMove = (event) => {
    const bounds = card.getBoundingClientRect();
    const scale = getScale();
    cursor.active = true;
    cursor.x = (event.clientX - bounds.x) / scale;
    cursor.y = (event.clientY - bounds.y) / scale;
  };
  const onPointerLeave = () => {
    cursor.active = false;
  };

  function stop() {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(request);
    viewObserver.disconnect();
    card.removeEventListener("pointermove", onPointerMove);
    card.removeEventListener("pointerleave", onPointerLeave);
    emberLayer.canvas.remove();
    burstLayer?.canvas.remove();
    onStop(effect);
  }

  card.addEventListener("pointermove", onPointerMove);
  card.addEventListener("pointerleave", onPointerLeave);
  measure();
  // The bottom edge is where the fire is, so the embers keep their distance to it when the card's height changed
  for (const ember of previous?.embers ?? []) embers.push({ ...ember, y: ember.y + height - previous.height });
  if (burst) lightBurst();
  viewObserver.observe(card);
  return effect;
}

/* ====================
   CHAT CARDS
   ==================== */

/** The effects being played. A message can be on screen more than once: in the sidebar, as a notification and in a pop-out. */
const playing = new Set();

/** The last effect that stopped, so a card that was redrawn can carry on from it. */
let stoppedLast = null;

/** The criticals that had their burst, and when. */
const bursts = new Map();

const isCritical = (message) => message.type === "dualityRoll" && message.system.roll?.isCritical && message.isContentVisible;

const getNewestCritical = () => game.messages.contents.findLast((message) => message.visible && isCritical(message));

function isEnabled() {
  return (
    game.settings.get(MODULE, "themeChat") &&
    game.settings.get(MODULE, "criticalParticles") &&
    !game.settings.get("core", "photosensitiveMode") &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function startEmbers(message, card) {
  if (!isEnabled() || !card.isConnected || !card.classList.contains("critical")) return;
  if (getNewestCritical()?.id !== message.id) return;
  if ([...playing].some((effect) => effect.card === card)) return;

  for (const effect of [...playing]) if (effect.messageId !== message.id) effect.stop();

  // The burst plays once, on every copy of the card that shows up with the first one
  if (!bursts.has(message.id)) bursts.set(message.id, Date.now());
  const burst = Date.now() - bursts.get(message.id) < 500;

  const previous = !burst && stoppedLast?.messageId === message.id ? stoppedLast : null;
  const effect = playEmbers(card, {
    burst,
    previous,
    onStop: (stopped) => {
      playing.delete(stopped);
      stoppedLast = stopped;
    },
  });
  effect.messageId = message.id;
  playing.add(effect);
}

/** Starts the effect once the card is really on screen. Until then it can be hidden, such as by a closed sidebar, or by Dice So Nice while the dice roll. */
function watchCard(message, card) {
  const viewObserver = new IntersectionObserver((entries) => {
    if (!entries.at(-1).isIntersecting || !card.offsetWidth) return;
    viewObserver.disconnect();
    startEmbers(message, card);
  });
  viewObserver.observe(card);
}

/** Moves the effect to the newest critical, or stops it when it was turned off. */
export function refreshChatParticles() {
  const message = isEnabled() ? getNewestCritical() : null;
  for (const effect of [...playing]) if (effect.messageId !== message?.id) effect.stop();
  if (!message) return;
  for (const card of document.querySelectorAll(`.chat-message[data-message-id="${message.id}"]`)) watchCard(message, card);
}

export function registerChatParticles() {
  // Criticals from before this session don't burst
  Hooks.once("setup", () => {
    for (const message of game.messages) if (isCritical(message)) bursts.set(message.id, 0);
  });

  Hooks.on("renderChatMessageHTML", (message, html) => {
    if (isCritical(message)) watchCard(message, html);
  });

  Hooks.on("deleteChatMessage", (message) => {
    if (isCritical(message)) refreshChatParticles();
  });
}
