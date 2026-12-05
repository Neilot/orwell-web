import { describe, expect, it } from 'vitest';
import type { MonthTotals, PersonView, TopicView } from '../../src/app';
import {
  rememberTopics,
  topicSlices,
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
});

describe('topic slices', () => {
  const person = (id: string, messages: number): PersonView =>
    ({ id, name: id, messages }) as unknown as PersonView;
  const hours = (at: Record<number, number>): number[] =>
    Array.from({ length: 24 }, (_, h) => at[h] ?? 0);
  const slice = (
    kind: TopicView['kind'],
    title: string | null,
    messages: number,
    at: Record<number, number>,
  ): TopicView => ({ kind, title, messages, writers: 2, share: 0, top: [], hours: hours(at) });
  const topics = [
    slice('general', null, 90, { 9: 40, 21: 50 }),
    slice('topic', 'Arte', 7, { 21: 7 }),
    slice('others', null, 3, { 2: 3 }),
  ];
  const people = [
    person('a', 0),
    person('b', 60),
    person('c', 25),
    person('d', 10),
    person('e', 5),
  ];
  const view = { topics, totals: { writers: 4 } as MonthTotals, people };

  it('keeps every topic apart while the split is on', () => {
    expect(topicSlices(view, true)).toBe(topics);
  });

  it('adds every topic up into one chat when the split is off', () => {
    const [chat, ...rest] = topicSlices(view, false) ?? [];
    expect(rest).toEqual([]);
    expect(chat?.kind).toBe('all');
    expect(chat?.messages).toBe(100);
    expect(chat?.share).toBe(1);
    expect(chat?.writers).toBe(4);
    expect(chat?.hours).toEqual(hours({ 2: 3, 9: 40, 21: 57 }));
    expect(chat?.top.map((top) => [top.person.id, top.messages])).toEqual([
      ['b', 60],
      ['c', 25],
      ['d', 10],
    ]);
  });

  it('has nothing to draw for a period without topics, split or not', () => {
    expect(topicSlices({ ...view, topics: null }, true)).toBeNull();
    expect(topicSlices({ ...view, topics: null }, false)).toBeNull();
  });
});
