import { formatAttackBonus, getActorAttackContext } from "../helpers.js";
import { prepareEffects, prepareNPCFeatures } from "../item-data.js";
import { LIMITED_PART, SleekSheet, getSystemSheet, registerSheet } from "./base-sheet.js";

export function registerAdversarySheet() {
  const DaggerheartAdversarySheet = getSystemSheet("adversary", "AdversarySheet");
  if (!DaggerheartAdversarySheet) return;

  class SleekAdversarySheet extends SleekSheet(DaggerheartAdversarySheet) {
    static DEFAULT_OPTIONS = foundry.utils.mergeObject(
      super.DEFAULT_OPTIONS,
      {
        classes: ["daggerheart", "sheet", "actor", "sleek-ui", "sleek-adversary"],
        window: { controls: [] },
        position: { width: 750, height: 750 },
        actions: {
          modifyResource: SleekAdversarySheet._onModifyResource,
          toggleResource: SleekAdversarySheet._onToggleResource,
          useActorAttack: SleekAdversarySheet._onUseActorAttack,
          useItem: SleekAdversarySheet._onUseItem,
          useAction: SleekAdversarySheet._onUseAction,
          toggleCategory: SleekAdversarySheet._onToggleCategory,
        },
      },
      { inplace: false },
    );

    static PARTS = {
      sidebar: {
        template: "modules/daggerheart-sleek-ui/templates/sheets/adversaries/adversary-sheet-sidebar.hbs",
      },
      mainSheet: {
        template: "modules/daggerheart-sleek-ui/templates/sheets/adversaries/adversary-sheet-main.hbs",
      },
      limited: LIMITED_PART,
    };

    static SLEEK_TABS = [
      { id: "features", icon: "fa-solid fa-list-ul" },
      { id: "effects", icon: "fa-solid fa-sparkles" },
      { id: "notes", icon: "fa-solid fa-feather-pointed" },
    ];

    async _prepareContext(options) {
      const context = await super._prepareContext(options);
      const { type, attack, experiences } = this.actor.system;

      const typeLabel = CONFIG.DH.ACTOR.allAdversaryTypes()[type]?.label;
      context.adversaryTypeLabel = typeLabel ? game.i18n.localize(typeLabel) : (type ?? "");
      context.hasExperiences = !foundry.utils.isEmpty(experiences);

      Object.assign(context, getActorAttackContext(attack));
      context.attackBonus = formatAttackBonus(attack);
      context.attackRange = attack?.range;

      await this._prepareNotesContext(context, options);
      await this._prepareFeaturesContext(context, options);
      context.adversaryFeatures = await prepareNPCFeatures(context.features);
      context.adversaryEvolutionFeatures = await prepareNPCFeatures(context.evolutionFeatures);

      await this._prepareSidebarContext(context, options);
      context.pools = this.#preparePools(context.adversaryTags);

      return Object.assign(context, await prepareEffects(this.actor));
    }

    /**
     * The pools in use, each with the feature that gives it. That can be a feature of another adversary in the scene.
     * @param {object[]} [activeTags] From the system's sidebar context. Missing before 2.14.0
     */
    #preparePools(activeTags = []) {
      if (!activeTags.length) return [];

      const { scene } = this.document.token ?? this.document.getActiveTokens()[0] ?? {};
      const features = [this.actor, ...(scene?.tokens.map((token) => token.actor) ?? [])].flatMap((actor) => actor?.system.features ?? []);
      return Object.entries(this.actor.system.tags)
        .filter(([, tag]) => activeTags.includes(tag))
        .map(([id, { label, pool }]) => ({
          id,
          label,
          pool,
          feature: features.find((item) => item.system.pools?.some(({ tag }) => tag === id)),
        }));
    }

    async _prepareLimitedContext() {
      const { tier, type, typeData } = this.actor.system;
      const tags = [
        { label: game.i18n.localize(`DAGGERHEART.GENERAL.Tiers.${tier}`), tagClass: "tag-red" },
        { label: game.i18n.localize(CONFIG.DH.ACTOR.allAdversaryTypes()[type]?.label ?? type), tagClass: "tag-green" },
      ];
      if (type === "horde") {
        tags.push({ label: `${typeData.hordeHP} / ${game.i18n.localize("DAGGERHEART.GENERAL.HitPoints.short")}`, tagClass: "tag-green" });
      }
      return { ...(await super._prepareLimitedContext()), tags };
    }

    async _preparePartContext(partId, context, options) {
      context = await super._preparePartContext(partId, context, options);
      if (partId === "mainSheet") Object.assign(context, await this._prepareColossusContext(context.colossusData));
      return context;
    }

    /**
     * Cards for the framework and parts of a colossus.
     * @param {object} [colossusData] Set by the system when the sidebar renders in the same pass
     */
    async _prepareColossusContext(colossusData) {
      const { type, typeData } = this.document.system;
      if (type !== "colossus" || typeData?.type !== "colossus") {
        return { colossusParts: [], canPlaceColossusParts: false };
      }

      const parts = colossusData?.actors ?? (await typeData.calculatePartStatus()) ?? [];
      const colossusParts = parts.map(({ actor, role, active }) => ({
        uuid: actor?.uuid,
        name:
          actor?.name ??
          game.i18n.format("DAGGERHEART.GENERAL.missingX", { x: game.i18n.localize("DOCUMENT.Actor") }),
        img: actor?.img,
        framework: role === "framework",
        current: actor?.uuid === this.document.uuid,
        active,
      }));

      // The system can only place parts from the framework's token
      const canPlaceColossusParts =
        typeData.role === "framework" &&
        !!this.document.token &&
        parts.some(({ actor, role }) => role === "part" && actor && !actor.token);

      return { colossusParts, canPlaceColossusParts };
    }

    async _prepareNotesContext(context, options) {
      await super._prepareNotesContext(context, options);

      if (context.notes?.value) {
        context.notes.enriched = await foundry.applications.ux.TextEditor.enrichHTML(context.notes.value, {
          relativeTo: this.document,
          rollData: this.actor.getRollData(),
        });
      }
    }
  }

  registerSheet("adversary", SleekAdversarySheet, { showsFear: true });
}
