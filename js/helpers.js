
export const categories = {
  software: "Software & Developer Tools",
  books: "Coding & Programming Books",
  gadgets: "Developer Gadgets",
  accessories: "Developer Setup Accessories"
};

export function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;"
    };

    return entities[char];
  });
}

export function slugify(value = "") {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function lines(value = "") {
  return String(value)
    .split("\n")
    .map(item => item.trim())
    .filter(Boolean);
}

export function setYears() {
  document.querySelectorAll("[data-year]").forEach(element => {
    element.textContent = new Date().getFullYear();
  });
}

export function safeExternal(url) {
  try {
    const parsed = new URL(url);

    if (
      parsed.protocol !== "https:" &&
      parsed.protocol !== "http:"
    ) {
      return "#";
    }

    return parsed.href;
  } catch {
    return "#";
  }
}

export function showMessage(element, message, type = "error") {
  if (!element) return;

  element.textContent = message;
  element.dataset.type = type;
  element.hidden = false;
}
