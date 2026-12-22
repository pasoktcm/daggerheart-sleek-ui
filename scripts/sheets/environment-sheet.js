import { prepareNPCFeatures } from "../item-data.js";
import { LIMITED_PART, SleekSheet, getSystemSheet, registerSheet } from "./base-sheet.js";

export function registerEnvironmentSheet() {
  const DaggerheartEnvironmentSheet = getSystemSheet("environment", "EnvironmentSheet");
  if (!DaggerheartEnvironmentSheet) return;

  class SleekEnvironmentSheet extends SleekSheet(DaggerheartEnvironmentSheet) {
    static DEFAULT_OPTIONS = foundry.utils.mergeObject(
      super.DEFAULT_OPTIONS,
      {
        classes: ["daggerheart", "sheet", "actor", "sleek-ui", "sleek-environment"],
        window: { controls: [] },
        position: { width: 540, height: 900 },
        actions: {
          useAction: SleekEnvironmentSheet._onUseAction,
          toggleCategory: SleekEnvironmentSheet._onToggleCategory,
        },
      },
      { inplace: false },
    );

    static PARTS = {
      mainSheet: {
        template: "modules/daggerheart-sleek-ui/templates/sheets/environments/environment-sheet-main.hbs",
      },
      limited: LIMITED_PART,
    };

    static SLEEK_TABS = [
      { id: "features", icon: "fa-solid fa-list-ul" },
      { id: "potentialAdversaries", icon: "fa-solid fa-users" },
      { id: "notes", icon: "fa-solid fa-feather-pointed" },
    ];

    async _prepareContext(options) {
      const context = await super._prepareContext(options);
      const { system } = this.actor;

      context.environmentType = system.type;
      context.environmentTypes = CONFIG.DH.ACTOR.environmentTypes;
      context.difficulty = system.difficulty;

      context.enrichedDescription = await this._enrich(system.description ?? "");
      context.enrichedImpulses = await this._enrich(system.impulses ?? "");
      await this._prepareNotesContext(context, options);

      await this._prepareFeaturesContext(context, options);
      context.environmentFeatures = await prepareNPCFeatures(context.features);
      context.adversaryCategories = await this._prepareAdversaryCategories();

      return context;
    }

    async _prepareLimitedContext() {
      const { tier, type } = this.actor.system;
      const tags = [{ label: game.i18n.localize(`DAGGERHEART.GENERAL.Tiers.${tier}`), tagClass: "tag-red" }];
      if (type) tags.push({ label: game.i18n.localize(`DAGGERHEART.CONFIG.EnvironmentType.${type}.label`), tagClass: "tag-green" });
      return { ...(await super._prepareLimitedContext()), tags };
    }

    _enrich(text) {
      return foundry.applications.ux.TextEditor.enrichHTML(text, {
        relativeTo: this.actor,
        rollData: this.actor.getRollData(),
      });
    }

    async _prepareNotesContext(context) {
      const value = this.actor.system.notes ?? "";
      context.notes = {
        field: this.actor.system.schema.getField("notes"),
        value,
        enriched: await this._enrich(value),
      };
    }

    async _prepareAdversaryCategories() {
      const categories = Object.entries(this.actor.system.potentialAdversaries ?? {});
      return Promise.all(
        categories.map(async ([categoryId, { label, adversaries }]) => ({
          categoryId,
          label,
          adversaries: (await Promise.all((adversaries ?? []).map((entry) => this._prepareAdversary(entry)))).filter(Boolean),
        })),
      );
    }

    /** The system may give an actor, a uuid, or an actor from a compendium without its data. */
    async _prepareAdversary(entry) {
      let adversary = typeof entry === "string" ? await fromUuid(entry) : entry;
      if (adversary && !adversary.system?.tier && !adversary.system?.type) {
        adversary = await fromUuid(adversary.uuid);
      }
      if (!adversary) return null;

      const { uuid, name, img } = adversary;
      const { tier = null, type = null } = adversary.system ?? {};
      const typeName = type ? game.i18n.localize(CONFIG.DH.ACTOR.allAdversaryTypes()[type]?.label ?? type) : null;
      return { uuid, name, img, tier, type, typeName };
    }
  }

  registerSheet("environment", SleekEnvironmentSheet, { showsFear: true });
}
