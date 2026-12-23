import { formatAttackBonus, getActorAttackContext } from "../../helpers.js";
import { BaseMinisheet, runSheetAction } from "./base-minisheet.js";

class AdversaryMinisheet extends BaseMinisheet {
  type = "adversary";
  sheetName = "SleekAdversarySheet";
  template = "modules/daggerheart-sleek-ui/templates/sheets/adversaries/adversary-minisheet.hbs";
  expandedTemplate = "modules/daggerheart-sleek-ui/templates/sheets/adversaries/adversary-minisheet-expanded.hbs";
  showsEffects = true;
  showsFear = true;

  actions = {
    ...this.actions,
    reactionRoll: runSheetAction,
    increasePoolValue: runSheetAction,
    decreasePoolValue: runSheetAction,
  };

  _onUpdateActor(actor) {
    super._onUpdateActor(actor);

    // Colossus parts mirror stress, thresholds and experiences from their framework actor. The system
    // syncs them after this hook, so re-derive the part's data before rendering.
    if (actor !== this.actor && this.actor?.system.typeData?.frameworkActor?.uuid === actor.uuid) {
      this.actor.reset();
      this.render();
    }
  }

  _attachMinisheetListeners(root, actor) {
    super._attachMinisheetListeners(root, actor);

    // On the full sheet, the form saves the value
    root.querySelectorAll(".card-pool input").forEach((input) => {
      input.addEventListener("change", () => actor.update({ [input.name]: Number(input.value) }));
    });
  }

  async _prepareContext(actor) {
    // The full sheet already prepares the pool and feature cards
    const { pools = [], adversaryFeatures = [], adversaryEvolutionFeatures = [] } = await actor.sheet._prepareContext({});

    return {
      ...(await super._prepareContext(actor)),
      isNPC: true,
      isMinisheet: true,
      currentFear: game.settings.get(CONFIG.DH.id, CONFIG.DH.SETTINGS.gameSettings.Resources.Fear),
      pools,
      adversaryFeatures,
      adversaryEvolutionFeatures,
      ...getActorAttackContext(actor.system.attack),
      attackBonus: formatAttackBonus(actor.system.attack),
    };
  }
}

export function registerAdversaryMiniSheet() {
  new AdversaryMinisheet().register();
}
