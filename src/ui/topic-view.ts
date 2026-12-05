const STORAGE_KEY = 'orwell-topics';

/** The part of `localStorage` the topic preference needs. */
export type PreferenceStore = Pick<Storage, 'getItem' | 'setItem'>;

function browserStore(): PreferenceStore | null {
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
}

/** Whether this browser shows the chat split by topic: yes unless it was turned off here before. */
export function topicsPreferred(store: PreferenceStore | null = browserStore()): boolean {
  try {
    return store?.getItem(STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function rememberTopics(on: boolean, store: PreferenceStore | null = browserStore()): void {
  try {
    store?.setItem(STORAGE_KEY, on ? 'on' : 'off');
  } catch {
    // The choice then lasts until the page is closed.
  }
}

/** The topic charts show only for a period with topics, and only while the split is on. */
export function topicSectionsShown(hasTopics: boolean, on: boolean): boolean {
  return hasTopics && on;
}
