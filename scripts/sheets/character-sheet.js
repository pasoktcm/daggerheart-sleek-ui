import { attachHopeLabelListeners, restoreOpenCards, toggleActorResource } from "../card-listeners.js";
import { getBeastformPortrait, getUnarmedAttack, notifyItemTransfer, toggleArmorManagement, toggleResourceManagement } from "../helpers.js";
import { prepareDomainCards, prepareEffects, prepareInventory, prepareItemCard, prepareUnarmedAttack } from "../item-data.js";
import { addQuickAccessDivider, addToQuickAccess, getQuickAccess, moveInQuickAccess, removeFromQuickAccess } from "../quick-access.js";
import { LIMITED_PART, SleekSheet, getSystemSheet, registerSheet } from "./base-sheet.js";

const MODULE = "daggerheart-sleek-ui";

export function registerCharacterSheet() {
  const DaggerheartCharacterSheet = getSystemSheet("character", "CharacterSheet");
  if (!DaggerheartCharacterSheet) return;

  class SleekCharacterSheet extends SleekSheet(DaggerheartCharacterSheet) {
    hoveredCompactCard = null;

    static DEFAULT_OPTIONS = foundry.utils.mergeObject(
      super.DEFAULT_OPTIONS,
      {
        classes: ["daggerheart", "sheet", "actor", "sleek-ui"],
        window: { title: "ACTOR.TypeCharacter", controls: [] },
        position: { width: 860, height: 900 },
        actions: {
          toggleHope: this._onToggleHope,
          modifyResource: this._onModifyResource,
          toggleResource: this._onToggleResource,
          toggleCategory: this._onToggleCategory,
          useAction: this._onUseAction,
          navigateToCard: this._onNavigateToCard,
          addToQuickAccess: this._onAddToQuickAccess,
          removeFromQuickAccess: this._onRemoveFromQuickAccess,
          addQuickAccessDivider: this._onAddQuickAccessDivider,
          useUnarmedAttack: this._onUseUnarmedAttack,
          toggleResourceManagement: this._onToggleResourceManagement,
          toggleArmorMangement: this._onToggleArmorManagement,
        },
        dragDrop: [
          {
            dragSelector: ".divider",
            dropSelector: ".favorites-list",
          },
        ],
      },
      { inplace: false },
    );

    static PARTS = {
      sidebar: {
        template: "modules/daggerheart-sleek-ui/templates/sheets/characters/sheet-sidebar.hbs",
      },
      mainSheet: {
        template: "modules/daggerheart-sleek-ui/templates/sheets/characters/sheet-main.hbs",
      },
      limited: LIMITED_PART,
    };

    static SLEEK_TABS = [
      { id: "features", icon: "fa-solid fa-list-ul" },
      { id: "loadout", icon: "fa-solid fa-book" },
      { id: "inventory", icon: "fa-solid fa-backpack" },
      { id: "biography", icon: "fa-solid fa-feather-pointed" },
      { id: "effects", icon: "fa-solid fa-sparkles" },
    ];

    async _prepareContext(options) {
      const context = await super._prepareContext(options);
      await this._prepareHeaderContext(context, options);

      context.isCharacterSheet = true;
      context.quickAccess = game.settings.get(MODULE, "quickAccess");
      context.currencyLabel = game.settings.get(MODULE, "currencyLabel");
      context.ownershipLevel = game.user.isGM ? CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER : this.actor.getUserLevel(game.user);
      context.inParty = this.actor.parties.size > 0;

      context.beastformActive = this.actor.effects.find((x) => x.type === "beastform");
      if (context.beastformActive) {
        context.beastformItem = this.actor.items.find((i) => i.type === "feature" && i.system.actions?.some((a) => a.type === "beastform"));
      }
      context.beastformPortrait = getBeastformPortrait(this.actor);

      await this._prepareFeaturesData(context);
      Object.assign(context, await prepareDomainCards(this.actor), await prepareInventory(this.actor), await prepareEffects(this.actor));
      context.unarmedAttack = prepareUnarmedAttack(this.actor);
      await this._prepareHotpotData(context);
      await this._prepareBiographyData(context);
      await this._prepareQuickAccessData(context);

      return context;
    }

    async _prepareLimitedContext() {
      const { class: mainClass, multiclass, community, ancestry, levelData, domainData, biography } = this.actor.system;
      const level = `${game.i18n.localize("DAGGERHEART.GENERAL.level")} ${levelData.level.changed}`;
      const tags = [
        { label: mainClass.value?.name, tagClass: "tag-green" },
        { label: mainClass.subclass?.name, tagClass: "tag-green" },
        { label: multiclass.value?.name, tagClass: "tag-blue" },
        { label: multiclass.subclass?.name, tagClass: "tag-blue" },
        { label: community?.name, tagClass: "tag-orange" },
        { label: ancestry?.name, tagClass: "tag-purple" },
        { label: level, tagClass: "tag-red" },
      ];
      const details = ["pronouns", "age", "faith"].map((key) => ({
        label: `DAGGERHEART.ACTORS.Character.${key}`,
        value: biography.characteristics[key],
      }));
      return { tags: tags.filter(({ label }) => label), domains: domainData, details: details.filter(({ value }) => value) };
    }

    async _prepareFeaturesData(context) {
      await super._prepareFeaturesContext(context, {});

      const { items } = this.actor;
      const find = (type, isMulticlass = false) => items.find((i) => i.type === type && !!i.system.isMulticlass === isMulticlass);
      const unknown = game.i18n.localize(`${MODULE}.unknown`);
      const nameOf = (item) => item?.name ?? unknown;
      const withType = (type, item) => `${game.i18n.localize(`TYPES.Item.${type}`)} — ${nameOf(item)}`;

      const ancestry = items.find((i) => i.type === "ancestry");
      const community = items.find((i) => i.type === "community");
      const classItem = find("class");
      const subclass = find("subclass");
      const multiclass = find("class", true);
      const multiclassSubclass = find("subclass", true);

      // Which list each group of the system goes to, and the tag its cards get
      const groups = {
        ancestry: { list: "heritageFeatures", label: withType("ancestry", ancestry), source: ancestry, tagClass: "tag-purple" },
        community: { list: "heritageFeatures", label: withType("community", community), source: community, tagClass: "tag-orange" },
        class: { list: "classFeatures", label: nameOf(classItem), source: classItem, tagClass: "tag-green" },
        subclass: { list: "classFeatures", label: `${nameOf(classItem)} (${nameOf(subclass)})`, source: subclass, tagClass: "tag-green" },
        multiclass: { list: "multiclassFeatures", label: nameOf(multiclass), source: multiclass, tagClass: "tag-blue" },
        multiclassSubclass: {
          list: "multiclassFeatures",
          label: `${nameOf(multiclass)} (${nameOf(multiclassSubclass)})`,
          source: multiclassSubclass,
          tagClass: "tag-blue",
        },
        feature: { list: "extraFeatures" },
        companion: { list: "extraFeatures" },
      };

      const prepare = (features, tags) => Promise.all(features.map((item) => prepareItemCard(item, tags)));

      Object.assign(context, { heritageFeatures: [], classFeatures: [], multiclassFeatures: [], extraFeatures: [], transformationCategories: [] });

      for (const { type, values, anchorItem, title, deleteUuid } of context.featureGroups ?? []) {
        if (type === "transformation") {
          const name = anchorItem?.name ?? title;
          context.transformationCategories.push({
            id: anchorItem?.id ? `transformation-${anchorItem.id}` : deleteUuid,
            title: name,
            deleteUuid,
            features: await prepare(values, [{ label: name, uuid: deleteUuid ?? "", tagClass: "tag-purple" }]),
          });
          continue;
        }

        const group = groups[type];
        if (!group) continue;
        const tags = group.label ? [{ label: group.label, uuid: group.source?.uuid ?? "", tagClass: group.tagClass }] : [];
        context[group.list].push(...(await prepare(values, tags)));
      }
    }

    //// HOTPOT INTEGRATION ////
    async _prepareHotpotData(context) {
      const ingredients = this.actor.itemTypes["hotpot-daggerheart.ingredient"]?.sort((a, b) => a.sort - b.sort) ?? [];
      context.ingredients = await Promise.all(
        ingredients.map((item) => prepareItemCard(item)),
      );
      context.hotpotActive = game.modules.get("hotpot-daggerheart")?.active ?? false;
    }
    //////////////////////////////

    async _prepareBiographyData(context) {
      const { system } = this.actor;
      const { TextEditor } = foundry.applications.ux;

      const paths = {
        background: "biography.background",
        connections: "biography.connections",
      };

      for (const [key, path] of Object.entries(paths)) {
        const value = foundry.utils.getProperty(system, path);
        context[key] = {
          field: system.schema.getField(path),
          value,
          enriched: await TextEditor.implementation.enrichHTML(value, {
            secrets: this.actor.isOwner,
            relativeTo: this.actor,
          }),
        };
      }
    }

    async _prepareQuickAccessData(context) {
      const cards = [
        context.weapons,
        context.armors,
        context.loadoutCards,
        context.vaultCards,
        context.consumables,
        context.loots,
        context.heritageFeatures,
        context.classFeatures,
        context.multiclassFeatures,
        context.extraFeatures,
      ].flat();

      context.quickAccessItems = getQuickAccess(this.actor).flatMap((uuid) => {
        if (uuid.startsWith("divider-")) return { isDivider: true, dividerUuid: uuid };
        const card = cards.find(({ item }) => item.uuid === uuid);
        return card ? { ...card, itemType: card.item.type } : [];
      });
    }

    async _onRender(context, options) {
      await super._onRender(context, options);
      this._restoreCompactCardHover();

      // HOTPOT INTEGRATION //
      if (game.modules.get("hotpot-daggerheart")?.active) {
        this._createContextMenu(() => this._getContextMenuCommonOptions({ usable: false, toChat: true }), "[data-item-uuid][data-type='hotpot-daggerheart.ingredient']", { parentClassHooks: false, fixed: true });
      }
      ////////////////////////
    }

    _createFilterMenus() {}

    _restoreCompactCardHover() {
      if (!this.hoveredCompactCard) return;

      const card = this.element.querySelector(`.compact.card-wrapper[data-item-uuid="${this.hoveredCompactCard}"]`);
      if (!card) return;

      const hoverArea = card.querySelector(".hover-area");
      if (!hoverArea) return;

      hoverArea.classList.add("force-hover");

      setTimeout(() => {
        if (!hoverArea.matches(":hover")) {
          hoverArea.classList.remove("force-hover");
        }
      }, 100);
    }

    _attachPartListeners(partId, htmlElement, options) {
      super._attachPartListeners?.(partId, htmlElement, options);

      attachHopeLabelListeners(htmlElement, this.actor);
      this._attachCompactCardHoverListeners(htmlElement);

      htmlElement.querySelectorAll(".card-resource").forEach((el) => {
        if (el.textContent.trim() === "" && el.children.length === 0) {
          el.style.display = "none";
        }
      });
    }

    _attachCompactCardHoverListeners(htmlElement) {
      const compactCards = htmlElement.querySelectorAll(".compact.card-wrapper");

      compactCards.forEach((card) => {
        const hoverArea = card.querySelector(".hover-area");
        if (!hoverArea) return;

        hoverArea.addEventListener("mouseenter", () => {
          const itemUuid = card.dataset.itemUuid;
          this.hoveredCompactCard = itemUuid;
        });

        hoverArea.addEventListener("mouseleave", () => {
          this.hoveredCompactCard = null;
          hoverArea.classList.remove("force-hover");
        });
      });
    }

    async _onDragStart(event) {
      const divider = event.target.closest(".divider");
      if (!divider) return super._onDragStart(event);
      event.dataTransfer.setData("text/plain", JSON.stringify({ type: "Divider", uuid: divider.dataset.itemUuid }));
    }

    /** Quick Access, and moving features and domain cards between characters. The system handles the rest. */
    async _onDrop(event) {
      event.stopPropagation();

      const data = foundry.applications.ux.TextEditor.implementation.getDragEventData(event);
      const item = data?.type === "Item" ? fromUuidSync(data.uuid, { strict: false }) : null;
      const isOwnItem = !!item && item.parent === this.actor;

      const list = event.target.closest(".favorites-list")?.closest(".favorites-container");
      if (list?.querySelector("[data-section='quick-access']") && (isOwnItem || data?.type === "Divider")) {
        const targetUuid = event.target.closest(".compact.card-wrapper")?.dataset.itemUuid;
        return moveInQuickAccess(this.actor, data.uuid, targetUuid);
      }

      const isCharacterItem = !isOwnItem && item?.actor?.type === "character";
      if (isCharacterItem && !item.metadata.isInventoryItem) return this._moveCharacterItem(item);

      return super._onDrop(event);
    }

    async _onDropItem(event, item) {
      const source = item.actor;
      const result = await super._onDropItem(event, item);
      if (item.metadata?.isInventoryItem) notifyItemTransfer(result, item, source, this.actor);
      return result;
    }

    /** Moves features, domain cards and the like between characters, which the system doesn't transfer. */
    async _moveCharacterItem(item) {
      const source = item.actor;
      if (!source.isOwner || !this.actor.isOwner) {
        ui.notifications.error(
          game.i18n.format("DAGGERHEART.UI.Notifications.lackingItemTransferPermission", {
            user: game.user.name,
            target: this.actor.name,
          }),
        );
        return;
      }

      const created = await this.actor.createEmbeddedDocuments("Item", [item.toObject()]);
      if (!created?.length) return;
      await source.deleteEmbeddedDocuments("Item", [item.id]);
      notifyItemTransfer(created, item, source, this.actor);
    }

    static async _onNavigateToCard(event, target) {
      if (event.target.closest(".hover-area, .uses-resource, .simple-resource, .die-resource, .dice-resource, .recall-resource, .roll-damage, .quantity-resource")) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      const itemUuid = target.dataset.itemUuid;
      const itemType = target.dataset.type;

      if (!itemUuid) return;

      let targetTab = null;

      if (itemType === "domainCard") {
        targetTab = "loadout";
      } else if (itemType === "weapon" || itemType === "armor" || itemType === "consumable" || itemType === "loot") {
        targetTab = "inventory";
      } else if (itemType === "feature") {
        targetTab = "features";
      }

      if (!targetTab) return;

      // Only the card it jumps to stays open
      this.openCards.clear();
      this.openCards.add(itemUuid);

      if (!this.tabs[targetTab].active) {
        this._openTab(targetTab);
        await this.render(false, { parts: ["mainSheet"] });
        await new Promise((resolve) => setTimeout(resolve, 50));
      } else {
        this.element.querySelectorAll(".tab-content .card-body").forEach((description) => {
          description.style.display = "none";
        });
        restoreOpenCards(this.element, this.openCards);
      }

      const mainSheet = this.element.querySelector(".tab-content");
      const card = mainSheet?.querySelector(`.card-header[data-item-uuid="${itemUuid}"]`)?.closest(".card-wrapper");
      if (!card) return;

      const margin = 32;
      mainSheet.scrollTo({ top: card.offsetTop - margin, behavior: "smooth" });

      card.style.transition = "background-color 0.5s ease";
      card.style.backgroundColor = "var(--sleekUI-color-background-resourceHover)";
      setTimeout(() => {
        card.style.backgroundColor = "";
      }, 500);
    }

    static async _onToggleHope(event, target) {
      await toggleActorResource(this.actor, "system.resources.hope.value", parseInt(target.dataset.value));
    }

    static async _onAddToQuickAccess(event, target) {
      const { itemUuid } = target.dataset;
      if (itemUuid) await addToQuickAccess(this.actor, itemUuid);
    }

    static async _onRemoveFromQuickAccess(event, target) {
      const { itemUuid } = target.dataset;
      if (itemUuid) await removeFromQuickAccess(this.actor, itemUuid);
    }

    static async _onAddQuickAccessDivider() {
      await addQuickAccessDivider(this.actor);
    }

    static async _onToggleResourceManagement(event, target) {
      await toggleResourceManagement(event, target, this.actor);
    }

    static async _onToggleArmorManagement(event, target) {
      await toggleArmorManagement(event, target, this.actor);
    }

    static async _onUseUnarmedAttack(event, target) {
      await getUnarmedAttack(this.actor)?.use(event);
    }
  }

  registerSheet("character", SleekCharacterSheet);
}
