import {
  attachCardControlListeners,
  attachCardToggleListeners,
  attachHopeLabelListeners,
  attachResourceListeners,
  getCardItem,
  modifyActorResource,
  restoreOpenCards,
  toggleActorResource,
  useCardAction,
} from "../../card-listeners.js";
import { attachQuantityListeners } from "../../helpers.js";
import { applyMinisheetScale } from "../../settings.js";
import { dismissMinisheet, presentMinisheet, trackMinisheet } from "./utils-minisheet.js";

const MODULE = "daggerheart-sleek-ui";

/** Does what the same button does on the actor's full sheet. */
export function runSheetAction(event, target, actor) {
  const action = actor.sheet?.options.actions[target.dataset.action];
  return (action?.handler ?? action)?.call(actor.sheet, event, target);
}

/**
 * What every minisheet has in common: it shows the selected token's actor, follows its changes, and makes way
 * for the full sheet. Each actor type fills in its own template, data and buttons.
 */
export class BaseMinisheet {
  /** @type {string} Actor type */
  type;
  /** @type {string} Class name of our full sheet for that type */
  sheetName;
  /** @type {string} The Compact template */
  template;
  /** @type {string} The Expanded template, for types whose layout changes. The others use the Compact one */
  expandedTemplate;
  /** Shows the system's active effects above the minisheet. */
  showsEffects = false;
  /** Renders again when the GM's fear changes. */
  showsFear = false;

  /** @type {Actor|null} */
  actor = null;
  /** @type {HTMLElement|null} */
  element = null;
  openCards = new Set();

  #effectsParent = null;
  #effectsObserver = null;

  /** What each data-action does, with the clicked element and its actor. Subclasses add their own. */
  actions = {
    openSheet: (event, target, actor) => actor.sheet?.render(true),
    modifyResource: (event, { dataset }, actor) => modifyActorResource(actor, dataset.resource, parseInt(dataset.amount)),
    toggleResource: (event, { dataset }, actor) => toggleActorResource(actor, dataset.resource, parseInt(dataset.value)),
    useActorAttack: (event, target, actor) => actor.system.attack.use(event),
    useAction: (event, target) => useCardAction(target, event),
    useItem: async (event, target) => {
      this._togglePanel(target.closest(".minisheet"), false);
      const item = await getCardItem(target);
      await item?.use(event);
    },
    toChat: runSheetAction,
    handleResourceDice: runSheetAction,
  };

  // ─── HOOKS ────────────────────────────────────────────────────────────────

  register() {
    if (game.system.id !== "daggerheart" || !game.settings.get(MODULE, "enableMinisheet")) return;

    patchTooltips();
    trackMinisheet(this);
    Hooks.on("controlToken", (token, controlled) => this._onControlToken(controlled));
    Hooks.on("updateActor", (actor) => this._onUpdateActor(actor));
    Hooks.on("updateItem", (item) => this._onUpdateItem(item));
    Hooks.on("updateActiveEffect", (effect) => this._onUpdateEffect(effect.parent?.parent ?? effect.parent));
    Hooks.on(`render${this.sheetName}`, (app) => this._onOpenSheet(app.actor));
    Hooks.on(`close${this.sheetName}`, (app) => this._onCloseSheet(app.actor));
    document.addEventListener("click", (event) => this._onOutsideClick(event));

    if (!this.showsFear) return;
    Hooks.on("updateSetting", (setting) => {
      if (setting.key === `${CONFIG.DH.id}.${CONFIG.DH.SETTINGS.gameSettings.Resources.Fear}`) this.render();
    });
  }

  _onControlToken(controlled) {
    if (!controlled) {
      if (!canvas.tokens?.controlled.length) this.close();
      return;
    }

    const actor = this._getSelectedActor();
    if (!actor) return this.close();
    if (actor === this.actor || actor.sheet?.rendered) return;
    this.show(actor);
  }

  _onUpdateActor(actor) {
    if (actor === this.actor) this.render();
  }

  _onUpdateItem(item) {
    if (item.parent && item.parent === this.actor) this.render();
  }

  /** @param {Actor} actor The actor with the effect, or whose item has it */
  _onUpdateEffect(actor) {}

  _onOpenSheet(actor) {
    if (actor === this.actor) this.close();
  }

  _onCloseSheet(actor) {
    if (actor && actor === this._getSelectedActor()) this.show(actor);
  }

  /** The actor of the only selected token, if it has this type and the user owns it. */
  _getSelectedActor() {
    const controlled = canvas.tokens?.controlled ?? [];
    const actor = controlled.length === 1 ? controlled[0].actor : null;
    return actor?.type === this.type && actor.testUserPermission(game.user, "OWNER") ? actor : null;
  }

  // ─── RENDER ───────────────────────────────────────────────────────────────

  show(actor) {
    if (actor !== this.actor) this.openCards.clear();
    this.actor = actor;
    return this.render();
  }

  async render() {
    const { actor } = this;
    if (!actor) return;

    const html = await this._renderHTML();
    if (this.actor !== actor) return; // the selection changed in the meantime

    const panelOpen = !!this.element?.querySelector(".favorites-window.active");
    this.element ??= this.#createContainer();

    // The effects belong to Foundry, so they move out before the old content goes
    const effects = document.getElementById("effects-display");
    if (effects && this.element.contains(effects)) document.body.append(effects);
    const wrapper = this.element.querySelector(".minisheet-transform-wrapper");
    wrapper.innerHTML = html;
    wrapper.querySelector(":scope > .minisheet")?.classList.toggle("expanded", this.expanded);

    this._attachListeners(panelOpen);

    applyMinisheetScale();
    const isOpen = presentMinisheet(this.element, {
      onOpen: () => this.#mountEffects(),
      onClose: () => this.#unmountEffects(),
    });
    if (isOpen) this.#mountEffects();
    else this.#unmountEffects();
  }

