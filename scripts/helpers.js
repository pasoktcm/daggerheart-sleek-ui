/* ====================
   TEMPLATES
   ==================== */

export async function preloadHandlebarsTemplates() {
  const templatePaths = [
    // Character templates
    "modules/daggerheart-sleek-ui/templates/sheets/characters/sheet-main.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/characters/sheet-sidebar.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/characters/main/header.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/characters/main/tabs.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/characters/main/favorites.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/characters/tabs/features.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/characters/tabs/loadout.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/characters/tabs/biography.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/characters/minisheet.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/characters/minisheet-expanded.hbs",
    // Companion templates
    "modules/daggerheart-sleek-ui/templates/sheets/companions/companion-sheet-main.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/companions/main/companion-header.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/companions/main/companion-tabs.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/companions/tabs/companion-details.hbs",
    "modules/daggerheart-sleek-ui/templates/components/card-partner.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/companions/companion-minisheet.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/companions/companion-minisheet-expanded.hbs",
    // Party templates
    "modules/daggerheart-sleek-ui/templates/sheets/party/party-sheet-main.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/party/main/party-header.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/party/main/party-tabs.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/party/tabs/party-members.hbs",
    "modules/daggerheart-sleek-ui/templates/components/card-party-character.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/party/party-minisheet.hbs",
    // Adversary templates
    "modules/daggerheart-sleek-ui/templates/sheets/adversaries/adversary-sheet-main.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/adversaries/adversary-sheet-sidebar.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/adversaries/main/adversary-header.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/adversaries/main/adversary-tabs.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/adversaries/tabs/adversary-features.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/adversaries/adversary-minisheet.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/adversaries/adversary-minisheet-expanded.hbs",
    // Environment templates
    "modules/daggerheart-sleek-ui/templates/sheets/environments/environment-sheet-main.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/environments/main/environment-header.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/environments/main/environment-tabs.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/environments/tabs/environment-features.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/environments/tabs/environment-adversaries.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/environments/environment-minisheet.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/environments/environment-minisheet-scene.hbs",
    "modules/daggerheart-sleek-ui/templates/components/card-actor.hbs",
    "modules/daggerheart-sleek-ui/templates/components/card-colossus-part.hbs",
    // NPC templates
    "modules/daggerheart-sleek-ui/templates/sheets/npcs/npc-sheet-main.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/npcs/npc-sheet-sidebar.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/npcs/main/npc-tabs.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/npcs/tabs/npc-features.hbs",
    // Shared components
    "modules/daggerheart-sleek-ui/templates/sheets/tabs/inventory.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/tabs/effects.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/tabs/notes.hbs",
    "modules/daggerheart-sleek-ui/templates/sheets/limited-view.hbs",
    "modules/daggerheart-sleek-ui/templates/components/tabs-floating.hbs",
    "modules/daggerheart-sleek-ui/templates/components/tabs-basic.hbs",
    "modules/daggerheart-sleek-ui/templates/components/currency.hbs",
    "modules/daggerheart-sleek-ui/templates/components/category-header.hbs",
    "modules/daggerheart-sleek-ui/templates/components/card-feature.hbs",
    "modules/daggerheart-sleek-ui/templates/components/card-domain.hbs",
    "modules/daggerheart-sleek-ui/templates/components/card-weapon.hbs",
    "modules/daggerheart-sleek-ui/templates/components/card-armor.hbs",
    "modules/daggerheart-sleek-ui/templates/components/card-loot.hbs",
    "modules/daggerheart-sleek-ui/templates/components/card-effect.hbs",
    "modules/daggerheart-sleek-ui/templates/components/card-attack.hbs",
    "modules/daggerheart-sleek-ui/templates/components/card-pool.hbs",
    "modules/daggerheart-sleek-ui/templates/components/card-icon.hbs",
    "modules/daggerheart-sleek-ui/templates/components/card-resources.hbs",
    "modules/daggerheart-sleek-ui/templates/components/card-controls.hbs",
    "modules/daggerheart-sleek-ui/templates/components/card-remove.hbs",
    "modules/daggerheart-sleek-ui/templates/components/card-body.hbs",
    "modules/daggerheart-sleek-ui/templates/components/divider.hbs",
    "modules/daggerheart-sleek-ui/templates/components/res-dice.hbs",
    "modules/daggerheart-sleek-ui/templates/components/res-die.hbs",
    "modules/daggerheart-sleek-ui/templates/components/res-hope.hbs",
    "modules/daggerheart-sleek-ui/templates/components/res-recall.hbs",
    "modules/daggerheart-sleek-ui/templates/components/res-simple.hbs",
    "modules/daggerheart-sleek-ui/templates/components/res-uses.hbs",
    "modules/daggerheart-sleek-ui/templates/components/res-quantity.hbs",
    "modules/daggerheart-sleek-ui/templates/components/res-fear.hbs",
  ];
  return loadTemplates(templatePaths);
}

