const MODULE = "daggerheart-sleek-ui";

/**
 * Splits the chat card's result labels, such as "Damage: 14", into a label and a value, so the chat theme can style each.
 * The system draws them as one piece of text. When its markup no longer looks like that, the label is left as the system made it.
 */
function splitResultLabels(html) {
  for (const formula of html.querySelectorAll(".damage-section .roll-part-extra .roll-formula")) {
    // Expected: one text node with "Label: value", and at most an icon after it
    const text = [...formula.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
    const others = [...formula.children].filter((child) => child.tagName !== "I");
    if (!text || others.length) continue;

    const match = text.textContent.match(/^\s*([^:]+?)\s*:\s*(\S.*?)\s*$/s);
    if (!match) continue;

    const label = document.createElement("span");
    label.className = "result-label";
    label.textContent = match[1];

    const value = document.createElement("span");
    value.className = "result-value";
    value.textContent = match[2];

    text.replaceWith(label, value);
  }
}

export function registerChatLabels() {
  Hooks.on("renderChatMessageHTML", (message, html) => {
    if (!game.settings.get(MODULE, "themeChat")) return;
    splitResultLabels(html);
  });
}
