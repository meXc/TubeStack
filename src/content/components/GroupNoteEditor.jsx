/**
 * GroupNoteEditor — Inline personal note field for a Dashboard group row.
 *
 * Keeps a local draft while typing and commits through `updateGroup` on blur
 * or Enter, so storage is not written on every keystroke. Escape restores the
 * last saved value without saving.
 */
import { useEffect, useRef, useState } from 'react';
import { useGroups } from '../context/GroupsContext.jsx';

export default function GroupNoteEditor({ groupId, note }) {
  const { updateGroup } = useGroups();
  const storedNote = note || '';
  const [draft, setDraft] = useState(storedNote);
  const committedRef = useRef(storedNote);
  const skipCommitRef = useRef(false);

  // Reset the draft when switching groups even if the note text is identical.
  // biome-ignore lint/correctness/useExhaustiveDependencies: groupId is not read in the effect but must reset the draft on group change
  useEffect(() => {
    setDraft(storedNote);
    committedRef.current = storedNote;
  }, [groupId, storedNote]);

  const commit = async () => {
    if (draft === committedRef.current) return;
    committedRef.current = draft;
    await updateGroup(groupId, { note: draft });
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
      className="ytsm-group-note"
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