/* ====================
   RESOURCE MANAGEMENT
   ==================== */

function _getResourceTooltipPosition(target) {
  const pad = game.tooltip.constructor.TOOLTIP_MARGIN_PX ?? 5;
  const anchor = target.getBoundingClientRect();

  return {
    top: `${anchor.bottom + pad}px`,
    left: `${anchor.left}px`,
    bottom: "",
    right: "",
  };
}

export async function toggleResourceManagement(event, button, actor) {
  event.preventDefault();
  event.stopPropagation();

  if (document.body.querySelector(".locked-tooltip .resource-management-container")) {
    game.tooltip.dismissLockedTooltips();
    return;
  }

  const resources = Object.entries(actor.system.availableExtraResources).reduce((acc, [key, resource]) => {
    const resourceData = actor.system.resources[key];
    if (!resourceData) return acc;

    acc[key] = {
      id: key,
      label: game.i18n.localize(resource.label),
      value: resourceData.value,
      max: resourceData.max,
      fullIcon: resource.images?.full ?? { value: "fa-solid fa-circle", isIcon: true },
      emptyIcon: resource.images?.empty ?? { value: "fa-regular fa-circle", isIcon: true },
    };

    return acc;
  }, {});

  if (!Object.keys(resources).length) return;

  const htmlContent = await foundry.applications.handlebars.renderTemplate(
    "systems/daggerheart/templates/ui/tooltip/resourceManagement.hbs",
    { resources },
  );

  const target = button.closest(".resource-section");
  if (!target) return;

  const resourceManager = target.querySelector(".resource-manager");
  const position = _getResourceTooltipPosition(target);

  game.tooltip.deactivate();
  game.tooltip.dismissLockedTooltips();

  const lockedTooltip = game.tooltip.createLockedTooltip(position, htmlContent, {
    cssClass: "bordered-tooltip dh-style",
  });

  resourceManager?.classList.add("inverted");

  Hooks.once(CONFIG.DH.HOOKS.hooksConfig.lockedTooltipDismissed, () => {
    resourceManager?.classList.remove("inverted");
  });

  lockedTooltip.querySelectorAll(".resource-value").forEach((element) => {
    element.addEventListener("click", async (clickEvent) => {
      const pip = clickEvent.target.closest(".resource-value");
      if (!pip) return;

      const { resource, value: textValue } = pip.dataset;
      const inputValue = Number.parseInt(textValue);
      const decreasing = inputValue <= actor.system.resources[resource].value;
      const value = decreasing ? inputValue - 1 : inputValue;

      await actor.update({ [`system.resources.${resource}.value`]: value }, { render: false });

      const section = pip.closest(".resource-section");
      for (const pipEl of section.querySelectorAll(".resource-value")) {
        const showFull = Number.parseInt(pipEl.dataset.value) <= value;
        pipEl.querySelector(".full")?.classList.toggle("hidden", !showFull);
        pipEl.querySelector(".empty")?.classList.toggle("hidden", showFull);
      }
    });
  });
}

/* ====================
   ARMOR MANAGEMENT
   ==================== */

function _armorSourceOrder(origin) {
  switch (origin?.type) {
    case "class":
    case "subclass":
    case "ancestry":
    case "community":
    case "feature":
    case "domainCard":
      return 2;
    case "loot":
    case "consumable":
      return 3;
    case "character":
      return 4;
    case "weapon":
      return 5;
    case "armor":
      return 6;
    default:
      return 1;
  }
}

