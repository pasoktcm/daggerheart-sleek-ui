import { formatWeaponDamageDisplay, getItemFeatures, getSuppressedMessage, getUnarmedAttack, isEvolutionInactiveFeature, localizeDocumentType } from "./helpers.js";

/* What the card templates need to know about items and effects, shared by the sheets and the minisheets. */

const localize = (key) => game.i18n.localize(key);
const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);
const enrich = (text, options) => foundry.applications.ux.TextEditor.implementation.enrichHTML(text, options);

/* ====================
   SHARED BY ALL ITEMS
   ==================== */

/** The highest cost among an item's actions, in hope or fear. */
function getActionCost(item, resource) {
  let highest = 0;
  for (const action of item.system.actions ?? []) {
    for (const cost of action.cost ?? []) {
      if (cost.key === resource) highest = Math.max(highest, cost.value);
    }
  }
  return highest;
}

/** Remaining uses of the first action that has a limit, or null. */
function getUsesData(item) {
  for (const action of item.system.actions ?? []) {
    if (!action.uses?.max) continue;

    const max = parseInt(action.uses.max);
    return {
      current: action.uses.value,
      max,
      remaining: max - action.uses.value,
      recovery: action.uses.recovery,
      actionId: action._id,
    };
  }
  return null;
}

/** The system's description, without GM notes and unrevealed secrets. */
function enrichDescription(item) {
  // For weapons and armor the system adds their features, which our cards list on their own
  const listsFeatures = item.type === "weapon" || item.type === "armor";
  if (!listsFeatures && item.system.getEnrichedDescription) return item.system.getEnrichedDescription({ gmNotes: false }, { secrets: false });
  return enrich(item.system.description, { relativeTo: item, rollData: item.getRollData() });
}

/**
 * The data every item card uses.
 * @param {Item} item
 * @param {object[]} [tags]
 */
export async function prepareItemCard(item, tags = []) {
  return {
    item,
    tags,
    hopeCost: getActionCost(item, "hope"),
    usesData: getUsesData(item),
    enrichedDescription: await enrichDescription(item),
  };
}

/* ====================
   FEATURES
   ==================== */

/** Features of adversaries, environments and NPCs, which cost fear. */
export function prepareNPCFeatures(features) {
  return Promise.all(
    (features ?? []).map(async (item) => ({
      item,
      isNPC: true,
      formLabel: localize(`DAGGERHEART.CONFIG.FeatureForm.${item.system.featureForm}`),
      fearCost: getActionCost(item, "fear"),
      usesData: getUsesData(item),
      enrichedDescription: await enrichDescription(item),
      inactive: isEvolutionInactiveFeature(item),
    })),
  );
}

/* ====================
   DOMAIN CARDS
   ==================== */

/** @returns {Promise<{loadoutCards: object[], vaultCards: object[], loadoutMax: number}>} */
export async function prepareDomainCards(actor) {
  const prepare = (cards) =>
    Promise.all(
      (cards ?? [])
        .sort((a, b) => a.sort - b.sort)
        .map((item) => {
          const { type, domain, level, recallCost } = item.system;
          const labels = [
            capitalize(type),
            capitalize(domain),
            `${localize("DAGGERHEART.GENERAL.level")} ${level}`,
            `${localize("DAGGERHEART.ITEMS.DomainCard.recallCost")}: ${recallCost}`,
          ];
          return prepareItemCard(item, labels.map((label) => ({ label, tagClass: "tag-orange" })));
        }),
    );

  const { loadout, vault } = actor.system.domainCards ?? {};
  const homebrew = game.settings.get(CONFIG.DH.id, CONFIG.DH.SETTINGS.gameSettings.Homebrew);
  return {
    loadoutCards: await prepare(loadout),
    vaultCards: await prepare(vault),
    loadoutMax: homebrew.maxLoadout + (actor.system.bonuses?.maxLoadout ?? 0),
  };
}

/* ====================
   INVENTORY
   ==================== */

/** The damage has icons in it, so the templates must not escape it. */
function getDamageLabel(attack) {
  const label = formatWeaponDamageDisplay(attack);
  return label && new Handlebars.SafeString(label);
}

