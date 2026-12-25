/**
 * useStorageSync — Custom hook that syncs React state with chrome.storage.
 * Fetches all data once at startup, then listens to chrome.storage.onChanged.
 *
 * Hooks into custom events to persist data across DOM contexts.
 * Data: groups (array), channelMap (object), settings (object), watchedVideos (Set).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { createGroupPath, makeGroupId, parseGroupPath } from '../utils/group-path.js';
import { log } from '../utils/logger.js';
import { StorageAPI } from '../utils/storage.js';
import { collectSubscribedChannels, mergeImportedChannels } from '../utils/subscription-import.js';
import { fetchChannelDetailsBatch } from '../utils/youtube-api.js';

const MOD = 'useStorageSync';

/**
 * Whether a channel entry needs a detail fetch. `handle === undefined` means
 * the handle was never checked; `null` means checked and unavailable.
 *
 * @param {string} id - Channel ID (map key).
 * @param {Object} entry - Channel map entry.
 * @param {boolean} force - Manual refresh: bypass the "already enriched" check.
 * @returns {boolean}
 */
export function needsEnrichment(id, entry, force = false) {
  const handleMissing = entry?.handle === undefined;
  if (force) return !entry?.avatar || handleMissing;
  const nameIsId = !entry?.name || entry.name === id || entry.name.startsWith('UC');
  return nameIsId || !entry?.avatar || handleMissing;
}

/**
 * Merge fetched channel details into a channel map in place. Only fills
 * missing values and never overwrites an existing handle. A `null` handle
 * from a successful fetch marks the channel as checked so it is not retried.
 *
 * @param {Object} channelMap - Fresh channel map from storage.
 * @param {Map<string, {name?: string|null, avatar?: string|null, handle?: string|null}>} results
 * @returns {Object} The same channel map.
 */
export function mergeEnrichedDetails(channelMap, results) {
  for (const [chId, details] of results) {
    const entry = channelMap[chId];
    if (!entry) continue;
    if (details.name && (!entry.name || entry.name === chId || entry.name.startsWith('UC'))) {
      entry.name = details.name;
    }
    if (!entry.avatar && details.avatar) {
      entry.avatar = details.avatar;
    }
    if (details.handle && !entry.handle) {
      entry.handle = details.handle;
    } else if (details.handle === null && entry.handle === undefined) {
      entry.handle = null;
    }
  }
  return channelMap;
}

