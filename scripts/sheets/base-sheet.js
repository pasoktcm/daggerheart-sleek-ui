import { attachCardControlListeners, attachCardToggleListeners, attachResourceListeners, getCardItem, modifyActorResource, restoreOpenCards, toggleActorResource, useCardAction } from "../card-listeners.js";
import { FloatingTabs } from "../floating-tabs.js";
import { dismissHoverTooltip } from "../helpers.js";

const MODULE = "daggerheart-sleek-ui";

// Parts that keep their scroll position when a sheet renders again
const SCROLL_AREAS = [".tab-content", ".favorites"];

/** The part that players with limited permission see instead of the sheet. */
export const LIMITED_PART = { template: "modules/daggerheart-sleek-ui/templates/sheets/limited-view.hbs" };

/**
 * The system's sheet that one of ours extends.
 * @param {string} type Actor type
 * @param {string} name Class name in the system, such as "NPCSheet"
 */
export function getSystemSheet(type, name) {
  if (game.system.id !== "daggerheart") return null;

  const systemSheet = CONFIG.Actor.sheetClasses[type]?.[`daggerheart.${name}`]?.cls;
  if (!systemSheet) console.warn(`${MODULE} | Could not find the system's ${name} to extend.`);
  return systemSheet ?? null;
}

/**
 * Makes a sheet the default for its actor type.
 * @param {string} type Actor type
 * @param {typeof foundry.applications.sheets.ActorSheetV2} sheetClass
 * @param {{showsFear?: boolean}} [options] showsFear renders open sheets again when the GM's fear changes
 */
export function registerSheet(type, sheetClass, { showsFear = false } = {}) {
  foundry.applications.apps.DocumentSheetConfig.registerSheet(Actor, "daggerheart", sheetClass, {
    types: [type],
    makeDefault: true,
    label: "DH Sleek UI",
  });

  if (!showsFear) return;
  Hooks.on("updateSetting", (setting) => {
    if (setting.key !== `${CONFIG.DH.id}.${CONFIG.DH.SETTINGS.gameSettings.Resources.Fear}`) return;
    for (const app of foundry.applications.instances.values()) {
      if (app instanceof sheetClass) app.render();
    }
  });
}

/**
 * Everything our sheets have in common, on top of the system's sheet for that actor type:
 * class SleekNPCSheet extends SleekSheet(DaggerheartNPCSheet)
 *
 * DEFAULT_OPTIONS must stay out of this class. Foundry joins the options of every class in the chain,
 * so drag and drop would be set up twice.
 */