async function prepareWeapon(item) {
  const { attack, burden, secondary } = item.system;
  const damage = getDamageLabel(attack);
  const trait = attack?.roll?.trait;

  const tags = [
    {
      label: localize(`DAGGERHEART.ITEMS.Weapon.${secondary ? "secondaryWeapon" : "primaryWeapon"}.full`),
      tagClass: "tag-green",
    },
    { label: trait ? capitalize(trait) : "", tagClass: "tag-blue" },
    { label: localize(`DAGGERHEART.CONFIG.Range.${attack.range}.name`), tagClass: "tag-blue" },
    { label: localize(`DAGGERHEART.CONFIG.Burden.${burden}`), tagClass: "tag-blue" },
    { label: damage, tagClass: "tag-blue" },
  ].filter((tag) => tag.label);

  return { ...(await prepareItemCard(item, tags)), features: await getItemFeatures(item), damage };
}

async function prepareArmor(item) {
  const { armor, baseThresholds } = item.system;
  const tags = [
    { label: `${localize("DAGGERHEART.ITEMS.Armor.baseScore")}: ${armor.max}`, tagClass: "tag-blue" },
    {
      label: `${localize("DAGGERHEART.ITEMS.Armor.baseThresholds.base")}: ${baseThresholds.major} / ${baseThresholds.severe}`,
      tagClass: "tag-blue",
    },
  ];

  return { ...(await prepareItemCard(item, tags)), features: await getItemFeatures(item) };
}

/** @returns {Promise<{weapons: object[], armors: object[], consumables: object[], loots: object[]}>} */
export async function prepareInventory(actor) {
  const prepare = (type, prepareItem) =>
    Promise.all(
      actor.items
        .filter((item) => item.type === type)
        .sort((a, b) => a.sort - b.sort)
        .map(prepareItem),
    );

  return {
    weapons: await prepare("weapon", prepareWeapon),
    armors: await prepare("armor", prepareArmor),
    consumables: await prepare("consumable", (item) => prepareItemCard(item)),
    loots: await prepare("loot", (item) => prepareItemCard(item)),
  };
}

/** The unarmed attack isn't an item, so it gets a stand-in. Null when the character doesn't use it. */
export function prepareUnarmedAttack(actor) {
  const attack = getUnarmedAttack(actor);
  if (!attack) return null;

  return {
    isUnarmed: true,
    item: {
      name: localize(attack.name || "DAGGERHEART.GENERAL.unarmedAttack"),
      img: attack.img,
      uuid: "unarmed-attack",
      system: { actions: new Map([[attack._id, attack]]), attack },
    },
    tags: [{ label: localize("DAGGERHEART.GENERAL.unarmedAttack"), tagClass: "tag-green" }],
    hopeCost: 0,
    usesData: null,
    enrichedDescription: "",
    damage: getDamageLabel(attack),
  };
}

/* ====================
   EFFECTS
   ==================== */

async function prepareEffect(effect) {
  const source = (effect.origin && (await fromUuid(effect.origin))) || effect.parent;
  const tags = source
    ? [{ label: `${localizeDocumentType(source.type)}: ${source.name}`, uuid: source.uuid, tagClass: "tag-plain" }]
    : [];

  const { rounds, seconds, turns } = effect.duration ?? {};
  const temporary = effect.isTemporary || rounds != null || seconds > 0 || turns != null;
  const statusTags = [
    ...[...(effect.statuses ?? [])].map(capitalize),
    localize(`DAGGERHEART.EFFECTS.Duration.${temporary ? "temporary" : "passive"}`),
  ].map((label) => ({ label, uuid: "", tagClass: "tag-blue" }));

  // Some of the system's effects have a translation key as their description
  let { description } = effect;
  if (description && /^[A-Z][A-Z_]+\./.test(description)) description = localize(description);

  return {
    item: effect,
    tags,
    statusTags,
    enrichedDescription: await enrich(description, { relativeTo: effect }),
    suppressedMessage: getSuppressedMessage(effect),
  };
}

/**
 * Effects from unequipped gear are left out, as on the system's sheets.
 * @returns {Promise<{activeEffects: object[], inactiveEffects: object[]}>}
 */
export async function prepareEffects(actor) {
  const effects = Array.from(actor.allApplicableEffects()).filter(
    (effect) => !effect.isSuppressed || !effect.transfer || effect.item?.system.equipped !== false,
  );
  return {
    activeEffects: await Promise.all(effects.filter((effect) => effect.active).map(prepareEffect)),
    inactiveEffects: await Promise.all(effects.filter((effect) => !effect.active).map(prepareEffect)),
  };
}
