/**
 * deviceId.ts
 *
 * Generates a unique ID for this browser instance and stores it in localStorage.
 * This ensures that even if two users share the same computer/browser profile,
 * their IDE files remain separate (as long as they use different browser profiles).
 *
 * HOW FILE ISOLATION WORKS:
 * ─────────────────────────
 * Files are stored in IndexedDB/OPFS under a key namespaced by this device ID.
 * When someone clones the GitHub repo and runs it:
 *   - They get a fresh empty workspace (no files)
 *   - Their files are stored only in THEIR browser
 *   - Your files stay only in YOUR browser
 *   - Files are NEVER committed to Git
 *
 * GITHUB DOWNLOAD BEHAVIOUR:
 * ──────────────────────────
 * ✅ New user clones repo → sees empty workspace
 * ✅ Your files stay in your browser only
 * ✅ No file data is stored in the repo
 */

const DEVICE_ID_KEY = 'codecanvas_device_id';

function generateId(): string {
  return 'device_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 9);
}

/**
 * Returns a stable unique ID for this browser instance.
 * Created once and persisted in localStorage forever.
 */
export function getDeviceId(): string {
  try {
    let id = localStorage.getItem(DEVICE_ID_KEY);
    if (!id) {
      id = generateId();
      localStorage.setItem(DEVICE_ID_KEY, id);
    }
    return id;
  } catch {
    // localStorage blocked (private mode etc) — use session-only ID
    return generateId();
  }
}

/**
 * Namespace a storage key with the device ID.
 * e.g. namespaced('files') → 'device_abc123_files'
 */
export function namespaced(key: string): string {
  return `${getDeviceId()}_${key}`;
}