export function SleekSheet(SystemSheet) {
  return class SleekSheet extends SystemSheet {
    /** Tabs in order. The ids are the system's, which also has their names. The first tab starts open. */
    static SLEEK_TABS = [];

    collapsedCategories = [];
    openCards = new Set();
    tabs = {};
    floatingTabs = null;
    #scroll = new Map();
    #hasLimitedSize = false;

    /* ====================
       RENDERING
       ==================== */

    async _prepareContext(options) {
      this.#saveScroll();
      const context = await super._prepareContext(options);

      if (foundry.utils.isEmpty(this.tabs)) this.tabs = this.#createTabs();
      if (options.isFirstRender && !this.collapsedCategories.length) {
        this.collapsedCategories = [...(this.actor.getFlag(MODULE, "collapsedCategories") ?? [])];
      }

      return Object.assign(context, {
        tabs: this.tabs,
        collapsedCategories: this.collapsedCategories,
        tabsPosition: game.settings.get(MODULE, "tabsPosition"),
        showTooltip: game.settings.get(MODULE, "showTooltip"),
        currentFear: game.settings.get(CONFIG.DH.id, CONFIG.DH.SETTINGS.gameSettings.Resources.Fear),
      });
    }

    async _onRender(context, options) {
      await super._onRender(context, options);

      // Shared on purpose: an id keeps our styles ahead of modules like Carolingian UI
      this.element.id = "sleek-ui-sheet";
      this.element.addEventListener("mousemove", dismissHoverTooltip);

      this._renderFloatingTabs();
      restoreOpenCards(this.element.querySelector(".tab-content") ?? this.element, this.openCards);
      this.#restoreScroll();
    }

    async close(options = {}) {
      this.#closeFloatingTabs();
      return super.close(options);
    }

    #saveScroll() {
      if (!this.element) return;
      for (const selector of SCROLL_AREAS) {
        const area = this.element.querySelector(selector);
        if (area) this.#scroll.set(selector, area.scrollTop);
      }
    }

    #restoreScroll() {
      for (const [selector, top] of this.#scroll) {
        const area = this.element.querySelector(selector);
        if (area) area.scrollTop = top;
      }
    }

    /* ====================
       LIMITED VIEW
       ==================== */

    async render(options, _options) {
      // Both views would end up in one window if the permission changes while it's open
      if (this.rendered && this.isVisible && this.actor.limited !== this.#hasLimitedSize) {
        await this.close({ animate: false });
        options = { force: true };
      }
      return super.render(options, _options);
    }

    _configureRenderOptions(options) {
      super._configureRenderOptions(options);
      if (!options.isFirstRender) return;

      // Sheets are reused between openings, so the size has to follow the current permission
      const { limited } = this.actor;
      if (limited === this.#hasLimitedSize) return;
      const { width, height } = this.constructor.DEFAULT_OPTIONS.position;
      Object.assign(options.position, limited ? { width: 275, height: "auto" } : { width, height });
      this.#hasLimitedSize = limited;
    }

    async _preparePartContext(partId, context, options) {
      context = await super._preparePartContext(partId, context, options);
      if (partId === "limited") context.limited = await this._prepareLimitedContext();
      return context;
    }

    /** What the limited view shows besides the portrait and name. Each sheet adds its own. */
    async _prepareLimitedContext() {
      const { description } = this.actor.system;
      const { TextEditor } = foundry.applications.ux;
      return { description: description && (await TextEditor.implementation.enrichHTML(description, { relativeTo: this.actor })) };
    }

    /* ====================
       TABS
       ==================== */

    #createTabs() {
      return Object.fromEntries(
        this.constructor.SLEEK_TABS.map(({ id, icon }, index) => [
          id,
          { id, icon, label: game.i18n.localize(`DAGGERHEART.GENERAL.Tabs.${id}`), active: index === 0 },
        ]),
      );
    }

    _renderFloatingTabs() {
      const isFloating = game.settings.get(MODULE, "tabsPosition") === "floating";
      if (!isFloating || this.actor.limited) return this.#closeFloatingTabs();

      if (this.floatingTabs) {
        this.floatingTabs.tabs = this.tabs;
        this.floatingTabs.render(false, { parts: ["tabs"] });
      } else {
        this.floatingTabs = new FloatingTabs(this, this.tabs);
        this.floatingTabs.render(true);
      }
    }

    #closeFloatingTabs() {
      this.floatingTabs?.close();
      this.floatingTabs = null;
    }

    _openTab(id) {
      for (const tab of Object.values(this.tabs)) tab.active = tab.id === id;
    }

    /** Shows the tab that was just opened. */
    async _renderTab() {
      await this.render(true);
    }

    /* ====================
       LISTENERS
       ==================== */

    _attachPartListeners(partId, htmlElement, options) {
      super._attachPartListeners?.(partId, htmlElement, options);

      attachCardControlListeners(htmlElement, this.actor);
      attachCardToggleListeners(htmlElement, this.openCards);
      this._attachResourceListeners(htmlElement);

      htmlElement.querySelectorAll(".basic-tabs .tab-button").forEach((button) => {
        button.addEventListener("click", async (event) => {
          event.preventDefault();
          this._openTab(button.dataset.tab);
          await this._renderTab();
        });
      });
    }

    /** Right clicks on resources, which actions don't cover. */
    _attachResourceListeners(htmlElement) {
      attachResourceListeners(htmlElement, this.actor);
    }

    /* ====================
       ACTIONS
       Each sheet lists the ones it uses in its own DEFAULT_OPTIONS.
       ==================== */

    static async _onToggleCategory(event, target) {
      const wrapper = target.closest(".category-wrapper");
      if (!wrapper) return;

      const collapsed = wrapper.classList.toggle("collapsed");
      const { categoryId } = wrapper.dataset;
      if (!categoryId) return;

      this.collapsedCategories = this.collapsedCategories.filter((id) => id !== categoryId);
      if (collapsed) this.collapsedCategories.push(categoryId);
      this.actor.setFlag(MODULE, "collapsedCategories", [...this.collapsedCategories]);
    }

    static async _onModifyResource(event, target) {
      await modifyActorResource(this.actor, target.dataset.resource, parseInt(target.dataset.amount));
    }

    static async _onToggleResource(event, target) {
      await toggleActorResource(this.actor, target.dataset.resource, parseInt(target.dataset.value));
    }

    static async _onUseItem(event, target) {
      const item = await getCardItem(target);
      await item?.use(event);
    }

    static async _onUseAction(event, target) {
      await useCardAction(target, event);
    }

    static async _onUseActorAttack(event) {
      await this.actor.system.attack.use(event);
    }
  };
}