  /** The player's Minisheet Style setting */
  get expanded() {
    return game.settings.get(MODULE, "minisheetStyle") === "expanded";
  }

  async _renderHTML() {
    const template = (this.expanded && this.expandedTemplate) || this.template;
    return foundry.applications.handlebars.renderTemplate(template, await this._prepareContext(this.actor));
  }

  async _prepareContext(actor) {
    return { document: actor, source: actor, actor, showTooltip: game.settings.get(MODULE, "showTooltip") };
  }

  close() {
    this.#unmountEffects();
    dismissMinisheet(this.element);
    this.openCards.clear();
    this.actor = null;
    this.element?.remove();
    this.element = null;
  }

  #createContainer() {
    const container = document.createElement("div");
    container.id = "sleek-ui-sheet";
    container.style.cssText = "position:fixed;bottom:0;left:50%;transform:translateX(-50%);z-index:70;";

    const scaleWrapper = document.createElement("div");
    scaleWrapper.classList.add("minisheet-transform-wrapper");
    scaleWrapper.style.transformOrigin = "bottom center";

    container.append(scaleWrapper);
    document.body.append(container);
    return container;
  }

  // ─── EFFECTS DISPLAY ─────────────────────────────────────────────────────

  #mountEffects() {
    if (!this.showsEffects) return;
    const effects = document.getElementById("effects-display");
    const minisheet = this.element?.querySelector(".minisheet");
    if (!effects || !minisheet) return;

    this.#effectsParent ??= effects.parentElement;
    minisheet.append(effects);
    effects.removeAttribute("hidden");

    // The system hides the display whenever it has nothing to show
    this.#effectsObserver ??= new MutationObserver(() => effects.removeAttribute("hidden"));
    this.#effectsObserver.observe(effects, { attributes: true, attributeFilter: ["hidden"] });
  }

  #unmountEffects() {
    this.#effectsObserver?.disconnect();
    this.#effectsObserver = null;

    const effects = document.getElementById("effects-display");
    if (effects) this.#effectsParent?.append(effects);
    this.#effectsParent = null;
  }

  // ─── LISTENERS ───────────────────────────────────────────────────────────

  /** @param {boolean} panelOpen Whether the features panel was open before this render */
  _attachListeners(panelOpen) {
    this._attachMinisheetListeners(this.element, this.actor);
    if (panelOpen) this._togglePanel(this.element, true);
  }

  /** Listeners for one actor's part of the minisheet. */
  _attachMinisheetListeners(root, actor) {
    this._attachActions(root, actor);
    attachResourceListeners(root, actor);
    attachHopeLabelListeners(root, actor);
    this._attachCardListeners(root, actor);

    root.querySelectorAll(".tab-button").forEach((button) => {
      button.addEventListener("click", (event) => {
        event.stopPropagation();
        this._togglePanel(root, !root.querySelector(".favorites-window")?.classList.contains("active"));
      });
    });
  }

  _attachCardListeners(root, actor) {
    attachCardControlListeners(root, actor);
    attachQuantityListeners(root);
    attachCardToggleListeners(root, this.openCards);
    restoreOpenCards(root, this.openCards);
  }

  _attachActions(root, actor) {
    root.querySelectorAll("[data-action]").forEach((element) => {
      const action = this.actions[element.dataset.action];
      if (!action) return;
      element.addEventListener("click", (event) => {
        // Only the innermost button acts, as on the full sheets
        if (event.target.closest("[data-action]") === element) return action(event, element, actor);
      });
    });
  }

  // ─── FEATURES PANEL ──────────────────────────────────────────────────────

  _togglePanel(root, open) {
    root?.querySelector(".favorites-window")?.classList.toggle("active", open);
    root?.querySelector(".tab-button")?.classList.toggle("active", open);
  }

  _onOutsideClick(event) {
    const panel = this.element?.querySelector(".favorites-window.active");
    if (panel && !panel.contains(event.target) && !event.target.closest(".tab-button")) {
      this._togglePanel(this.element, false);
    }
  }
}

// ─── TOOLTIPS ────────────────────────────────────────────────────────────────

let tooltipsPatched = false;

/** Keeps tooltips centered above the minisheet, which sits too low for Foundry's usual placement. */
function patchTooltips() {
  if (tooltipsPatched || !game.tooltip) return;
  tooltipsPatched = true;

  const setAnchor = game.tooltip._setAnchor;
  game.tooltip._setAnchor = function (direction) {
    const onMinisheet = this.element?.closest("#sleek-ui-sheet .minisheet") && !this.element.closest(".favorites-window");
    if (!onMinisheet) return setAnchor.call(this, direction);

    const anchor = this.element.getBoundingClientRect();
    return this._setStyle({
      textAlign: "center",
      left: anchor.left - this.tooltip.offsetWidth / 2 + anchor.width / 2,
      bottom: window.innerHeight - anchor.top + this.constructor.TOOLTIP_MARGIN_PX,
    });
  };
}
