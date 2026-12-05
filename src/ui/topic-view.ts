import type { MonthView, TopicView } from '../app';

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

/** How many people head the list of a slice. */
const TOP_PEOPLE = 3;

/**
 * The period as one single chat: every topic added up in a single slice, with everyone who
 * wrote and the three who wrote most. `null` when the period has no topics.
 */
export function wholeChat(
  view: Pick<MonthView, 'topics' | 'totals' | 'people'>,
): readonly TopicView[] | null {
  const topics = view.topics;
  if (!topics) return null;
  const hours = Array.from({ length: 24 }, (_, h) =>
    topics.reduce((sum, topic) => sum + (topic.hours[h] ?? 0), 0),
  );
  const top = view.people
    .filter((person) => person.messages > 0)
    .sort((a, b) => b.messages - a.messages)
    .slice(0, TOP_PEOPLE)
    .map((person) => ({ person, messages: person.messages }));
  return [
    {
      kind: 'all',
      title: null,
      messages: topics.reduce((sum, topic) => sum + topic.messages, 0),
      writers: view.totals.writers,
      share: 1,
      top,
      hours,
    },
  ];
}

/** The slices the topic charts draw: one per topic while the split is on, one for the chat if not. */
export function topicSlices(
  view: Pick<MonthView, 'topics' | 'totals' | 'people'>,
  split: boolean,
): readonly TopicView[] | null {
  return split ? view.topics : wholeChat(view);
}
