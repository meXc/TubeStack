/**
 * NewGroupForm - Inline "➕ new group" action for channel-assignment popups.
 *
 * Accepts slash-separated paths (e.g. "Tech/AI"), creates missing parent groups,
 * and shows a ⚠️ warning with explicit confirmation when the entered path
 * resolves to an existing group instead of creating a duplicate.
 */
import { useEffect, useRef, useState } from 'react';
import { findGroupByPath, parseGroupPath } from '../utils/group-path.js';

export default function NewGroupForm({ groups, channelId, onCreateGroupPath, onDone }) {
  const [active, setActive] = useState(false);
  const [name, setName] = useState('');
  const [existingPath, setExistingPath] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const inputRef = useRef(null);

  useEffect(() => {
    if (active) inputRef.current?.focus();
  }, [active]);

  const reset = () => {
    setName('');
    setExistingPath(null);
    setError('');
    setActive(false);
  };

  const handleClose = () => {
    reset();
    onDone?.();
  };

  const submit = async (confirmedExisting = false) => {
    const segments = parseGroupPath(name);
    if (segments.length === 0 || !channelId || saving) return;

    const path = segments.join('/');
    if (!confirmedExisting) {
      const existing = findGroupByPath(groups, segments);
      if (existing) {
        setExistingPath(path);
        setError('');
        return;
      }
    }

    setSaving(true);
    const result = await onCreateGroupPath?.(path, channelId);
    setSaving(false);
    if (result?.ok) {
      reset();
      onDone?.();
    } else {
      setError('Could not save group. Try again.');
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      submit(!!existingPath);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      handleClose();
    }
  };

  const handleChange = (e) => {
    setName(e.target.value);
    setExistingPath(null);
    setError('');
  };

  if (!active) {
    return (
      <button
        type="button"
        className="ytsm-dropdown-item ytsm-new-group-trigger"
        onClick={() => setActive(true)}
      >
        <span className="ytsm-new-group-label">➕ new group</span>
      </button>
    );
  }

  return (
    <div className="ytsm-new-group-form">
      <input
        ref={inputRef}
        type="text"
        className="ytsm-input ytsm-new-group-input"
        placeholder="e.g. Tech/AI"
        value={name}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        aria-label="New group name"
      />
      {existingPath && (
        <div className="ytsm-new-group-warning" role="alert">
          ⚠️ Group &ldquo;{existingPath}&rdquo; already exists. Add this channel to it?
        </div>
      )}
      {error && (
        <div className="ytsm-new-group-error" role="alert">
          {error}
        </div>
      )}
      <div className="ytsm-new-group-actions">
        <button
          type="button"
          className="ytsm-btn ytsm-btn-primary ytsm-new-group-submit"
          disabled={saving || parseGroupPath(name).length === 0}
          onClick={() => submit(!!existingPath)}
        >
          {existingPath ? 'Add to group' : 'Create'}
        </button>
        <button type="button" className="ytsm-btn" onClick={handleClose}>
          Cancel
        </button>
      </div>
    </div>
  );
}
