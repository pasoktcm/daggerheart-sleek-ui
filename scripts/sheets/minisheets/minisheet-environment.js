import { BaseMinisheet } from "./base-minisheet.js";

const TEMPLATES = "modules/daggerheart-sleek-ui/templates/sheets/environments";

/** Shows the selected environment, or the scene's environments side by side when no token is selected. */
class EnvironmentMinisheet extends BaseMinisheet {
  type = "environment";
  sheetName = "SleekEnvironmentSheet";
  template = `${TEMPLATES}/environment-minisheet.hbs`;
  showsFear = true;

  /** The scene's environments, when there are several. Empty while a single one is shown. */
  sceneActors = [];
  #panelTimeout = null;

  get sceneMode() {
    return this.sceneActors.length > 0;
  }

  // ─── HOOKS ────────────────────────────────────────────────────────────────

  register() {
    super.register();
    if (!game.settings.get("daggerheart-sleek-ui", "enableMinisheet")) return;

    Hooks.on("canvasReady", () => this._syncDisplay());
    Hooks.on("updateScene", (scene, changes) => {
      const activated = changes.active !== undefined && scene.active;
      const environmentsChanged =
        scene.id === canvas.scene?.id && foundry.utils.hasProperty(changes, "flags.daggerheart.sceneEnvironments");
      if (activated || environmentsChanged) this._syncDisplay();
    });
    if (canvas.ready) this._syncDisplay();
  }

  _onControlToken(controlled) {
    if (controlled) return this._syncDisplay();
    // Switching tokens deselects the old one first, so wait to see if another gets selected
    if (!canvas.tokens?.controlled.length) queueMicrotask(() => this._syncDisplay());
  }

  _onUpdateActor(actor) {
    if (actor === this.actor || this._isSceneActor(actor)) this.render();
  }

  _onUpdateItem(item) {
    if (item.parent && (item.parent === this.actor || this._isSceneActor(item.parent))) this.render();
  }

  _onOpenSheet(actor) {
    if (!this.sceneMode) return super._onOpenSheet(actor);
    if (!this.sceneActors.includes(actor)) return;
    clearTimeout(this.#panelTimeout);
    this._collapseOthers();
  }

  _onCloseSheet() {
    this._syncDisplay();
  }

  _isSceneActor(actor) {
    return this.sceneActors.some(({ id }) => id === actor.id);
  }

  // ─── WHAT TO SHOW ─────────────────────────────────────────────────────────

  _syncDisplay() {
    if (canvas.tokens?.controlled.length) {
      const actor = this._getSelectedActor();
      if (!actor) return this.close();
      if (actor.sheet?.rendered || (actor === this.actor && !this.sceneMode && this.element)) return;
      this.sceneActors = [];
      return this.show(actor);
    }

    const environments = this._getSceneEnvironments();
    if (!environments.length) return this.close();
    this.sceneActors = environments.length > 1 ? environments : [];
    return this.show(environments[0]);
  }

  _getSceneEnvironments() {
    if (!canvas.ready || !canvas.scene?.flags?.daggerheart) return [];

    const scene = new game.system.api.data.scenes.DHScene(canvas.scene.flags.daggerheart);
    return (scene.sceneEnvironments ?? []).filter(
      (actor) => actor?.type === "environment" && actor.testUserPermission(game.user, "LIMITED"),
    );
  }

  close() {
    clearTimeout(this.#panelTimeout);
    this.sceneActors = [];
    super.close();
  }

  // ─── RENDER ───────────────────────────────────────────────────────────────

  async _renderHTML() {
    if (!this.sceneMode) return super._renderHTML();

    const environments = await Promise.all(this.sceneActors.map((actor) => this._prepareContext(actor)));
    const { currentFear } = environments[0];
    return foundry.applications.handlebars.renderTemplate(`${TEMPLATES}/environment-minisheet-scene.hbs`, {
      environments,
      currentFear,
    });
  }

  async _prepareContext(actor) {
    // The full sheet already prepares the feature cards
    const { environmentFeatures = [] } = await actor.sheet._prepareContext({});
    return {
      ...(await super._prepareContext(actor)),
      isNPC: true,
      currentFear: game.settings.get(CONFIG.DH.id, CONFIG.DH.SETTINGS.gameSettings.Resources.Fear),
      environmentFeatures,
    };
  }

  // ─── SCENE ROW ────────────────────────────────────────────────────────────
  // Each environment sits in its own container, and at most one of them is expanded with its panel open

  get #containers() {
    return [...(this.element?.querySelectorAll(".scene-environ-minisheets-container") ?? [])];
  }

  _attachListeners(panelOpen) {
    if (!this.element.querySelector(".scene-environ-minisheets")) return super._attachListeners(panelOpen);

    this.#containers.forEach((container, index) => {
      const minisheet = container.querySelector(".minisheet.environment");
      if (!minisheet || !this.sceneActors[index]) return;
      this._attachMinisheetListeners(minisheet, this.sceneActors[index]);
      container.addEventListener("mouseenter", () => this._movePanelTo(container));
    });
  }

  _togglePanel(root, open) {
    super._togglePanel(root, open);
    const container = root?.closest(".scene-environ-minisheets-container");
    if (!container) return;
    container.classList.toggle("expanded", open);
    if (open) this._collapseOthers(container);
  }

  _collapseOthers(container = null) {
    for (const other of this.#containers) {
      if (other !== container) this._togglePanel(other.querySelector(".minisheet.environment"), false);
    }
  }

  /** While a panel is open, hovering another environment opens that one's panel instead. */
  _movePanelTo(container) {
    const expanded = this.#containers.find((other) => other.classList.contains("expanded"));
    if (!expanded || expanded === container) return;

    const panel = expanded.querySelector(".favorites-window");
    if (panel) panel.style.transition = "none";
    this._collapseOthers(container);
    if (panel) {
      panel.offsetHeight; // closes it without the animation
      panel.style.transition = "";
    }

    container.classList.add("expanded");
    clearTimeout(this.#panelTimeout);
    this.#panelTimeout = setTimeout(() => {
      if (container.classList.contains("expanded")) this._togglePanel(container.querySelector(".minisheet.environment"), true);
    }, 75);
  }

  _onOutsideClick(event) {
    if (!this.sceneMode) return super._onOutsideClick(event);
    const expanded = this.#containers.find((container) => container.classList.contains("expanded"));
    if (expanded && !expanded.contains(event.target)) this._collapseOthers();
  }
}

export function registerEnvironmentMiniSheet() {
  new EnvironmentMinisheet().register();
}
