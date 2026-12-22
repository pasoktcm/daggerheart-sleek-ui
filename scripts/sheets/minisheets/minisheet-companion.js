import { getActorAttackContext } from "../../helpers.js";
import { BaseMinisheet } from "./base-minisheet.js";

class CompanionMinisheet extends BaseMinisheet {
  type = "companion";
  sheetName = "SleekCompanionSheet";
  template = "modules/daggerheart-sleek-ui/templates/sheets/companions/companion-minisheet.hbs";
  expandedTemplate = "modules/daggerheart-sleek-ui/templates/sheets/companions/companion-minisheet-expanded.hbs";
  showsEffects = true;

  actions = {
    ...this.actions,
    // The system redirects the roll to the partner and spends the costs itself
    actionRoll: async (event, target, actor) => {
      const partner = await this._getPartner(actor);
      if (!partner) return;

      const action = game.i18n.localize("DAGGERHEART.GENERAL.Roll.action");
      await actor.diceRoll({
        event,
        title: `${action}: ${actor.name}`,
        headerTitle: `Companion ${action}`,
        roll: { trait: partner.system.spellcastModifierTrait?.key, companionRoll: true },
        hasRoll: true,
      });
    },
  };

  async _getPartner({ system: { partner } }) {
    return typeof partner === "string" && partner ? fromUuid(partner) : partner || null;
  }

  async _prepareContext(actor) {
    return {
      ...(await super._prepareContext(actor)),
      isMinisheet: true,
      partner: await this._getPartner(actor),
      ...getActorAttackContext(actor.system.attack),
    };
  }
}

export function registerCompanionMiniSheet() {
  new CompanionMinisheet().register();
}
