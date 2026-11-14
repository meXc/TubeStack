/**
 * Subscription import — reads the channel entries YouTube renders on
 * `/feed/channels` and turns them into channel-map entries.
 *
 * Kept separate from React and storage so the selectors can be adjusted when
 * YouTube markup changes. Only channels already rendered in the page are read;
 * YouTube lazy-loads the rest.
 */
import { log } from './logger.js';
import { resolveChannelId } from './youtube-api.js';

const MOD = 'SubscriptionImport';

const CHANNELS_SCOPE = 'ytd-browse[page-subtype="channels"]';
const RENDERER_SELECTOR = 'ytd-channel-renderer, ytd-grid-channel-renderer';
const HANDLE_CONCURRENCY = 4;

function _attr(el, name) {
  try {
    return el?.getAttribute?.(name) || '';
  } catch (_) {
    return '';
  }
}

function _text(el) {
  try {
    return (el?.textContent || '').trim();
  } catch (_) {
    return '';
  }
}

function _query(root, selector) {
  try {
    return root?.querySelector?.(selector) || null;
  } catch (_) {
    return null;
  }
}

function _queryAll(root, selector) {
  try {
    return Array.from(root?.querySelectorAll?.(selector) || []);
  } catch (_) {
    return [];
  }
}

/** True when the browser tab is on YouTube's channels page. */
function _onChannelsPath() {
  try {
    return (
      typeof location !== 'undefined' && location.pathname.replace(/\/+$/, '') === '/feed/channels'
    );
  } catch (_) {
    return false;
  }
}

/** Find the channels-page container, or null when this is not that page. */
function _findChannelsContainer(root) {
  if (!root) return null;

  try {
    if (root.matches?.(CHANNELS_SCOPE)) return root;
  } catch (_) {
    /* fake roots may not implement matches */
  }

  const scoped = _query(root, CHANNELS_SCOPE);
  if (scoped) return scoped;

  // YouTube occasionally changes the browse wrapper's attributes. On the
  // channels page, fall back to the main browse/shelf container that actually
  // holds channel renderers, so unrelated channel cards are still ignored.
  if (!_onChannelsPath()) return null;

  const candidates = [];
  for (const selector of ['ytd-browse', 'ytd-expanded-shelf-contents-renderer']) {
    try {
      if (root.matches?.(selector)) candidates.push(root);
    } catch (_) {
      /* ignore */
    }
    candidates.push(..._queryAll(root, selector));
  }

  for (const candidate of candidates) {
    if (_query(candidate, RENDERER_SELECTOR)) return candidate;
  }

  return null;
}

/** Read the display name from the channel renderer. */
function _readName(renderer) {
  const el =
    _query(renderer, '#channel-title yt-formatted-string#text') ||
    _query(renderer, 'ytd-channel-name yt-formatted-string#text') ||
    _query(renderer, 'yt-formatted-string#text') ||
    _query(renderer, '#channel-title') ||
    _query(renderer, '#text.ytd-channel-name') ||
    _query(renderer, '#channel-name');
  // Some renderers duplicate the name in a tooltip; collapse whitespace.
  return _text(el).replace(/\s+/g, ' ').trim();
}

/** Read the avatar URL from the channel renderer. */
function _readAvatar(renderer) {
  const img = _query(renderer, '#avatar img') || _query(renderer, 'yt-img-shadow img');
  const src = _attr(img, 'src') || _attr(img, 'data-thumb');
  if (!src) return null;
  return src.startsWith('//') ? `https:${src}` : src;
}

/** Read the optional channel description from the channel renderer. */
function _readDescription(renderer) {
  const el =
    _query(renderer, 'yt-formatted-string#description') ||
    _query(renderer, '#description yt-formatted-string') ||
    _query(renderer, '#description') ||
    _query(renderer, '#description-text');
  const text = _text(el).replace(/\s+/g, ' ').trim();
  return text || null;
}

/**
 * Read a renderer's identity. Prefers IDs embedded in the page markup so no
 * network lookup is needed; falls back to the channel handle. The handle is
 * also captured when an ID is present, since the channels page renders both.
 */
