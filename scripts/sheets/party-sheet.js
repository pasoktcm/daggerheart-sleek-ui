import { modifyActorResource, toggleActorResource } from "../card-listeners.js";
import { getUnarmedAttack, notifyItemTransfer } from "../helpers.js";
import { prepareInventory } from "../item-data.js";
import { SleekSheet, getSystemSheet, registerSheet } from "./base-sheet.js";

const MODULE = "daggerheart-sleek-ui";

const MEMBER_RESOURCES = {
  toggleHope: "system.resources.hope.value",
  toggleHitPoints: "system.resources.hitPoints.value",
  toggleStress: "system.resources.stress.value",
  toggleArmorSlot: "system.armorScore.value",
};

export function registerPartySheet() {
  const DaggerheartPartySheet = getSystemSheet("party", "PartySheet");
  if (!DaggerheartPartySheet) return;

  class SleekPartySheet extends SleekSheet(DaggerheartPartySheet) {
    static DEFAULT_OPTIONS = foundry.utils.mergeObject(
      super.DEFAULT_OPTIONS,
      {
        classes: ["daggerheart", "sheet", "actor", "sleek-ui", "sleek-party"],
        window: { title: "TYPES.Actor.party", controls: [] },
        position: { width: 650, height: 700 },
        actions: {
          toggleCategory: SleekPartySheet._onToggleCategory,
          toggleHope: SleekPartySheet._onToggleMemberResource,
          toggleHitPoints: SleekPartySheet._onToggleMemberResource,
          toggleStress: SleekPartySheet._onToggleMemberResource,
          toggleArmorSlot: SleekPartySheet._onToggleMemberResource,
          modifyResource: SleekPartySheet._onModifyMemberResource,
        },
      },
      { inplace: false },
    );

    static PARTS = {
      mainSheet: {
        template: "modules/daggerheart-sleek-ui/templates/sheets/party/party-sheet-main.hbs",
      },
      partyMembers: {
        template: "modules/daggerheart-sleek-ui/templates/sheets/party/tabs/party-members.hbs",
      },
    };

    static SLEEK_TABS = [
      { id: "partyMembers", icon: "fa-solid fa-users" },
      { id: "inventory", icon: "fa-solid fa-backpack" },
      { id: "notes", icon: "fa-solid fa-feather-pointed" },
    ];

    // ─── Context Preparation ──────────────────────────────────────────────────

    async _prepareContext(options) {
      const context = await super._prepareContext(options);

      context.partySize = this.document.system.partyMembers?.length ?? 0;
      context.partyMembersData = await this._preparePartyMembersData();
      Object.assign(context, await prepareInventory(this.document));

      const notesValue = this.document.system.notes;
      context.notes = {
        field: this.document.system.schema.getField("notes"),
        value: notesValue,
        enriched: await foundry.applications.ux.TextEditor.implementation.enrichHTML(notesValue, {
          secrets: this.document.isOwner,
          relativeTo: this.document,
        }),
      };

      return context;
    }

    async _preparePartContext(partId, context) {
      context = await super._preparePartContext(partId, context);
      if (partId === "partyMembers") {
        context.partyMembersData = await this._preparePartyMembersData();
      }
      return context;
    }

    async _preparePartyMembersData() {
      const members = [...(this.document.system.partyMembers ?? [])].sort((a, b) => {
        const ownershipA = game.user.isGM ? CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER : a.getUserLevel(game.user);
        const ownershipB = game.user.isGM ? CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER : b.getUserLevel(game.user);
        if (ownershipB !== ownershipA) return ownershipB - ownershipA;
        return a.name.localeCompare(b.name);
      });
      const results = [];

      for (const actor of members) {
        if (!actor) continue;

        const sys = actor.system;

        const hope = {
          value: sys.resources?.hope?.value ?? 0,
          max: sys.resources?.hope?.max ?? 0,
        };

        const hitPoints = {
          value: sys.resources?.hitPoints?.value ?? 0,
          max: sys.resources?.hitPoints?.max ?? 0,
        };

        const stress = {
          value: sys.resources?.stress?.value ?? 0,
          max: sys.resources?.stress?.max ?? 0,
        };

        const armorSlots = {
          value: sys.armorScore?.value ?? 0,
          max: sys.armorScore?.max ?? 0,
        };

        const evasion = sys.evasion ?? 0;
        const proficiency = sys.proficiency ?? "";
        const damageThresholds = {
          major: sys.damageThresholds?.major ?? 0,
          severe: sys.damageThresholds?.severe ?? 0,
        };

        const level = sys.levelData?.level?.changed ?? sys.levelData?.level?.value ?? 0;

        const attributes = Object.keys(sys.traits ?? {}).reduce((acc, key) => {
          acc[key] = {
            ...sys.traits[key],
            label: game.i18n.localize(CONFIG.DH.ACTOR.abilities[key].label),
            verbs: CONFIG.DH.ACTOR.abilities[key].verbs.map((x) => game.i18n.localize(x)),
            isSpellcasting: sys.spellcastModifierTrait?.key === key,
          };
          return acc;
        }, {});

        let primaryWeapon = null;
        let secondaryWeapon = null;

        if (actor.type === "character") {
          const equipped = actor.items.filter((i) => i.type === "weapon" && i.system.equipped);
          primaryWeapon = equipped.find((w) => !w.system.secondary) ?? null;

          if (primaryWeapon?.system.burden !== "twoHanded") {
            secondaryWeapon = equipped.find((w) => w.system.secondary) ?? null;
          }

          if (!primaryWeapon) {
            const unarmed = getUnarmedAttack(actor);
            if (unarmed) {
              primaryWeapon = {
                img: unarmed.img,
                name: game.i18n.localize(unarmed.name || "DAGGERHEART.GENERAL.unarmedAttack"),
              };
            }
          }
        }

        results.push({
          actor,
          attributes,
          level,
          hope,
          hitPoints,
          stress,
          armorSlots,
          evasion,
          proficiency,
          damageThresholds,
          primaryWeapon,
          secondaryWeapon,
          actorUuid: actor.uuid,
        });
      }

      return results;
    }

    // ─── Filter Menus ─────────────────────────────────────────────────────────

    _createFilterMenus() {}

    // ─── Tabs ────────────────────────────────────────────────────────────────

    async _renderTab() {
      await this.render(false, { parts: ["mainSheet"] });
    }

    // ─── Member Resources ─────────────────────────────────────────────────────

    /** The resource a pip or header stands for, and the party member it belongs to. */
    static async _getMemberResource({ dataset }) {
      const actor = dataset.actorUuid && (await fromUuid(dataset.actorUuid));
      const path = MEMBER_RESOURCES[dataset.action] ?? (dataset.resource?.startsWith("system.") ? dataset.resource : `system.resources.${dataset.resource}`);
      return actor ? { actor, path } : null;
    }

    _renderMembers() {
      this.render(false, { parts: ["partyMembers"] });
    }

    /** Right clicks on a member's pips and headers. These replace the ones for the sheet's own actor. */
    _attachResourceListeners(htmlElement) {
      const selector = ["modifyResource", ...Object.keys(MEMBER_RESOURCES)].map((name) => `[data-action="${name}"]`).join(", ");

      htmlElement.querySelectorAll(selector).forEach((element) => {
        element.addEventListener(
          "contextmenu",
          async (event) => {
            event.preventDefault();
            event.stopImmediatePropagation();

            const member = await SleekPartySheet._getMemberResource(element);
            if (!member) return;

            const { actor, path } = member;
            const { amount, value } = element.dataset;
            const current = foundry.utils.getProperty(actor, path);
            // A pip empties itself and the ones after it
            const change = amount ? -parseInt(amount) : parseInt(value) - 1 - current;
            if (isNaN(change)) return;

            await modifyActorResource(actor, path, change);
            if (path === MEMBER_RESOURCES.toggleArmorSlot) this._renderMembers();
          },
          true,
        );
      });
    }

    // ─── Actions ──────────────────────────────────────────────────────────────

    static async _onModifyMemberResource(event, target) {
      const member = await SleekPartySheet._getMemberResource(target);
      if (!member) return;

      await modifyActorResource(member.actor, member.path, parseInt(target.dataset.amount));
      if (member.path === MEMBER_RESOURCES.toggleArmorSlot) this._renderMembers();
    }

    static async _onToggleMemberResource(event, target) {
      const value = parseInt(target.dataset.value);
      const member = await SleekPartySheet._getMemberResource(target);
      if (!member || isNaN(value)) return;

      await toggleActorResource(member.actor, member.path, value);
      if (member.path === MEMBER_RESOURCES.toggleArmorSlot) this._renderMembers();
    }

    // ─── Drag & Drop ──────────────────────────────────────────────────────────

    async _onDropItem(event, item) {
      const source = item.actor;
      const result = await super._onDropItem(event, item);
      notifyItemTransfer(result, item, source, this.document);
      return result;
    }
  }

  // ─── Registration ─────────────────────────────────────────────────────────

  registerSheet("party", SleekPartySheet);

  /** Open party sheets show their members, so they follow changes to them. */
  const renderPartiesOf = (actor) => {
    if (!actor) return;
    for (const app of foundry.applications.instances.values()) {
      if (!(app instanceof SleekPartySheet)) continue;
      if (app.document.system.partyMembers?.some((member) => member?.id === actor.id)) app._renderMembers();
    }
  };

  Hooks.on("updateActor", (actor) => renderPartiesOf(actor));
  Hooks.on("updateItem", (item) => renderPartiesOf(item.parent));
  // The system applies the change to the actor after this hook
  Hooks.on("updateActiveEffect", (effect) => queueMicrotask(() => renderPartiesOf(effect.parent?.parent ?? effect.parent)));
}
