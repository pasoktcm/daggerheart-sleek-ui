/* The character's Quick Access list: item uuids and dividers, saved in a flag in display order. */

const MODULE = "daggerheart-sleek-ui";

export function getQuickAccess(actor) {
  return [...(actor.getFlag(MODULE, "quickAccess") ?? [])];
}

function setQuickAccess(actor, entries) {
  return actor.setFlag(MODULE, "quickAccess", entries);
}

export async function addToQuickAccess(actor, uuid) {
  const entries = getQuickAccess(actor);
  if (entries.includes(uuid)) {
    ui.notifications.warn(game.i18n.localize(`${MODULE}.quickAccess.alreadyInQuickAccess`));
    return;
  }
  await setQuickAccess(actor, [...entries, uuid]);
}

export async function removeFromQuickAccess(actor, uuid) {
  await setQuickAccess(
    actor,
    getQuickAccess(actor).filter((entry) => entry !== uuid),
  );
}

export async function addQuickAccessDivider(actor) {
  await setQuickAccess(actor, [`divider-${foundry.utils.randomID()}`, ...getQuickAccess(actor)]);
}

/**
 * Puts an entry in the place of another one. New entries go last when they weren't dropped on another entry.
 * @param {Actor} actor
 * @param {string} uuid
 * @param {string} [targetUuid] The entry it was dropped on
 */
export async function moveInQuickAccess(actor, uuid, targetUuid) {
  const entries = getQuickAccess(actor);
  const currentIndex = entries.indexOf(uuid);
  const targetIndex = entries.indexOf(targetUuid);

  if (currentIndex === -1) {
    // A divider that isn't on the list belongs to another character
    if (uuid.startsWith("divider-")) return;
    entries.splice(targetIndex === -1 ? entries.length : targetIndex, 0, uuid);
  } else {
    if (targetIndex === -1 || targetIndex === currentIndex) return;
    entries.splice(currentIndex, 1);
    entries.splice(targetIndex, 0, uuid);
  }
  await setQuickAccess(actor, entries);
}