function _getArmorSources(actor) {
  const rawArmorSources = Array.from(actor.allApplicableEffects()).filter((x) => x.system.armorData);
  if (actor.system.armor) rawArmorSources.push(actor.system.armor);

  const data = rawArmorSources.map((doc) => {
    const origin = doc.origin ? foundry.utils.fromUuidSync(doc.origin) : doc;
    const useParentName = doc.parent && !(doc.parent instanceof Actor) && doc.parent.type !== "armor";
    const name = doc.origin || !useParentName ? doc.name : doc.parent.name;

    return {
      origin,
      name,
      document: doc,
      data: doc.system.armor ?? doc.system.armorData,
      disabled: !!doc.disabled || !!doc.isSuppressed,
    };
  });

  return data.sort((a, b) => _armorSourceOrder(a.origin) - _armorSourceOrder(b.origin));
}

function _getArmorTooltipPosition(target, direction) {
  const pad = game.tooltip.constructor.TOOLTIP_MARGIN_PX ?? 5;
  const anchor = target.getBoundingClientRect();
  const right = `${window.innerWidth - anchor.right}px`;

  if (direction === "UP") {
    return {
      top: "",
      left: "",
      bottom: `${window.innerHeight - anchor.top + pad}px`,
      right,
    };
  }

  return {
    top: `${anchor.bottom + pad}px`,
    left: "",
    bottom: "",
    right,
  };
}

function _setArmorSlotIcon(icon, filled) {
  if (filled) {
    icon.classList.remove("fa-regular", "fa-shield-halved");
    icon.classList.add("fa-solid", "fa-shield");
  } else {
    icon.classList.remove("fa-solid", "fa-shield-halved");
    icon.classList.add("fa-regular", "fa-shield");
  }
}

function _getArmorSourceCurrent(document) {
  if (document.type === "armor") {
    return document.system.armor.current;
  }
  if (document.system.armorData) {
    return document.system.armorData.current;
  }
  return 0;
}

async function _syncArmorSlotIcons(container) {
  if (!container) return;

  const slot = container.querySelector(".armor .slot");
  if (!slot?.dataset.uuid) return;

  const document = await foundry.utils.fromUuid(slot.dataset.uuid);
  if (!document) return;

  const current = _getArmorSourceCurrent(document);

  for (const icon of container.querySelectorAll(".armor .slot i")) {
    const index = Number.parseInt(icon.dataset.index);
    _setArmorSlotIcon(icon, index < current);
  }
}

export async function toggleArmorManagement(event, button, actor) {
  event.preventDefault();
  event.stopPropagation();

  if (document.body.querySelector(".locked-tooltip .armor-management-container")) {
    game.tooltip.dismissLockedTooltips();
    return;
  }

  const target = button.closest(".resource-container");
  if (!target) return;

  const armorSources = _getArmorSources(actor)
    .filter((s) => !s.disabled)
    .toReversed()
    .map(({ name, document, data }) => ({
      ...data,
      uuid: document.uuid,
      name,
    }));

  if (!armorSources.length) return;

  const isMinisheet = !!target.closest(".minisheet");
  const direction = isMinisheet ? "UP" : "DOWN";
  const useResourcePips = game.settings.get(CONFIG.DH.id, CONFIG.DH.SETTINGS.gameSettings.appearance).useResourcePips;
  const htmlContent = await foundry.applications.handlebars.renderTemplate(
    "systems/daggerheart/templates/ui/tooltip/armorManagement.hbs",
    { sources: armorSources, useResourcePips },
  );

  const CharacterSheet = CONFIG.Actor.sheetClasses.character["daggerheart.CharacterSheet"]?.cls;
  const position = _getArmorTooltipPosition(target, direction);

  game.tooltip.deactivate();
  game.tooltip.dismissLockedTooltips();

  const lockedTooltip = game.tooltip.createLockedTooltip(position, htmlContent, {
    cssClass: "bordered-tooltip dh-style",
  });

  for (const slotBar of lockedTooltip.querySelectorAll(".slot-bar.armor")) {
    await _syncArmorSlotIcons(slotBar);
  }

  if (CharacterSheet?.armorSourcePipUpdate) {
    lockedTooltip.querySelectorAll(".armor .slot").forEach((element) => {
      element.addEventListener("click", async (event) => {
        await CharacterSheet.armorSourcePipUpdate(event);
        await _syncArmorSlotIcons(element.closest(".slot-bar"));
      });
    });
  }
}

