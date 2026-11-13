/**
 * ChannelNoteEditor — Inline personal note field for a Dashboard channel row.
 *
 * Keeps a local draft while typing and commits through `updateChannelMap` on
 * blur or Enter, so storage is not written on every keystroke. Escape restores
 * the last stored value without saving.
 */
import { useEffect, useRef, useState } from 'react';
import { useGroups } from '../context/GroupsContext.jsx';

export default function ChannelNoteEditor({ channelId, note }) {
  const { updateChannelMap } = useGroups();
  const storedNote = note || '';
  const [draft, setDraft] = useState(storedNote);
  const committedRef = useRef(storedNote);
  const skipCommitRef = useRef(false);

  // Reset the draft when switching channels even if the note text is identical.
  // biome-ignore lint/correctness/useExhaustiveDependencies: channelId is not read in the effect but must reset the draft on channel change
  useEffect(() => {
    setDraft(storedNote);
    committedRef.current = storedNote;
  }, [channelId, storedNote]);

  const commit = async () => {
    if (draft === committedRef.current) return;
    committedRef.current = draft;
    await updateChannelMap({ [channelId]: { note: draft } });
  };

  const handleBlur = () => {
    if (skipCommitRef.current) {
      skipCommitRef.current = false;
      return;
    }
    commit();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.currentTarget.blur();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      skipCommitRef.current = true;
      setDraft(committedRef.current);
      e.currentTarget.blur();
    }
  };

  return (
    <input
      className="ytsm-channel-note"
      type="text"
      value={draft}
      placeholder="Add a personal note…"
      title={draft || undefined}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
    />
  );
}
