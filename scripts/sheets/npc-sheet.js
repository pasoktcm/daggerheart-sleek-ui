import { prepareNPCFeatures } from "../item-data.js";
import { LIMITED_PART, SleekSheet, getSystemSheet, registerSheet } from "./base-sheet.js";

export function registerNPCSheet() {
  const DaggerheartNPCSheet = getSystemSheet("npc", "NPCSheet");
  if (!DaggerheartNPCSheet) return;

  class SleekNPCSheet extends SleekSheet(DaggerheartNPCSheet) {
    static DEFAULT_OPTIONS = foundry.utils.mergeObject(
      super.DEFAULT_OPTIONS,
      {
        classes: ["daggerheart", "sheet", "actor", "sleek-ui", "sleek-npc"],
        window: { controls: [] },
        position: { width: 750, height: 630 },
        actions: {
          useItem: SleekNPCSheet._onUseItem,
          useAction: SleekNPCSheet._onUseAction,
          toggleCategory: SleekNPCSheet._onToggleCategory,
        },
      },
      { inplace: false },
    );

    static PARTS = {
      sidebar: {
        template: "modules/daggerheart-sleek-ui/templates/sheets/npcs/npc-sheet-sidebar.hbs",
      },
      mainSheet: {
        template: "modules/daggerheart-sleek-ui/templates/sheets/npcs/npc-sheet-main.hbs",
      },
      limited: LIMITED_PART,
    };

    static SLEEK_TABS = [
      { id: "notes", icon: "fa-solid fa-feather-pointed" },
      { id: "features", icon: "fa-solid fa-list-ul" },
    ];

    async _prepareContext(options) {
      const context = await super._prepareContext(options);

      await this._prepareHeaderContext(context, options);
      await this._prepareNotesContext(context, options);
      await this._prepareFeaturesContext(context, options);
      context.npcFeatures = await prepareNPCFeatures(context.features);

      return context;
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

  registerSheet("npc", SleekNPCSheet, { showsFear: true });
}
