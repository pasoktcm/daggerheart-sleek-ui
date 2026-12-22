import { getBeastformPortrait } from "../../helpers.js";
import { BaseMinisheet, runSheetAction } from "./base-minisheet.js";

class PartyMinisheet extends BaseMinisheet {
  type = "party";
  sheetName = "SleekPartySheet";
  template = "modules/daggerheart-sleek-ui/templates/sheets/party/party-minisheet.hbs";

  actions = {
    openSheet: this.actions.openSheet,
    openMemberSheet: (event, target) => this._openMember(target.closest("[data-actor-uuid]")?.dataset.actorUuid),
    triggerRest: runSheetAction,
    tagTeamRoll: runSheetAction,
    groupRoll: runSheetAction,
  };

  /** Selects the member's token, or opens the member's sheet when there is no token on this scene. */
  async _openMember(uuid) {
    const member = uuid && (await fromUuid(uuid));
    if (!member?.testUserPermission(game.user, "OBSERVER")) return;

    const token = canvas.tokens?.placeables.find((t) => t.actor === member);
    if (!token) return member.sheet?.render(true);

    token.control({ releaseOthers: true });
    canvas.animatePan({ x: token.x, y: token.y });
  }

  _isMember(actor) {
    return !!actor && !!this.actor?.system.partyMembers?.some((member) => member === actor);
  }

  _onUpdateActor(actor) {
    if (actor === this.actor || this._isMember(actor)) this.render();
  }

  _onUpdateItem(item) {
    if (this._isMember(item.parent)) this.render();
  }

  _onUpdateEffect(actor) {
    // The system applies the change to the actor after this hook
    if (this._isMember(actor)) queueMicrotask(() => this.render());
  }

  async _prepareContext(actor) {
    const levelOf = (member) =>
      game.user.isGM ? CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER : member.getUserLevel(game.user);

    const partyMembersData = (actor.system.partyMembers ?? [])
      .filter(Boolean)
      .sort((a, b) => levelOf(b) - levelOf(a) || a.name.localeCompare(b.name))
      .map((member) => {
        const { resources, armorScore } = member.system;
        return {
          actor: member,
          actorUuid: member.uuid,
          beastformPortrait: getBeastformPortrait(member),
          hopeValue: resources?.hope?.value ?? 0,
          hopeMax: resources?.hope?.max ?? 0,
          hitPointsValue: resources?.hitPoints?.value ?? 0,
          hitPointsMax: resources?.hitPoints?.max ?? 0,
          stressValue: resources?.stress?.value ?? 0,
          stressMax: resources?.stress?.max ?? 0,
          armorValue: armorScore?.value ?? 0,
          armorMax: armorScore?.max ?? 0,
        };
      });

    const { hidePartyStats } = game.settings.get(CONFIG.DH.id, CONFIG.DH.SETTINGS.gameSettings.Metagaming);
    return {
      ...(await super._prepareContext(actor)),
      isGM: game.user.isGM,
      showStats: hidePartyStats === "never" || (hidePartyStats === "players" && game.user.isGM),
      partyMembersData,
    };
  }
}

export function registerPartyMiniSheet() {
  new PartyMinisheet().register();
}
