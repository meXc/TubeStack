/**
 * group-path - Helpers for slash-separated group paths and nested group lists.
 *
 * Group hierarchy uses `{ id, name, children: [] }` records. A path such as
 * "Tech/AI" addresses the "AI" child of the "Tech" group. Matching is
 * case-insensitive so an existing "tech" parent is reused instead of duplicated.
 */

/** Generate a group ID matching the Dashboard's create-bar format. */
export function makeGroupId() {
  return `g_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 9)}`;
}

/**
 * Split a group path into trimmed, non-empty segments.
 *
 * @param {string} input - Raw user input, e.g. "Tech / AI/Tools".
 * @returns {string[]} Path segments, empty when no segment has content.
 */
export function parseGroupPath(input) {
  if (typeof input !== 'string') return [];
  return input
    .split('/')
    .map((segment) => segment.trim())
    .filter(Boolean);
}

/**
 * Flatten a nested group tree into a display list with full path labels.
 *
 * @param {Array<Object>} groups - Group records (possibly with `children`).
 * @param {string} [parentPath] - Display path of the parent level.
 * @param {number} [depth] - Nesting depth of this level (0 for top-level).
 * @returns {Array<{id: string, name: string, path: string, depth: number}>}
 */
export function flattenGroups(groups, parentPath = '', depth = 0) {
  if (!Array.isArray(groups)) return [];
  const result = [];
  for (const group of groups) {
    const path = parentPath ? `${parentPath}/${group.name}` : group.name;
    result.push({ id: group.id, name: group.name, path, depth });
    if (group.children?.length > 0) {
      result.push(...flattenGroups(group.children, path, depth + 1));
    }
  }
  return result;
}

/**
 * Find the group addressed by a path of segments (case-insensitive).
 *
 * @param {Array<Object>} groups - Group records.
 * @param {string[]} segments - Parsed path segments.
 * @returns {Object|null} The matched group record, or null if any segment is missing.
 */
export function findGroupByPath(groups, segments) {
  if (!Array.isArray(groups) || !Array.isArray(segments) || segments.length === 0) return null;

  let level = groups;
  let match = null;
  for (const segment of segments) {
    const target = segment.toLowerCase();
    match = level.find((g) => typeof g.name === 'string' && g.name.toLowerCase() === target);
    if (!match) return null;
    level = match.children || [];
  }
  return match;
}

/**
 * Resolve a path to its leaf group, creating missing parents and leaf along the
 * way. Existing groups are copied without dropping their other fields (`note`,
 * `icon`, existing `children`, ...).
 *
 * @param {Array<Object>} groups - Group records.
 * @param {string[]} segments - Parsed path segments.
 * @param {() => string} [makeId] - ID generator for newly created groups.
 * @returns {{groups: Array<Object>, targetGroup: Object, existing: boolean}}
 */
export function createGroupPath(groups, segments, makeId = makeGroupId) {
  const root = Array.isArray(groups) ? [...groups] : [];
  if (!Array.isArray(segments) || segments.length === 0) {
    return { groups: root, targetGroup: null, existing: false };
  }

  let level = root;
  let targetGroup = null;
  let existing = true;

  for (const segment of segments) {
    const target = segment.toLowerCase();
    const index = level.findIndex(
      (g) => typeof g.name === 'string' && g.name.toLowerCase() === target,
    );

    if (index >= 0) {
      const matched = level[index];
      const copy = { ...matched, children: [...(matched.children || [])] };
      level[index] = copy;
      targetGroup = copy;
      level = copy.children;
    } else {
      existing = false;
      targetGroup = { id: makeId(), name: segment, children: [] };
      level.push(targetGroup);
      level = targetGroup.children;
    }
  }

  return { groups: root, targetGroup, existing };
}

/**
 * Recursively find a group by ID, including groups nested in `children`.
 *
 * @param {Array<Object>} groups - Group records.
 * @param {string} id - Group ID to locate.
 * @returns {Object|null} The matched group record, or null.
 */
export function findGroupById(groups, id) {
  if (!Array.isArray(groups) || id == null) return null;
  for (const group of groups) {
    if (!group || typeof group !== 'object') continue;
    if (group.id === id) return group;
    if (Array.isArray(group.children) && group.children.length > 0) {
      const nested = findGroupById(group.children, id);
      if (nested) return nested;
    }
  }
  return null;
}

/**
 * Collect a group's ID together with every descendant group ID.
 *
 * @param {Object} group - Root group record.
 * @returns {Set<string>} IDs in the group's subtree.
 */
export function collectGroupIds(group) {
  const ids = new Set();
  const visited = new Set();
  const visit = (node) => {
    if (!node || typeof node !== 'object' || visited.has(node)) return;
    visited.add(node);
    if (node.id != null) ids.add(node.id);
    if (Array.isArray(node.children)) {
      for (const child of node.children) visit(child);
    }
  };
  visit(group);
  return ids;
}

/**
 * Resolve the effective channel membership of a group: the deduplicated union
 * of channels assigned to the group or any of its descendants. Derived on read
 * without modifying the group tree or channel map.
 *
 * @param {Array<Object>} groups - Group records.
 * @param {Object} channelMap - Map of channel ID to `{ groups: string[] }`.
 * @param {Object|string} group - Group record or group ID.
 * @returns {string[]} Unique channel IDs in `channelMap` key order.
 */
export function getEffectiveChannelIds(groups, channelMap, group) {
  const target =
    typeof group === 'string'
      ? findGroupById(groups, group)
      : findGroupById(groups, group?.id) || group;
  const groupIds = collectGroupIds(target);
  if (groupIds.size === 0 || !channelMap || typeof channelMap !== 'object') return [];

  const channelIds = [];
  for (const [chId, entry] of Object.entries(channelMap)) {
    if (Array.isArray(entry?.groups) && entry.groups.some((gid) => groupIds.has(gid))) {
      channelIds.push(chId);
    }
  }
  return channelIds;
}
