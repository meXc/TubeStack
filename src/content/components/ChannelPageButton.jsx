/**
 * ChannelPageButton — Group dropdown on channel pages.
 * Lets the user add/remove the current channel from groups.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useGroups } from '../context/GroupsContext.jsx';
import { flattenGroups } from '../utils/group-path.js';
import { log } from '../utils/logger.js';
import {
  parseCurrentChannelHandle,
  parseCurrentChannelInfo,
  resolveChannelId,
} from '../utils/youtube-api.js';
import NewGroupForm from './NewGroupForm.jsx';

const MOD = 'ChannelPageBtn';

export default function ChannelPageButton() {
  const { groups, channelMap, updateChannelMap, createGroupPathAndAssign } = useGroups();
  const [channelId, setChannelId] = useState(null);
  const [showMenu, setShowMenu] = useState(false);
  const [loading, setLoading] = useState(true);
  const menuRef = useRef(null);

  // Resolve the current channel once on mount; later channelMap updates are handled by storage sync.
  // biome-ignore lint/correctness/useExhaustiveDependencies: mount-only resolution avoids re-running on every channelMap update
  useEffect(() => {
    let cancelled = false;
    async function resolve() {
      setLoading(true);
      const info = parseCurrentChannelInfo();
      if (!info) {
        setLoading(false);
        return;
      }

      let id = null;
      if (info.type === 'id') {
        id = info.channelId;
      } else if (info.type === 'handle') {
        id = await resolveChannelId(info.handle);
      } else if (info.type === 'slug') {
        id = await resolveChannelId(info.slug);
      }

      if (!cancelled && id) {
        setChannelId(id);
        // Auto-register channel name, avatar, and handle (partial update — safe
        // even during loading). Runs for missing avatars and missing handles so
        // channels registered earlier can gain a handle without losing data.
        const existing = channelMap[id];
        const handle = parseCurrentChannelHandle(info);
        const needsHandle = !!handle && !existing?.handle;
        if (!existing?.avatar || needsHandle) {
          const patch = {};
          if (!existing?.avatar) {
            const name =
              document.querySelector(
                '#channel-name yt-formatted-string, #channel-header ytd-channel-name yt-formatted-string',
              )?.textContent ||
              existing?.name ||
              id;
            const avatar =
              document.querySelector(
                'yt-page-header-renderer yt-img-shadow img, #channel-header-container yt-img-shadow img, ytd-c4-tabbed-header-renderer #avatar img',
              )?.src ||
              existing?.avatar ||
              null;
            patch.name = name;
            patch.avatar = avatar;
            patch.groups = existing?.groups || [];
          }
          if (needsHandle) patch.handle = handle;
          await updateChannelMap({ [id]: patch });
        }
      }
      if (!cancelled) setLoading(false);
    }
    resolve();
    return () => {
      cancelled = true;
    };
  }, []);

  // Close menu on outside click
  useEffect(() => {
    const handleClick = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setShowMenu(false);
      }
    };
    if (showMenu) document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [showMenu]);

  const toggleGroup = useCallback(
    async (groupId) => {
      if (!channelId) return;
      const entry = channelMap[channelId] || { name: channelId, groups: [] };
      const currentGroups = entry.groups || [];
      const isInGroup = currentGroups.includes(groupId);

      const newGroups = isInGroup
        ? currentGroups.filter((g) => g !== groupId)
        : [...currentGroups, groupId];

      // Partial update — only this channel, never overwrites others
      await updateChannelMap({ [channelId]: { ...entry, groups: newGroups } });
      log.info(
        MOD,
        `Channel ${channelId} ${isInGroup ? 'removed from' : 'added to'} group ${groupId}`,
      );
    },
    [channelId, channelMap, updateChannelMap],
  );

  if (loading || !channelId) return null;

  const entry = channelMap[channelId] || { groups: [] };
  const memberGroups = entry.groups || [];
  const groupCount = memberGroups.length;

  return (
    <div className="ytsm-reset ytsm-group-dropdown-wrapper" ref={menuRef}>
      <button
        type="button"
        className="ytsm-group-dropdown-trigger"
        onClick={() => setShowMenu(!showMenu)}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path d="M12 7V3H2v18h20V7H12zM6 19H4v-2h2v2zm0-4H4v-2h2v2zm0-4H4V9h2v2zm0-4H4V5h2v2zm4 12H8v-2h2v2zm0-4H8v-2h2v2zm0-4H8V9h2v2zm0-4H8V5h2v2zm10 12h-8v-2h2v-2h-2v-2h2v-2h-2V9h8v10zm-2-8h-2v2h2v-2zm0 4h-2v2h2v-2z" />
        </svg>
        {groupCount > 0 ? `${groupCount} Group${groupCount > 1 ? 's' : ''}` : 'Add to Group'}
        <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
          <path d="M7 10l5 5 5-5z" />
        </svg>
      </button>

      {showMenu && (
        <div className="ytsm-group-dropdown-menu visible">
          {groups.length === 0 && (
            <div style={{ padding: '12px', fontSize: 13, color: 'var(--ytsm-text-disabled)' }}>
              No groups yet.
            </div>
          )}
          {flattenGroups(groups).map((group) => {
            const isIn = memberGroups.includes(group.id);
            return (
              <button
                type="button"
                key={group.id}
                className="ytsm-dropdown-item"
                onClick={() => toggleGroup(group.id)}
              >
                <div className={`ytsm-mini-checkbox ${isIn ? 'checked' : ''}`}></div>
                <span
                  className={`ytsm-dropdown-label ${group.depth > 0 ? 'ytsm-nested-group-label' : ''}`}
                  style={group.depth > 0 ? { paddingLeft: group.depth * 10 } : undefined}
                >
                  {group.path}
                </span>
              </button>
            );
          })}
          <NewGroupForm
            groups={groups}
            channelId={channelId}
            onCreateGroupPath={createGroupPathAndAssign}
            onDone={() => setShowMenu(false)}
          />
        </div>
      )}
    </div>
  );
}
