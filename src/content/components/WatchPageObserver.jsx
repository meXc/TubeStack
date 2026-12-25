/**
 * WatchPageObserver - Records a local watch event while a video page is open.
 *
 * Mounted only on watch pages and keyed by the current video ID, so SPA
 * navigation between videos mounts a fresh observer. Observation waits for the
 * channel map to load, resolves the page's video and channel, records at most
 * once per mount, and skips channels that are not stored.
 */
import { useEffect, useRef } from 'react';
import { useGroups } from '../context/GroupsContext.jsx';
import { log } from '../utils/logger.js';
import { parseCurrentWatchVideo, resolveCurrentWatchChannelId } from '../utils/youtube-api.js';

const MOD = 'WatchPageObserver';
const RETRY_DELAY = 500;
const MAX_ATTEMPTS = 12; // ~6s, matching the video-page button's slow-layout tolerance

export default function WatchPageObserver({ videoId }) {
  const { channelMap, loading, recordWatchEvent } = useGroups();
  const recordedRef = useRef(false);
  const channelMapRef = useRef(channelMap);

  // Keep a current snapshot for membership checks without restarting the effect.
  useEffect(() => {
    channelMapRef.current = channelMap;
  }, [channelMap]);

  useEffect(() => {
    if (loading || !videoId) return undefined;

    let cancelled = false;
    let timer = null;
    let attempts = 0;

    function retry() {
      if (cancelled || recordedRef.current) return;
      if (++attempts >= MAX_ATTEMPTS) {
        log.debug(MOD, 'Could not record watch page event - giving up for this mount');
        return;
      }
      timer = setTimeout(observe, RETRY_DELAY);
    }

    async function observe() {
      if (cancelled || recordedRef.current) return;

      const parsed = parseCurrentWatchVideo();
      const currentVideoId = parsed.videoId || videoId;
      const channelId = await resolveCurrentWatchChannelId();

      if (cancelled || recordedRef.current) return;

      if (!currentVideoId || !channelId) {
        retry();
        return;
      }

      if (!channelMapRef.current[channelId]) {
        log.debug(MOD, `Channel ${channelId} is not stored - skipping watch event`);
        return;
      }

      const ok = await recordWatchEvent(channelId, {
        videoId: currentVideoId,
        title: parsed.title,
        watchedAt: Date.now(),
      });

      if (cancelled) return;

      if (ok) {
        // Mark only after persistence/no-op confirmation so transient failures
        // can retry within this same mount.
        recordedRef.current = true;
        return;
      }

      log.debug(MOD, `Watch event persistence failed for ${channelId} - will retry`);
      retry();
    }

    observe();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [loading, videoId, recordWatchEvent]);

  return null;
}
