import { getUnarmedAttack, isEvolutionInactiveFeature, recallDomainCardFromVault, rollAttackDamage } from "./helpers.js";

/* Clicks on cards and resources, shared by the sheets and the minisheets. */

// Clicking one of these must not open or close the card it sits on
const CARD_CONTROLS = [
  ".card-controls",
  '[data-action="useItem"]',
  '[data-action="useActorAttack"]',
  '[data-action="useAction"]',
  ".uses-resource",
  ".simple-resource",
  ".die-resource",
  ".dice-resource",
  ".recall-resource",
  ".roll-damage",
  ".quantity-resource",
  ".actor-attack-roll",
  ".resource-pip",
].join(", ");

function onClick(root, selector, handler) {
  root.querySelectorAll(selector).forEach((element) => {
    element.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      return handler(element, event);
    });
  });
}

function onRightClick(root, selector, handler) {
  root.querySelectorAll(selector).forEach((element) => {
    element.addEventListener(
      "contextmenu",
      (event) => {
        // Keeps the card's own context menu closed
        event.preventDefault();
        event.stopImmediatePropagation();
        return handler(element, event);
      },
      true,
    );
  });
}

/** The item a control belongs to. Features of another evolution state can't be used, so they give null. */
export async function getCardItem(element) {
  const uuid = element.dataset.itemUuid || element.closest("[data-item-uuid]")?.dataset.itemUuid;
  if (!uuid) return null;
  const item = await fromUuid(uuid);
  return isEvolutionInactiveFeature(item) ? null : item;
}

/* ====================
   ITEM RESOURCES
   ==================== */

/** @param {1|-1} amount Uses to spend, or to give back */
async function changeUses(element, amount) {
  const item = await getCardItem(element);
  const action = item?.system.actions?.get(element.dataset.actionId);
  if (!action?.uses) return;

  const { value } = action.uses;
  const available = amount < 0 ? value : action.remainingUses;
  if (available > 0) await action.update({ "uses.value": value + amount });
}

/** @param {(current: number) => number} getValue */
async function changeResource(element, getValue) {
  const item = await getCardItem(element);
  if (!item) return;
  await item.update({ "system.resource.value": getValue(item.system.resource.value || 0) });
}

async function toggleDieUsed(element) {
  const item = await getCardItem(element);
  const index = element.dataset.dice;
  const state = item?.system.resource.diceStates[index];
  if (!state) return;
  await item.update({ [`system.resource.diceStates.${index}.used`]: !state.used });
}

function attachItemResourceListeners(root) {
  onClick(root, ".uses-resource", (element) => changeUses(element, -1));
  onRightClick(root, ".uses-resource", (element) => changeUses(element, 1));

  onClick(root, ".simple-resource", (element) => {
    const max = parseInt(element.dataset.max) || 0;
    return changeResource(element, (current) => Math.min(max, current + 1));
  });
  onClick(root, ".die-resource", (element) => {
    const faces = parseInt(element.dataset.dieFaces.replace("d", "")) || 6;
    return changeResource(element, (current) => (current + 1) % (faces + 1));
  });
  onRightClick(root, ".simple-resource, .die-resource", (element) => {
    return changeResource(element, (current) => Math.max(0, current - 1));
  });

  onClick(root, ".dice-resource .dice-value", toggleDieUsed);
}

/* ====================
   ROLLS
   ==================== */

async function rollCardDamage(element, event, actor) {
  // Adversaries and companions have a single attack, which isn't an item
  if (element.matches(".actor-attack-roll")) return rollAttackDamage(event, actor.system.attack);
  if (element.dataset.itemUuid === "unarmed-attack") return rollAttackDamage(event, getUnarmedAttack(actor));

  const item = await getCardItem(element);
  return rollAttackDamage(event, item?.system.attack);
}

async function recallCard(element, event) {
  const item = await getCardItem(element);
  if (item) await recallDomainCardFromVault(item, event);
}

/* ====================
   ALL CARD CONTROLS
   ==================== */

/**
 * @param {HTMLElement} root
 * @param {Actor} actor
 */
export function attachCardControlListeners(root, actor) {
  attachItemResourceListeners(root);
  onClick(root, ".recall-resource", recallCard);
  onClick(root, ".roll-damage, .actor-attack-roll", (element, event) => rollCardDamage(element, event, actor));
}

