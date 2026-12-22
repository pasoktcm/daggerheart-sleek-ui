import { toggleActorResource } from "../../card-listeners.js";
import { getBeastformPortrait, getUnarmedAttack, toggleArmorManagement, toggleResourceManagement } from "../../helpers.js";
import { prepareDomainCards, prepareInventory, prepareUnarmedAttack } from "../../item-data.js";
import { addQuickAccessDivider, removeFromQuickAccess } from "../../quick-access.js";
import { BaseMinisheet, runSheetAction } from "./base-minisheet.js";

class CharacterMinisheet extends BaseMinisheet {
  type = "character";
  sheetName = "SleekCharacterSheet";
  template = "modules/daggerheart-sleek-ui/templates/sheets/characters/minisheet.hbs";
  expandedTemplate = "modules/daggerheart-sleek-ui/templates/sheets/characters/minisheet-expanded.hbs";
  showsEffects = true;

  actions = {
    ...this.actions,
    toggleHope: (event, { dataset }, actor) =>
      toggleActorResource(actor, "system.resources.hope.value", parseInt(dataset.value)),
    rollAttribute: runSheetAction,
    useDowntime: runSheetAction,
    makeDeathMove: runSheetAction,
    toggleEquipItem: runSheetAction,
    useUnarmedAttack: async (event, target, actor) => {
      this._togglePanel(target.closest(".minisheet"), false);
      await getUnarmedAttack(actor)?.use(event);
    },
    removeFromQuickAccess: (event, { dataset }, actor) => dataset.itemUuid && removeFromQuickAccess(actor, dataset.itemUuid),
    addQuickAccessDivider: (event, target, actor) => addQuickAccessDivider(actor),
  };

  register() {
    super.register();
    Hooks.on("deleteItem", (item) => {
      if (item.parent && item.parent === this.actor && item.type === "weapon") this.render();
    });
  }

  _onUpdateItem(item) {
    if (!item.parent || item.parent !== this.actor) return;
    if (item.type === "weapon" || item === this.actor.system.armor) this.render();
    else this._renderPanel();
  }

  _onUpdateEffect(actor) {
    if (actor && actor === this.actor) this.render();
  }

  // ─── CONTEXT ─────────────────────────────────────────────────────────────

  async _prepareContext(actor) {
    const { sheet } = actor;
    const sheetContext = await sheet._prepareContext({});
    await sheet._prepareHeaderContext(sheetContext, {});

    // Characters can also be set to the system's sheet, which doesn't prepare our cards
    const isSleekSheet = sheet.constructor.name === this.sheetName;
    const { weapons, armors, loadoutCards, unarmedAttack } = isSleekSheet
      ? sheetContext
      : {
          ...(await prepareInventory(actor)),
          ...(await prepareDomainCards(actor)),
          unarmedAttack: prepareUnarmedAttack(actor),
        };

    return {
      ...(await super._prepareContext(actor)),
      isMinisheet: true,
      isCharacterSheet: true,
      ownershipLevel: game.user.isGM ? CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER : actor.getUserLevel(game.user),
      hasExtraResources: sheetContext.hasExtraResources,
      attributes: sheetContext.attributes,
      isDeath: actor.system.deathMoveViable,
      beastformPortrait: getBeastformPortrait(actor),
      weaponIcons: actor.items
        .filter((item) => item.type === "weapon" && item.system.equipped)
        .sort((a, b) => Number(!!a.system.secondary) - Number(!!b.system.secondary)),
      quickAccess: isSleekSheet && sheetContext.quickAccess,
      quickAccessItems: isSleekSheet ? sheetContext.quickAccessItems : [],
      weapons,
      armors,
      loadoutCards,
      unarmedAttack,
    };
  }

  /** Renders only the panel with the cards, which keeps its scroll position. */
  async _renderPanel() {
    const { actor } = this;
    const context = await this._prepareContext(actor);
    const html = await foundry.applications.handlebars.renderTemplate(
      "modules/daggerheart-sleek-ui/templates/sheets/characters/main/favorites.hbs",
      context,
    );

    const panel = this.element?.querySelector(".favorites-window");
    if (!panel || this.actor !== actor) return;

    const scrollTop = panel.querySelector(".favorites")?.scrollTop ?? 0;
    panel.innerHTML = html;
    const list = panel.querySelector(".favorites");
    if (list) list.scrollTop = scrollTop;

    this._attachActions(panel, actor);
    this._attachCardListeners(panel, actor);
  }

  // ─── LISTENERS ───────────────────────────────────────────────────────────

  _attachMinisheetListeners(root, actor) {
    super._attachMinisheetListeners(root, actor);

    root.querySelector(".resource-manager")?.addEventListener("click", (event) => {
      toggleResourceManagement(event, event.currentTarget, actor);
    });
    root.querySelector(".armor-details-btn")?.addEventListener("click", (event) => {
      toggleArmorManagement(event, event.currentTarget, actor);
    });
  }
}

export function registerCharacterMiniSheet() {
  new CharacterMinisheet().register();
}
