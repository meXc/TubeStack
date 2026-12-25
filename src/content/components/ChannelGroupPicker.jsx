/**
 * ChannelGroupPicker — Group dropdown for a Dashboard channel row.
 * Lets the user add/remove one stored channel from groups without leaving
 * the Dashboard.
 */
import { useEffect, useRef, useState } from 'react';
import { useGroups } from '../context/GroupsContext.jsx';
import { flattenGroups } from '../utils/group-path.js';
import NewGroupForm from './NewGroupForm.jsx';

export default function ChannelGroupPicker({ channelId, entry, groups, onToggleGroup }) {
  const { createGroupPathAndAssign } = useGroups();
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef(null);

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

  const memberGroups = entry?.groups || [];
  const groupCount = memberGroups.length;

  return (
    <div className="ytsm-group-dropdown-wrapper ytsm-channel-group-picker" ref={menuRef}>
      <button
        type="button"
        className="ytsm-group-dropdown-trigger ytsm-channel-group-trigger"
        onClick={() => setShowMenu(!showMenu)}
        title="Assign groups"
      >
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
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
                onClick={() => onToggleGroup?.(channelId, group.id)}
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
