/**
 * @typedef {Object} SiteMenu
 * @property {string} name
 * @property {string} [icon]
 * @property {string} seriesLabel
 * @property {Array<"zip"|"cbz">} [formats] Formats available in a native picker.
 * @property {Array<{key: string, label: string}>} tagGroups Keys in readMetadata(), in menu order.
 *
 * @typedef {Object} GalleryMetadata
 * @property {string[]} artists
 * @property {string[]} groups
 * @property {string[]} series
 * @property {string[]} characters
 * @property {string[]} tags
 * @property {string[]} [languages]
 * @property {string[]} [categories]
 */

/** Site adapters provide data and native controls. The UI owns the markup and events. */
export class SiteStrategy {
  /** @param {string} id @param {string} host @param {SiteMenu} menu */
  constructor(id, host, menu) {
    this.id = id;
    this.host = host;
    this.menu = menu;
  }

  matches(url) {
    return url.protocol === "https:" && url.hostname === this.host;
  }

  /** @returns {GalleryMetadata} */
  readMetadata(doc) {
    throw new Error("Implement readMetadata");
  }

  /** Consulted only if both the artist and group credits are missing or invalid. */
  readFallbackAuthor(doc) {
    return "";
  }

  readTitle(doc, author) {
    throw new Error("Implement readTitle");
  }

  findDownloadButton(doc, isVisible) {
    throw new Error("Implement findDownloadButton");
  }

  /** Return the actual action, which may appear asynchronously in a native menu. */
  async resolveAction(trigger, format, isVisible) {
    return trigger;
  }

  /** A direct download is also its own trigger. Menus only commit a format item. */
  getManualAction(element) {
    const trigger = element.closest("[data-hitomi-trigger]");
    return trigger ? { trigger, format: null } : null;
  }

  isDownload(element, isProgrammatic, reference) {
    throw new Error("Implement isDownload");
  }

  // Most sites need no repairs to native links.
  prepareLinks(doc) {}
}
