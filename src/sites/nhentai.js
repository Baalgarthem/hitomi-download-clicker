import { SiteStrategy } from './site-strategy.js';

const fields = new Map([
  ["artist", "artists"], ["group", "groups"], ["parody", "series"],
  ["character", "characters"], ["tag", "tags"], ["category", "categories"],
  ["language", "languages"]
]);

const triggerSelector = 'button#download[aria-haspopup="menu"]';
const itemSelector = 'button.download-menu-item[role="menuitem"]';
const formats = ["zip", "cbz"];
const headingSelector = "#info h1.title, #info h1, #info-block h1, h1.title";

function isGallery(doc) {
  return /^\/g\/\d+\/?$/.test(doc.location.pathname);
}

function enabled(element) {
  return element && !element.matches(":disabled, [aria-disabled='true'], .disabled");
}

function getMenu(trigger) {
  const wrapper = trigger.closest("#download-wrapper");
  if (wrapper) return wrapper.querySelector('.download-menu[role="menu"]');
  const sibling = trigger.nextElementSibling;
  return sibling?.matches('.download-menu[role="menu"]') ? sibling : null;
}

function getFormat(item) {
  const format = item.textContent.trim().toLowerCase();
  return formats.includes(format) ? format : null;
}

function readTag(link) {
  const name = link.querySelector(".name");
  if (name) return name.textContent.trim();

  // Some layouts only wrap the count. Keep digits belonging to the name.
  const copy = link.cloneNode(true);
  copy.querySelectorAll(".count").forEach(node => node.remove());
  return copy.textContent.trim().replace(/\s+/g, " ");
}

export class NHentaiStrategy extends SiteStrategy {
  constructor() {
    super("nhentai", "nhentai.net", {
      name: "nhentai",
      seriesLabel: "Parodias",
      formats,
      tagGroups: [
        { key: "tags", label: "Etiquetas" },
        { key: "categories", label: "Categorías" },
        { key: "languages", label: "Idiomas" },
        { key: "artists", label: "Artistas" },
        { key: "groups", label: "Grupos" }
      ]
    });
  }

  readMetadata(doc) {
    const values = Object.fromEntries(Array.from(fields.values(), key => [key, new Set()]));
    const root = doc.querySelector("#tags") ?? doc;
    for (const link of root.querySelectorAll(".tag-container .tags a[href]")) {
      const field = fields.get(link.pathname.split("/")[1]);
      if (!field || link.origin !== doc.location.origin) continue;
      const name = readTag(link);
      if (name) values[field].add(name);
    }
    return Object.fromEntries(Object.entries(values).map(([key, names]) => [key, [...names]]));
  }

  readFallbackAuthor(doc, hasGroup = false) {
    const heading = doc.querySelector(headingSelector);
    const before = heading?.querySelector(".before")?.textContent;
    // A convention code can precede the final [Artist] or [Group (Artist)] credit.
    const credit = before?.match(/\[([^\[\]]+)\]\s*$/u)?.[1].trim();
    if (!credit) return "";
    const artist = credit.match(/^[^()]+\s*\(\s*([^()]+?)\s*\)$/u)?.[1];
    if (artist) return artist.trim();
    return hasGroup || /[()]/u.test(credit) ? "" : credit;
  }

  readTitle(doc) {
    const heading = doc.querySelector(headingSelector);
    const pretty = heading?.querySelector(".pretty")?.textContent.trim();
    if (pretty) return pretty.replace(/\s+/g, " ");

    // A plain heading may still have credit and translation spans.
    const plain = heading?.cloneNode(true);
    plain?.querySelectorAll(".before, .after").forEach(node => node.remove());
    const title = plain?.textContent ?? doc.title;
    return title.replace(/\s*[\-|–—┃]\s*nhentai(?:\.net)?\b.*$/i, "").replace(/\s+/g, " ").trim();
  }

  findDownloadButton(doc, isVisible) {
    if (!isGallery(doc)) return null;
    const trigger = doc.querySelector(triggerSelector);
    if (enabled(trigger)) this.mountDownloader(trigger);
    return enabled(trigger) && isVisible(trigger) ? trigger : null;
  }