/* ====================
   TOOLTIPS
   ==================== */

/** Dismiss the active hover tooltip when the pointer leaves tooltip triggers. */
export function dismissHoverTooltip(event) {
  const hoveredElement = document.elementFromPoint(event.clientX, event.clientY);
  const isOverTooltipTrigger = hoveredElement?.closest("[data-tooltip], [data-tooltip-text]");
  if (!isOverTooltipTrigger && game.tooltip?.active) {
    game.tooltip.deactivate();
  }
}

/* ====================
   DOMAIN CARDS
   ==================== */

/**
 * Recall a domain card from vault, showing the cost dialog with a proper title.
 * @param {Item} item
 * @param {Event} event
 */
export async function recallDomainCardFromVault(item, event) {
  const sys = item?.system;
  if (!sys?.toggleVault) return;

  if (sys.recallCost === 0) {
    return sys.toggleVault(event, false);
  }

  const cls = game.system.api.models.actions.actionsTypes.effect;
  const action = new cls(
    {
      ...cls.getSourceConfig(sys),
      type: "effect",
      name: "DAGGERHEART.APPLICATIONS.ContextMenu.recall",
      chatDisplay: false,
      cost: [{ key: "stress", value: sys.recallCost }],
    },
    { parent: sys },
  );

  const config = await action.use(event);
  if (config) {
    await sys.toggleVault(event, false);
  }
}

/* ====================
   BEASTFORM
   ==================== */

/** @param {Actor} actor */
export function isBeastformActive(actor) {
  return !!actor.effects?.find((x) => !x.disabled && x.type === "beastform");
}

/** @param {Actor} actor @returns {string|null} */
export function getBeastformPortrait(actor) {
  if (!game.settings.get("daggerheart-sleek-ui", "beastformPortrait")) return null;
  if (!isBeastformActive(actor)) return null;
  return actor.prototypeToken?.ring?.subject?.texture || null;
}

/* ====================
   I18N
   ==================== */

const ACTOR_DOCUMENT_TYPES = new Set(["character", "companion", "adversary", "environment", "npc", "party"]);

/** @param {string} type @returns {string} */
export function localizeDocumentType(type) {
  const unknown = game.i18n.localize("daggerheart-sleek-ui.unknown");
  if (!type) return unknown;
  const key = ACTOR_DOCUMENT_TYPES.has(type) ? `TYPES.Actor.${type}` : `TYPES.Item.${type}`;
  const localized = game.i18n.localize(key);
  return localized === key ? unknown : localized;
}

/* ====================
   UNARMED ATTACK
   ==================== */

/** The actor's attack when no weapon is equipped, or null. Beastforms use it for their own attack. */
export function getUnarmedAttack(actor) {
  return actor.system.usesUnarmed ? actor.system.attack : null;
}

/** Rolls only the damage of an attack, without the attack roll. */
export async function rollAttackDamage(event, attack) {
  const config = await attack?.prepareConfig(event);
  if (!config) return;
  config.roll = null;
  config.hasRoll = false;
  return attack.workflow.get("damage")?.execute(config, null, true);
}

/* ====================
   ADVERSARY EVOLUTION FEATURES
   ==================== */

/** @param {Item} item */
export function isEvolutionInactiveFeature(item) {
  return item?.system?.inactive === true;
}

/* ====================
   ACTOR ATTACK
   ==================== */

/**
 * Attack display data for adversary/companion sheets. The attack and its main damage can both be null.
 * @param {object|null} attack
 * @returns {{attack: object|null, attackDamage: string, attackDamageType: string[]}}
 */
