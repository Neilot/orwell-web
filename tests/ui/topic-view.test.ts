import { describe, expect, it } from 'vitest';
import {
  rememberTopics,
  topicSectionsShown,
  topicsPreferred,
  type PreferenceStore,
} from '../../src/ui/topic-view';

function memoryStore(): PreferenceStore {
  const items = new Map<string, string>();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => {
      items.set(key, value);
    },
  };
}

describe('topic view preference', () => {
  it('splits by topic until it is turned off', () => {
    const store = memoryStore();
    expect(topicsPreferred(store)).toBe(true);
    rememberTopics(false, store);
    expect(topicsPreferred(store)).toBe(false);
    rememberTopics(true, store);
    expect(topicsPreferred(store)).toBe(true);
  });

  it('keeps the split on without storage, or when storage fails', () => {
    expect(topicsPreferred(null)).toBe(true);
    const broken: PreferenceStore = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    expect(topicsPreferred(broken)).toBe(true);
    expect(() => {
      rememberTopics(false, broken);
    }).not.toThrow();
  });

  it('shows the topic charts only with topics and the split on', () => {
    expect(topicSectionsShown(true, true)).toBe(true);
    expect(topicSectionsShown(true, false)).toBe(false);
    expect(topicSectionsShown(false, true)).toBe(false);
    expect(topicSectionsShown(false, false)).toBe(false);
  });
});