  mountDownloader(trigger) {
    const doc = trigger.ownerDocument;
    if (doc.getElementById("nhentai-custom-downloader")) return;
    const wrapper = trigger.closest("#download-wrapper") || trigger;
    const button = doc.createElement("button");
    button.id = "nhentai-custom-downloader";
    button.type = "button";
    const label = doc.createElement("span");
    label.className = "nhentai-downloader-label";
    label.textContent = "Descargar";
    button.appendChild(label);
    button.setAttribute("aria-label", "Abrir nhentai downloader");
    button.style.cssText = "position:relative;overflow:hidden;isolation:isolate;cursor:pointer;padding:10px 18px;border:1px solid #e75b83;border-radius:8px;background:#a82050;color:white;font-weight:700;";
    const ghost = doc.createElement("span");
    ghost.textContent = "nhentai downloader";
    ghost.setAttribute("aria-hidden", "true");
    ghost.style.cssText = "position:absolute;inset:0;z-index:-1;display:grid;place-items:center;white-space:nowrap;font-size:18px;opacity:.22;pointer-events:none;";
    button.prepend(ghost);
    button.addEventListener("click", () => doc.getElementById("hitomi-clicker-pastilla")?.click());
    wrapper.insertAdjacentElement("afterend", button);
    // Keep the native control available for programmatic ZIP and CBZ selection.
    wrapper.style.position = "absolute";
    wrapper.style.clipPath = "inset(50%)";
    wrapper.style.pointerEvents = "none";
    wrapper.setAttribute("aria-hidden", "true");
    trigger.tabIndex = -1;
  }

  updateDownloaderState(doc, processed, forced = false) {
    const button = doc.getElementById("nhentai-custom-downloader");
    if (!button) return;
    const label = button.querySelector(".nhentai-downloader-label");
    const text = processed ? (forced ? "Re-descargado" : "Descargado") : "Descargar";
    if (label.textContent !== text) label.textContent = text;
    button.disabled = processed;
    button.setAttribute("aria-label", text);
    button.style.cursor = processed ? "not-allowed" : "pointer";
    button.style.background = processed ? "#355d49" : "#a82050";
    button.style.borderColor = processed ? "#58a879" : "#e75b83";
  }

  async resolveAction(trigger, format, isVisible) {
    if (!formats.includes(format) || !enabled(trigger)) return null;

    const findItem = () => {
      const items = getMenu(trigger)?.querySelectorAll(itemSelector) ?? [];
      return Array.from(items).find(item => getFormat(item) === format && enabled(item) && isVisible(item));
    };

    if (trigger.getAttribute("aria-expanded") !== "true" && !findItem()) trigger.click();
    const item = findItem();
    if (item) return item;

    // Svelte creates the menu after the opener's click, sometimes on a later render.
    return new Promise(resolve => {
      const finish = result => {
        clearTimeout(timer);
        observer.disconnect();
        resolve(result);
      };
      const observer = new MutationObserver(() => {
        const action = findItem();
        if (action) finish(action);
      });
      const timer = setTimeout(() => finish(findItem() ?? null), 1500);
      observer.observe(trigger.parentElement, { childList: true, subtree: true, attributes: true, characterData: true });
    });
  }

  getManualAction(element) {
    const item = element.closest(itemSelector);
    if (!enabled(item) || !isGallery(item.ownerDocument)) return null;
    const trigger = item.ownerDocument.querySelector(triggerSelector);
    const format = getFormat(item);
    if (!trigger || !format || !getMenu(trigger)?.contains(item)) return null;
    return { trigger, format };
  }

  isDownload(element, isProgrammatic, reference) {
    if (!isGallery(element.ownerDocument) || element.tagName !== "A") return false;
    const href = element.getAttribute("href") || "";
    const name = reference || element.getAttribute("download") || "";
    if (/\.torrent\b|\/torrent\/|^magnet:/i.test(href + " " + name)) return false;
    return /\.(zip|cbz)(?:[?#]|$)/i.test(name) ||
      /\.(zip|cbz)(?:[?#]|$)/i.test(href) ||
      (isProgrammatic && href.startsWith("blob:"));
  }
}