export function useStorageSync() {
  const [groups, setGroups] = useState([]);
  const [channelMap, setChannelMap] = useState({});
  const [settings, setSettings] = useState({});
  const [watchedVideos, setWatchedVideos] = useState({});
  const [loading, setLoading] = useState(true);
  const [enrichmentStatus, setEnrichmentStatus] = useState(null); // null | 'running' | { done: N, total: N }

  // Keep a ref to the latest channelMap so we never use stale closures
  const channelMapRef = useRef({});
  const loadedRef = useRef(false);
  const enrichingRef = useRef(false);

  // Keep ref in sync
  useEffect(() => {
    channelMapRef.current = channelMap;
  }, [channelMap]);

  // Initial load
  useEffect(() => {
    let cancelled = false;

    async function load() {
      log.info(MOD, 'Loading initial data from storage...');

      // Use direct storage access for reliability
      const data = await StorageAPI.localGet(['groups', 'channelMap', 'settings', 'watchedVideos']);

      if (cancelled) return;

      const loadedGroups = data.groups || [];
      const loadedChannelMap = data.channelMap || {};
      const loadedSettings = data.settings || {};
      const loadedWatched = data.watchedVideos || {};

      setGroups(loadedGroups);
      setChannelMap(loadedChannelMap);
      channelMapRef.current = loadedChannelMap;
      setSettings(loadedSettings);
      setWatchedVideos(loadedWatched);
      setLoading(false);
      loadedRef.current = true;

      log.info(MOD, 'Initial data loaded', {
        groups: loadedGroups.length,
        channels: Object.keys(loadedChannelMap).length,
      });
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // Listen for storage changes
  useEffect(() => {
    if (!StorageAPI.isAlive()) return;

    function handleChanges(changes, area) {
      if (area !== 'local') return;

      if (changes.groups) {
        setGroups(changes.groups.newValue || []);
        log.debug(MOD, 'Groups updated from storage');
      }
      if (changes.channelMap) {
        const newMap = changes.channelMap.newValue || {};
        setChannelMap(newMap);
        channelMapRef.current = newMap;
        log.debug(MOD, `ChannelMap updated from storage (${Object.keys(newMap).length} channels)`);
      }
      if (changes.settings) {
        setSettings(changes.settings.newValue || {});
        log.debug(MOD, 'Settings updated from storage');
      }
      if (changes.watchedVideos) {
        setWatchedVideos(changes.watchedVideos.newValue || {});
      }
    }

    try {
      chrome.storage.onChanged.addListener(handleChanges);
      return () => {
        try {
          chrome.storage.onChanged.removeListener(handleChanges);
        } catch (_) {}
      };
    } catch (_) {
      log.warn(MOD, 'Cannot listen to storage changes — context may be invalidated');
    }
  }, []);

  // Update groups
  const updateGroups = useCallback(async (newGroups) => {
    setGroups(newGroups);
    await StorageAPI.localSet({ groups: newGroups });
  }, []);

  /**
   * ATOMIC updateGroup — merges partial changes into one group record.
   * Reads fresh `groups` from storage, recurses through nested `children`,
   * writes once, and updates React state. Used for fields such as `note`
   * where a full-array write from React state could drop concurrent edits.
   *
   * @param {string} groupId - ID of the group to update.
   * @param {Object} changes - Partial group fields to merge.
   * @returns {Promise<boolean>} True when the group was found and written.
   */
  const updateGroup = useCallback(async (groupId, changes) => {
    if (!loadedRef.current) {
      log.warn(MOD, 'Refusing to update group — data not loaded yet');
      return false;
    }
    if (!groupId || !changes || typeof changes !== 'object') return false;

    // Read FRESH data from storage so concurrent group edits are preserved.
    const stored = await StorageAPI.localGet(['groups']);
    const current = stored.groups || [];

    let found = false;
    const mergeGroup = (list) =>
      list.map((g) => {
        if (g.id === groupId) {
          found = true;
          return { ...g, ...changes };
        }
        if (g.children?.length > 0) {
          return { ...g, children: mergeGroup(g.children) };
        }
        return g;
      });

    const merged = mergeGroup(current);
    if (!found) {
      log.warn(MOD, `Cannot update group ${groupId} — not found`);
      return false;
    }

    await StorageAPI.localSet({ groups: merged });
    setGroups(merged);
    log.debug(MOD, `Group ${groupId} atomically updated`);
    return true;
  }, []);

  /**
   * ATOMIC updateChannelMap — merges changes into the CURRENT storage state.
   * Never uses stale React state. Does: read from storage → merge → write back.
   *
   * @param {Object} changes - Object with channelId keys to add/update.
   *   Example: { 'UCxxx': { name: 'Foo', groups: ['g1'] } }
   * @param {string[]} [removeIds] - Optional array of channel IDs to remove.
   */
  const updateChannelMap = useCallback(async (changes, removeIds = []) => {
    if (!loadedRef.current) {
      log.warn(MOD, 'Refusing to update channelMap — data not loaded yet');
      return;
    }

    // Read FRESH data from storage to avoid any stale state issues
    const stored = await StorageAPI.localGet(['channelMap']);
    const current = stored.channelMap || {};

    // Merge changes
    const merged = { ...current };

    // If `changes` is a plain partial update object
    if (changes && typeof changes === 'object') {
      for (const [chId, entry] of Object.entries(changes)) {
        merged[chId] = { ...merged[chId], ...entry };
      }
    }

    // Remove any specified IDs
    for (const id of removeIds) {
      delete merged[id];
    }

    // Write back
    await StorageAPI.localSet({ channelMap: merged });

    // Update React state
    setChannelMap(merged);
    channelMapRef.current = merged;

    log.debug(MOD, `ChannelMap atomically updated (${Object.keys(merged).length} channels total)`);
  }, []);

  /**
   * ATOMIC watch-event recording - reads fresh `channelMap` from storage,
   * merges only the channel's `firstWatched`/`lastWatched` fields, writes once,
   * and updates React state.
   *
   * The event is skipped when the channel is not already stored; observing a
   * watch page must never create channel entries.
   *
   * @param {string} channelId - Stored channel ID.
   * @param {{videoId: string, title?: string, watchedAt?: number}} video
   * @returns {Promise<boolean>} True when the event is persisted or no write is needed; false on persistence failure.
   */
  const recordWatchEvent = useCallback(async (channelId, video) => {
    if (!loadedRef.current) {
      log.warn(MOD, 'Refusing to record watch event - data not loaded yet');
      return false;
    }
    if (!channelId || !video?.videoId) return false;

    const watchedAt = Number.isFinite(video.watchedAt) ? video.watchedAt : Date.now();
    const event = {
      videoId: video.videoId,
      title: video.title || '',
      watchedAt,
    };

    // Read FRESH data from storage so concurrent channel edits are preserved.
    const stored = await StorageAPI.localGet(['channelMap']);
    const current = stored.channelMap || {};
    const entry = current[channelId];
    if (!entry) {
      log.debug(MOD, `Skipping watch event for unstored channel ${channelId}`);
      return true;
    }

    const nextEntry = { ...entry };
    const first = entry.firstWatched;
    const last = entry.lastWatched;

    if (!first || watchedAt < (first.watchedAt || 0)) {
      nextEntry.firstWatched = event;
    }
    if (!last || watchedAt >= (last.watchedAt || 0)) {
      nextEntry.lastWatched = event;
    }

    // Nothing changed (an older event arrived) - avoid an unnecessary write.
    if (nextEntry.firstWatched === first && nextEntry.lastWatched === last) {
      return true;
    }

    const merged = { ...current, [channelId]: nextEntry };
    const ok = await StorageAPI.localSet({ channelMap: merged });
    if (!ok) {
      log.warn(MOD, `Failed to persist watch event for ${channelId}: ${event.videoId}`);
      return false;
    }

    setChannelMap(merged);
    channelMapRef.current = merged;

    log.debug(MOD, `Recorded watch event for ${channelId}: ${event.videoId}`);
    return true;
  }, []);

  /**
   * ATOMIC create-group-path-and-assign - resolves a slash-separated group path
   * (creating missing parents/leaf, reusing case-insensitive matches) and adds
   * the target group ID to the channel's `groups`. Reads fresh `groups` and
   * `channelMap` once, writes only the changed keys once, and updates React
   * state only after a successful write.
   *
   * @param {string} path - Group path, e.g. "Tech/AI".
   * @param {string} channelId - Channel to assign to the leaf group.
   * @returns {Promise<{ok: boolean, existing?: boolean, group?: Object}>}
   */
  const createGroupPathAndAssign = useCallback(async (path, channelId) => {
    if (!loadedRef.current) {
      log.warn(MOD, 'Refusing to create group path - data not loaded yet');
      return { ok: false };
    }
    const segments = parseGroupPath(path);
    if (segments.length === 0 || !channelId) return { ok: false };

    // Read FRESH data so concurrent group/channel edits are preserved.
    const stored = await StorageAPI.localGet(['groups', 'channelMap']);
    const currentGroups = stored.groups || [];
    const currentMap = stored.channelMap || {};

    const {
      groups: nextGroups,
      targetGroup,
      existing,
    } = createGroupPath(currentGroups, segments, makeGroupId);
    if (!targetGroup) return { ok: false };

    const entry = currentMap[channelId] || { name: channelId, groups: [] };
    const currentMemberGroups = entry.groups || [];
    const nextMap = currentMemberGroups.includes(targetGroup.id)
      ? currentMap
      : {
          ...currentMap,
          [channelId]: {
            ...entry,
            groups: [...currentMemberGroups, targetGroup.id],
          },
        };

    const writes = {};
    if (!existing) writes.groups = nextGroups;
    if (nextMap !== currentMap) writes.channelMap = nextMap;
    if (Object.keys(writes).length === 0) {
      return { ok: true, existing: true, group: targetGroup };
    }

    const ok = await StorageAPI.localSet(writes);
    if (!ok) {
      log.warn(MOD, `Failed to persist group path "${segments.join('/')}" for ${channelId}`);
      return { ok: false };
    }

    if (writes.groups) setGroups(writes.groups);
    if (writes.channelMap) {
      setChannelMap(writes.channelMap);
      channelMapRef.current = writes.channelMap;
    }

    log.debug(
      MOD,
      `${existing ? 'Reused' : 'Created'} group "${segments.join('/')}" for ${channelId}`,
    );
    return { ok: true, existing, group: targetGroup };
  }, []);

  /**
   * Import the subscription channels rendered on the current `/feed/channels`
   * page into the channel map. Reads fresh storage, merges non-destructively,
   * writes once, and updates React state.
   */
  const importSubscribedChannels = useCallback(async () => {
    if (!loadedRef.current) {
      log.warn(MOD, 'Refusing to import subscriptions — data not loaded yet');
      return { found: 0, added: 0, updated: 0, skipped: 0 };
    }

    const { channels, skipped } = await collectSubscribedChannels();

    // Read FRESH data from storage so a concurrent write is merged, not clobbered.
    const stored = await StorageAPI.localGet(['channelMap']);
    const current = stored.channelMap || {};
    const { channelMap: merged, added, updated } = mergeImportedChannels(current, channels);

    await StorageAPI.localSet({ channelMap: merged });
    setChannelMap(merged);
    channelMapRef.current = merged;

    log.info(
      MOD,
      `Subscription import: ${channels.length} found, ${added} added, ${updated} updated, ${skipped} skipped`,
    );
    return { found: channels.length, added, updated, skipped };
  }, []);

  const updateSettings = useCallback(async (newSettings) => {
    setSettings((prev) => ({ ...prev, ...newSettings }));
    const stored = await StorageAPI.localGet(['settings']);
    const merged = { ...(stored.settings || {}), ...newSettings };
    await StorageAPI.localSet({ settings: merged });
  }, []);

  const toggleWatched = useCallback(
    async (video) => {
      // Accept either the full video object or a bare video ID.
      const videoId = typeof video === 'string' ? video : video?.videoId;
      if (!videoId) return;

      // Atomic toggle in storage — read fresh so a concurrent mark is preserved.
      const stored = await StorageAPI.localGet(['watchedVideos']);
      const watched = stored.watchedVideos || {};
      const isAdding = !watched[videoId];
      const next = { ...watched };
      let markedAt = null;

      if (isAdding) {
        markedAt = Date.now();
        next[videoId] = markedAt;
      } else {
        delete next[videoId];
      }

      setWatchedVideos(next);
      await StorageAPI.localSet({ watchedVideos: next });

      // Only adding a mark counts as a watch event; removing it leaves history
      // untouched. Videos without a usable channel ID still toggle normally.
      if (isAdding && typeof video === 'object' && video?.channelId) {
        await recordWatchEvent(video.channelId, {
          videoId,
          title: video.title || '',
          watchedAt: markedAt,
        });
      }
    },
    [recordWatchEvent],
  );

  /**
   * Enrich channels that are missing names, avatars, or handles.
   * Can be called manually from Dashboard or runs automatically after load.
   */
  const enrichChannels = useCallback(async (force = false) => {
    if (enrichingRef.current) return;
    enrichingRef.current = true;
    setEnrichmentStatus('running');

    try {
      const stored = await StorageAPI.localGet(['channelMap']);
      const current = stored.channelMap || {};

      // Find channels needing enrichment
      const needsEnrich = Object.entries(current)
        .filter(([id, entry]) => needsEnrichment(id, entry, force))
        .map(([id]) => id);

      if (needsEnrich.length === 0) {
        log.info(MOD, 'All channels already enriched');
        setEnrichmentStatus({ done: 0, total: 0 });
        enrichingRef.current = false;
        return;
      }

      log.info(MOD, `Enriching ${needsEnrich.length} channels...`);

      const results = await fetchChannelDetailsBatch(needsEnrich, (done, total) => {
        setEnrichmentStatus({ done, total });
      });

      // Merge results into storage atomically
      if (results.size > 0) {
        const freshStored = await StorageAPI.localGet(['channelMap']);
        const freshMap = freshStored.channelMap || {};
        mergeEnrichedDetails(freshMap, results);
        await StorageAPI.localSet({ channelMap: freshMap });
        setChannelMap(freshMap);
        channelMapRef.current = freshMap;
        log.info(MOD, `Enriched ${results.size} channels with details`);
      }

      setEnrichmentStatus({ done: needsEnrich.length, total: needsEnrich.length });
    } catch (err) {
      log.error(MOD, 'Enrichment failed', err.message);
      setEnrichmentStatus(null);
    } finally {
      enrichingRef.current = false;
    }
  }, []);

  // Auto-enrich after initial load (3s delay to not block UI)
  useEffect(() => {
    if (loading) return;
    const timer = setTimeout(() => {
      enrichChannels(false);
    }, 3000);
    return () => clearTimeout(timer);
  }, [loading, enrichChannels]);

  return {
    groups,
    channelMap,
    settings,
    watchedVideos,
    loading,
    enrichmentStatus,
    enrichChannels,
    importSubscribedChannels,
    updateGroups,
    updateGroup,
    updateChannelMap,
    updateSettings,
    toggleWatched,
    recordWatchEvent,
    createGroupPathAndAssign,
  };
}
