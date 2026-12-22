import { getActorAttackContext } from "../helpers.js";
import { prepareEffects } from "../item-data.js";
import { LIMITED_PART, SleekSheet, getSystemSheet, registerSheet } from "./base-sheet.js";

export function registerCompanionSheet() {
  const DaggerheartCompanionSheet = getSystemSheet("companion", "CompanionSheet");
  if (!DaggerheartCompanionSheet) return;

  class SleekCompanionSheet extends SleekSheet(DaggerheartCompanionSheet) {
    static DEFAULT_OPTIONS = foundry.utils.mergeObject(
      super.DEFAULT_OPTIONS,
      {
        classes: ["daggerheart", "sheet", "actor", "sleek-ui", "sleek-companion"],
        window: { controls: [], resizable: true },
        position: { width: 370, height: 700 },
        actions: {
          modifyResource: SleekCompanionSheet._onModifyResource,
          toggleResource: SleekCompanionSheet._onToggleResource,
          useActorAttack: SleekCompanionSheet._onUseActorAttack,
          toggleCategory: SleekCompanionSheet._onToggleCategory,
        },
      },
      { inplace: false },
    );

    static PARTS = {
      mainSheet: {
        template: "modules/daggerheart-sleek-ui/templates/sheets/companions/companion-sheet-main.hbs",
      },
      limited: LIMITED_PART,
    };

    static SLEEK_TABS = [
      { id: "details", icon: "fa-solid fa-list-ul" },
      { id: "effects", icon: "fa-solid fa-sparkles" },
    ];

    async _prepareContext(options) {
      const context = await super._prepareContext(options);
      const { partner, attack, experiences } = this.actor.system;

      if (typeof partner === "string" && partner) context.partner = await fromUuid(partner);
      context.hasExperiences = !foundry.utils.isEmpty(experiences);

      return Object.assign(context, getActorAttackContext(attack), await prepareEffects(this.actor));
    }

    async _prepareLimitedContext() {
      const { partner, levelData } = this.actor.system;
      const level = `${game.i18n.localize("DAGGERHEART.GENERAL.level")} ${levelData.level.changed}`;
      return { tags: [{ label: level, tagClass: "tag-red" }], partner };
    }
  }

  registerSheet("companion", SleekCompanionSheet);
}
