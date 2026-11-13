/**
 * WatchPageObserver — Records a local watch event while a video page is open.
 *
 * Mounted only on watch pages and keyed by the current video ID, so SPA
 * navigation between videos mounts a fresh observer. Observation waits for the
 * channel map to load, resolves the page's video and channel, records at most
 * once per mount, and skips channels that are not stored.
 */
import React, { useEffect, useRef } from 'react';
import { useGroups } from '../context/GroupsContext.jsx';
import { parseCurrentWatchVideo, resolveCurrentWatchChannelId } from '../utils/youtube-api.js';
import { log } from '../utils/logger.js';

const MOD = 'WatchPageObserver';
const RETRY_DELAY = 500;
const MAX_ATTEMPTS = 12; // ~6s, matching the video-page button's slow-layout tolerance

export default function WatchPageObserver({ videoId }) {
  const { channelMap, loading, recordWatchEvent } = useGroups();
  const recordedRef = useRef(false);

  useEffect(() => {
    if (loading || !videoId) return undefined;

    let cancelled = false;
    let timer = null;
    let attempts = 0;

    function retry() {
      if (cancelled || recordedRef.current) return;
      if (++attempts >= MAX_ATTEMPTS) {
        log.debug(MOD, 'Could not resolve watch page identity — skipping observation');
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

      if (!channelMap[channelId]) {
        log.debug(MOD, `Channel ${channelId} is not stored — skipping watch event`);
        return;
      }

      // Mark before the async write so storage-driven re-renders cannot
      // record the same page view twice.
      recordedRef.current = true;
      await recordWatchEvent(channelId, {
        videoId: currentVideoId,
        title: parsed.title,
        watchedAt: Date.now(),
      });
    }

    observe();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [loading, videoId, channelMap, recordWatchEvent]);

  return null;
}
