import { preloadHandlebarsTemplates } from "./helpers.js";
import { registerSettings, applyMinisheetScale, applyMinisheetOffset, applyTheme, applyThemeChat } from "./settings.js";
import { registerMinisheetKeybinding, registerMinisheetPlacement } from "./sheets/minisheets/utils-minisheet.js";
import { registerChatLabels } from "./chat-labels.js";
import { registerChatParticles } from "./chat-particles.js";

import { registerCharacterSheet } from "./sheets/character-sheet.js";
import { registerCompanionSheet } from "./sheets/companion-sheet.js";
import { registerPartySheet } from "./sheets/party-sheet.js";

import { registerAdversarySheet } from "./sheets/adversary-sheet.js";
import { registerEnvironmentSheet } from "./sheets/environment-sheet.js";
import { registerNPCSheet } from "./sheets/npc-sheet.js";

import { registerCharacterMiniSheet } from "./sheets/minisheets/minisheet-character.js";
import { registerCompanionMiniSheet } from "./sheets/minisheets/minisheet-companion.js";
import { registerPartyMiniSheet } from "./sheets/minisheets/minisheet-party.js";
import { registerAdversaryMiniSheet } from "./sheets/minisheets/minisheet-adversary.js";
import { registerEnvironmentMiniSheet } from "./sheets/minisheets/minisheet-environment.js";

Hooks.once("init", () => {
  preloadHandlebarsTemplates();
  registerSettings();
  registerMinisheetKeybinding();
  registerChatLabels();
  registerChatParticles();
});

Hooks.on("ready", () => {
  applyMinisheetScale();
  applyMinisheetOffset();
  applyTheme();
  applyThemeChat();
});

Hooks.once("ready", () => {
  registerCharacterSheet();
  registerCompanionSheet();
  registerPartySheet();

  registerAdversarySheet();
  registerEnvironmentSheet();
  registerNPCSheet();

  registerMinisheetPlacement();
  registerCharacterMiniSheet();
  registerCompanionMiniSheet();
  registerPartyMiniSheet();
  registerAdversaryMiniSheet();
  registerEnvironmentMiniSheet();
});
