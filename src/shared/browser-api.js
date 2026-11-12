/**
 * Browser API compatibility helpers.
 *
 * Firefox (and Chrome 148+) expose promise-based `browser.*` extension APIs,
 * while older Chrome versions only expose callback-based `chrome.*` APIs.
 * These helpers return promises in both environments so call sites can simply
 * `await` them.
 */

function getBrowserApi() {
  return typeof globalThis !== 'undefined' ? globalThis.browser : undefined;
}

function getChromeApi() {
  return typeof globalThis !== 'undefined' ? globalThis.chrome : undefined;
}

function lastError(chromeApi) {
  return chromeApi?.runtime?.lastError;
}

/**
 * Read values from an extension storage area.
 *
 * @param {'local'|'sync'} area
 * @param {string|string[]|object|null} keys
 * @returns {Promise<object>}
 */
export function storageGet(area, keys) {
  const browserApi = getBrowserApi();
  if (browserApi?.storage?.[area]?.get) {
    return browserApi.storage[area].get(keys);
  }

  const chromeApi = getChromeApi();
  const storageArea = chromeApi?.storage?.[area];
  if (!storageArea?.get) {
    return Promise.reject(new Error(`storage.${area}.get is not available`));
  }

  return new Promise((resolve, reject) => {
    storageArea.get(keys, (result) => {
      const error = lastError(chromeApi);
      if (error) {
        reject(new Error(error.message || `storage.${area}.get failed`));
        return;
      }
      resolve(result);
    });
  });
}

/**
 * Write values to an extension storage area.
 *
 * @param {'local'|'sync'} area
 * @param {object} items
 * @returns {Promise<void>}
 */
export function storageSet(area, items) {
  const browserApi = getBrowserApi();
  if (browserApi?.storage?.[area]?.set) {
    return browserApi.storage[area].set(items);
  }

  const chromeApi = getChromeApi();
  const storageArea = chromeApi?.storage?.[area];
  if (!storageArea?.set) {
    return Promise.reject(new Error(`storage.${area}.set is not available`));
  }

  return new Promise((resolve, reject) => {
    storageArea.set(items, () => {
      const error = lastError(chromeApi);
      if (error) {
        reject(new Error(error.message || `storage.${area}.set failed`));
        return;
      }
      resolve();
    });
  });
}

/**
 * Query browser tabs.
 *
 * @param {object} queryInfo
 * @returns {Promise<Array<object>>}
 */
export function tabsQuery(queryInfo) {
  const browserApi = getBrowserApi();
  if (browserApi?.tabs?.query) {
    return browserApi.tabs.query(queryInfo);
  }

  const chromeApi = getChromeApi();
  if (!chromeApi?.tabs?.query) {
    return Promise.reject(new Error('tabs.query is not available'));
  }

  return new Promise((resolve, reject) => {
    chromeApi.tabs.query(queryInfo, (tabs) => {
      const error = lastError(chromeApi);
      if (error) {
        reject(new Error(error.message || 'tabs.query failed'));
        return;
      }
      resolve(tabs);
    });
  });
}