function _readIdentity(renderer) {
  const externalId = _attr(renderer, 'data-channel-external-id').trim();
  let id = externalId.startsWith('UC') ? externalId : null;

  const links = _queryAll(renderer, 'a[href]');
  if (!id) {
    for (const link of links) {
      const match = _attr(link, 'href').match(/\/channel\/(UC[\w-]+)/);
      if (match) {
        id = match[1];
        break;
      }
    }
  }

  let handle = null;
  for (const link of links) {
    const match = _attr(link, 'href').match(/\/@([^/?#]+)/);
    if (match) {
      handle = `@${match[1]}`;
      break;
    }
  }

  if (!id && !handle) return null;
  return { ...(id ? { id } : {}), ...(handle ? { handle } : {}) };
}

/**
 * Resolve unique handles with bounded concurrency. Duplicate handles share a
 * single resolver call.
 */
async function _resolveHandles(handles, resolver, limit = HANDLE_CONCURRENCY) {
  const unique = [...new Set(handles)];
  const resolved = new Map();
  let next = 0;

  async function worker() {
    while (next < unique.length) {
      const handle = unique[next++];
      try {
        const id = await resolver(handle);
        resolved.set(handle, id && String(id).startsWith('UC') ? id : null);
      } catch (err) {
        log.warn(MOD, `Failed to resolve ${handle}`, err?.message);
        resolved.set(handle, null);
      }
    }
  }

  const workers = Array.from({ length: Math.min(limit, unique.length) }, worker);
  await Promise.all(workers);
  return resolved;
}

/**
 * Collect the subscribed channels currently rendered on `/feed/channels`.
 *
 * @param {Document|Element} [root=document] - Page (or fake root for tests).
 * @param {(handle: string) => Promise<string|null>} [resolver] - Handle resolver,
 *   injectable for tests. Defaults to the YouTube API helper.
 * @returns {Promise<{channels: Array<{id: string, name: string, avatar: string|null, description: string|null, handle?: string}>, skipped: number}>}
 */
export async function collectSubscribedChannels(root = document, resolver = resolveChannelId) {
  const container = _findChannelsContainer(root);
  if (!container) {
    log.info(MOD, 'Channels page container not found — no subscriptions collected');
    return { channels: [], skipped: 0 };
  }

  const renderers = _queryAll(container, RENDERER_SELECTOR);
  log.info(MOD, `Found ${renderers.length} rendered subscription channel entries`);
  const entries = [];
  let skipped = 0;

  for (const renderer of renderers) {
    const identity = _readIdentity(renderer);
    if (!identity) {
      skipped++;
      continue;
    }
    entries.push({
      ...identity,
      name: _readName(renderer),
      avatar: _readAvatar(renderer),
      description: _readDescription(renderer),
    });
  }

  const handleIds = await _resolveHandles(
    entries.filter((entry) => entry.handle).map((entry) => entry.handle),
    resolver,
  );

  const channels = [];
  const byId = new Map();

  for (const entry of entries) {
    const id = entry.id || handleIds.get(entry.handle);
    if (!id) {
      skipped++;
      continue;
    }

    const existing = byId.get(id);
    if (existing) {
      if (!existing.name && entry.name) existing.name = entry.name;
      if (!existing.avatar && entry.avatar) existing.avatar = entry.avatar;
      if (!existing.description && entry.description) existing.description = entry.description;
      if (!existing.handle && entry.handle) existing.handle = entry.handle;
      continue;
    }

    const channel = {
      id,
      name: entry.name || '',
      avatar: entry.avatar || null,
      description: entry.description || null,
    };
    if (entry.handle) channel.handle = entry.handle;
    byId.set(id, channel);
    channels.push(channel);
  }

  log.info(MOD, `Collected ${channels.length} subscription channels`, { skipped });
  return { channels, skipped };
}

/**
 * Merge collected channels into an existing channel map without removing
 * anything. Existing groups are preserved; only missing name/avatar/description/
 * handle details are filled. New channels start with an empty group list.
 *
 * @param {Object} currentMap - Existing channelMap.
 * @param {Array<{id: string, name?: string, avatar?: string|null, description?: string|null, handle?: string}>} channels
 * @returns {{channelMap: Object, added: number, updated: number}}
 */
export function mergeImportedChannels(currentMap, channels) {
  const base = currentMap && typeof currentMap === 'object' ? currentMap : {};
  const merged = { ...base };
  let added = 0;
  let updated = 0;

  for (const channel of channels || []) {
    if (!channel?.id) continue;

    const existing = merged[channel.id];
    if (!existing) {
      const created = {
        name: channel.name || channel.id,
        avatar: channel.avatar || null,
        description: channel.description || null,
        groups: [],
      };
      if (channel.handle) created.handle = channel.handle;
      merged[channel.id] = created;
      added++;
      continue;
    }

    const next = { ...existing };
    let changed = false;
    const nameMissing = !next.name || next.name === channel.id;
    if (nameMissing && channel.name) {
      next.name = channel.name;
      changed = true;
    }
    if (!next.avatar && channel.avatar) {
      next.avatar = channel.avatar;
      changed = true;
    }
    if (!next.description && channel.description) {
      next.description = channel.description;
      changed = true;
    }
    if (!next.handle && channel.handle) {
      next.handle = channel.handle;
      changed = true;
    }
    if (changed) {
      merged[channel.id] = next;
      updated++;
    }
  }

  return { channelMap: merged, added, updated };
}