export function getActorAttackContext(attack) {
  const main = attack?.damage?.main;
  return {
    attack: attack ?? null,
    attackDamage: main ? attack.getDamageFormula() : "",
    attackDamageType: [...(main?.type ?? [])],
  };
}

/**
 * The attack bonus is a formula, so it may be empty, a signed number or an expression.
 * @param {object|null} attack
 * @returns {string}
 */
export function formatAttackBonus(attack) {
  const bonus = attack?.roll?.bonus;
  if (!bonus) return "-";
  if (!Number.isNumeric(bonus)) return `+${bonus}`;
  return Number(bonus) < 0 ? `${Number(bonus)}` : `+${Number(bonus)}`;
}

/* ====================
   WEAPON DAMAGE
   ==================== */

/** A weapon or unarmed attack's damage formula, followed by the icons of its damage types. */
export function formatWeaponDamageDisplay(attack) {
  const formula = attack?.getDamageFormula();
  if (!formula) return "";

  const icons = [...(attack.damage.main.type ?? [])].map((type) => `<i class="fa-solid ${CONFIG.DH.GENERAL.damageTypes[type].icon}"></i>`);
  return icons.length ? `${formula}&nbsp;&nbsp;${icons.join(" ")}` : formula;
}

/* ====================
   INVENTORY
   ==================== */

/** Amount boxes on the minisheets. The system takes care of the ones on full sheets. */
export function attachQuantityListeners(root) {
  root.querySelectorAll(".inventory-item-quantity").forEach((input) => {
    input.addEventListener("click", (event) => event.stopPropagation());
    input.addEventListener("change", async (event) => {
      const target = event.currentTarget.closest("[data-item-uuid]");
      if (!target) return;
      const item = await fromUuid(target.dataset.itemUuid);
      await item?.update({ "system.quantity": event.currentTarget.value });
    });
  });
}

/* ====================
   WEAPON & ARMOR FEATURES
   ==================== */

/** Names and descriptions of a weapon or armor's features, with codes such as @Lookup and @Resolve filled in from the item. */
export async function getItemFeatures(item) {
  const key = item.type === "armor" ? "armorFeatures" : "weaponFeatures";
  const homebrew = game.settings.get(CONFIG.DH.id, CONFIG.DH.SETTINGS.gameSettings.Homebrew)?.itemFeatures?.[key] ?? {};
  const rollData = item.getRollData();

  const features = await Promise.all(
    (item.system[key] ?? []).map(async ({ value }) => {
      const config = homebrew[value] ?? CONFIG.DH.ITEM[key][value];
      if (!config) return null;

      const description = value in homebrew ? (config.description ?? "") : game.i18n.localize(config.description);
      return {
        name: game.i18n.localize(config.label ?? config.name),
        description: await foundry.applications.ux.TextEditor.implementation.enrichHTML(description, { relativeTo: item, rollData }),
      };
    }),
  );
  return features.filter(Boolean);
}

/* ====================
   EFFECTS
   ==================== */

/** Explains why an enabled effect isn't applying, such as an unmet condition. Null when it applies or is turned off. */
export function getSuppressedMessage(effect) {
  if (effect.disabled || !effect.isSuppressed) return null;

  const rollData = (effect.item ?? effect.actor)?.getRollData();
  const reason = effect.system.testConditionals(rollData) ? "general" : "invalid";
  return game.i18n.localize(`DAGGERHEART.UI.Tooltip.suppressedEffect.${reason}`);
}

/* ====================
   ITEM TRANSFERS
   ==================== */

/**
 * Announces a completed item transfer. The system only returns an array when it moved the item itself;
 * cancelled, refused and GM-relayed transfers return something else and stay silent.
 */
export function notifyItemTransfer(result, item, source, target) {
  if (!Array.isArray(result) || !source || source === target) return;

  const fromParty = source.type === "party";
  ui.notifications.info(
    game.i18n.format(`daggerheart-sleek-ui.notifications.${fromParty ? "transferredFrom" : "transferredTo"}`, {
      item: item.name,
      source: source.name,
      target: target.name,
    }),
  );
}
