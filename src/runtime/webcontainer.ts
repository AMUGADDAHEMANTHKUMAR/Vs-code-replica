import { WebContainer } from '@webcontainer/api';

let instance: WebContainer | null = null;
let bootPromise: Promise<WebContainer> | null = null;

/**
 * Boot WebContainer exactly once.
 * Subsequent calls return the same instance.
 */
export async function bootWebContainer(): Promise<WebContainer> {
  if (instance) return instance;

  if (!bootPromise) {
    bootPromise = WebContainer.boot()
      .then((wc) => {
        instance = wc;
        console.log('[WebContainer] Booted successfully');
        return wc;
      })
      .catch((err) => {
        bootPromise = null; // allow retry on failure
        console.error('[WebContainer] Boot failed:', err);
        throw err;
      });
  }

  return bootPromise;
}

/** Returns the current instance or null if not yet booted. */
export function getWebContainer(): WebContainer | null {
  return instance;
}