/**
 * Opens and closes a card's description when its name is clicked.
 * @param {HTMLElement} root
 * @param {Set<string>} openCards Remembers the open cards by uuid, so they can be opened again after a render
 */
export function attachCardToggleListeners(root, openCards) {
  root.querySelectorAll(".card-text, .card-resource").forEach((element) => {
    element.addEventListener("click", (event) => {
      if (event.target.closest(CARD_CONTROLS)) return;

      const card = element.closest(".card-wrapper");
      const description = card?.querySelector(".card-body");
      const uuid =
        card?.querySelector("[data-actor-uuid]")?.dataset.actorUuid ??
        element.closest("[data-item-uuid]")?.dataset.itemUuid;
      if (!description || !uuid || uuid === "unarmed-attack") return;

      const open = description.style.display !== "flex";
      description.style.display = open ? "flex" : "none";
      if (open) openCards.add(uuid);
      else openCards.delete(uuid);
    });
  });
}

/** Opens the cards that were open before the last render. */
export function restoreOpenCards(root, openCards) {
  for (const uuid of openCards) {
    // A card in Quick Access has the same uuid as the full one, but no description
    root
      .querySelectorAll(`.card-header[data-item-uuid="${uuid}"], .card-header[data-actor-uuid="${uuid}"]`)
      .forEach((header) => {
        const description = header.closest(".card-wrapper")?.querySelector(".card-body");
        if (description) description.style.display = "flex";
      });
  }
}

/* ====================
   ACTOR RESOURCES
   ==================== */

/** Adds or removes an amount, keeping the value between 0 and its maximum. Armor is spread over its sources by the system. */
export async function modifyActorResource(actor, path, amount) {
  if (path === "system.armorScore.value") return actor.system.updateArmorValue({ value: amount });

  const current = foundry.utils.getProperty(actor, path);
  const max = foundry.utils.getProperty(actor, path.replace(".value", ".max"));
  await actor.update({ [path]: Math.max(0, Math.min(max, current + amount)) });
}

/** Sets a value from a clicked pip. Clicking the last filled pip empties it. */
export async function toggleActorResource(actor, path, clicked) {
  const current = foundry.utils.getProperty(actor, path);
  const value = Math.max(0, clicked === current ? current - 1 : clicked);

  if (path === "system.armorScore.value") return actor.system.updateArmorValue({ value: value - current });
  await actor.update({ [path]: value });
}

/** The left click on these is an action. The right click does the opposite of it. */
export function attachResourceListeners(root, actor) {
  const onContextMenu = (selector, handler) => {
    root.querySelectorAll(selector).forEach((element) => {
      element.addEventListener("contextmenu", (event) => {
        event.preventDefault();
        return handler(element.dataset);
      });
    });
  };

  onContextMenu('[data-action="modifyResource"]', ({ resource, amount }) => {
    return modifyActorResource(actor, resource, -parseInt(amount));
  });
  onContextMenu('[data-action="toggleResource"]', ({ resource, value }) => {
    return toggleActorResource(actor, resource, parseInt(value));
  });
}

/** The "Hope" label adds one hope with a click and removes one with a right click. */
export function attachHopeLabelListeners(root, actor) {
  const label = root.querySelector(".hope-container h3");
  if (!label) return;

  const path = "system.resources.hope.value";
  label.addEventListener("click", () => modifyActorResource(actor, path, 1));
  label.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    return modifyActorResource(actor, path, -1);
  });
}

/* ====================
   FEATURE ACTIONS
   ==================== */

/** Uses the single action that a button inside a card's description stands for. */
export async function useCardAction(element, event) {
  const uuid = element.dataset.itemUuid || element.closest("[data-item-uuid]")?.dataset.itemUuid;
  const { actionId } = element.dataset;
  if (!uuid || !actionId) return;

  const item = await fromUuid(uuid);
  if (!item) return ui.notifications.warn(game.i18n.localize("daggerheart-sleek-ui.notifications.itemNotFound"));
  if (isEvolutionInactiveFeature(item)) return;

  const action = item.system.actions?.get(actionId);
  if (!action) return ui.notifications.warn(game.i18n.localize("daggerheart-sleek-ui.notifications.actionNotFound"));

  await action.use(event);
}
