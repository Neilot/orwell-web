import {
  MESSAGE_KINDS,
  WHOLE_FILE,
  type Dashboard,
  type InteractionType,
  type MessageKind,
  type MonthParticipant,
  type MonthResponseTimes,
  type PersonHabits,
  type PersonMonthActivity,
  type GroupVocabulary,
  type PersonVocabulary,
  type MembershipEvent,
  type MonthConversations,
  type MonthMessageLengths,
  type MonthWeeklyWords,
  type TopicActivity,
  type MonthLinks,
  type MonthStars,
  type MonthStickers,
  type Ranked,
  type StarMessage,
} from './worker-protocol';

/** Community of people outside the five largest communities. */
export const OTHER_COMMUNITY = 5;

/** Someone who took part in the month: what they wrote, how they interacted, their community. */
export interface PersonView extends Omit<PersonMonthActivity, 'id'>, MonthParticipant {
  /** 0–4 for the five largest communities, `OTHER_COMMUNITY` otherwise. */
  readonly community: number;
  /** Position in the interaction graph, or -1 when outside its 400 most active people. */
  readonly node: number;
}

/** Everything the person card shows beyond `PersonView`. */
export interface PersonDetails {
  readonly habits: PersonHabits | null;
  readonly vocabulary: PersonVocabulary;
  readonly stickers: Ranked;
  /** Median reply delay in ms, or `null` if they did not reply to anyone. */
  readonly replyMedian: number | null;
  /** Replies whose delay was measured. */
  readonly replyCount: number;
  /** Their message with the most reactions and the one with the most replies, in the period. */
  readonly stars: { readonly reacted?: StarMessage; readonly replied?: StarMessage };
}

/** One month of the whole export, for the month-by-month chart. */
export interface LifeMonth {
  /** `YYYY-MM`. */
  readonly month: string;
  readonly messages: number;
  /** People who wrote that month. */
  readonly writers: number;
  /** People who wrote that month for the first time in the export. */
  readonly newWriters: number;
  /** Joins and leaves recorded by the export's notices. */
  readonly joins: number;
  readonly leaves: number;
  /** Messages per person id. */
  readonly byPerson: Readonly<Record<string, number>>;
}

export interface MonthTotals {
  readonly messages: number;
  /** People who wrote at least one message. */
  readonly writers: number;
  /** Writers plus people who only reacted, were mentioned or were replied to. */
  readonly participants: number;
  readonly words: number;
  readonly textMessages: number;
}

export type MatrixType = InteractionType | 'all';

/** Interaction counts between the graph's people: `matrices[type][from][to]`. */
export interface GraphView {
  readonly people: readonly PersonView[];
  readonly matrices: Readonly<Record<MatrixType, readonly (readonly number[])[]>>;
}

/** Two people and how often each replied to the other; `a` is the one who replied more. */
export interface PairView {
  readonly a: PersonView;
  readonly b: PersonView;
  readonly aToB: number;
  readonly bToA: number;
  readonly total: number;
  /** Their replies in the previous month, or `null` when the export has none before. */
  readonly previous: number | null;
}

/** How many pairs the dashboard shows. */
export const TOP_PAIRS = 10;

/** Named topics shown one by one; the quieter ones are added up as "other topics". */
export const MAX_TOPICS = 7;

/**
 * One slice of the messages: a topic, the chat outside topics, the quieter topics together, or
 * (`all`) the whole chat when topics are not told apart.
 */
export interface TopicView extends Omit<TopicActivity, 'top'> {
  readonly kind: 'topic' | 'general' | 'others' | 'all';
  /** Share of the period's messages, 0–1. */
  readonly share: number;
  /** Who wrote most in it; empty for the quieter topics together. */
  readonly top: readonly { readonly person: PersonView; readonly messages: number }[];
}

/** A calendar day shown in the per-day charts. */
export interface CalendarDay {
  /** `YYYY-MM-DD`. */
  readonly key: string;
  /** Day of the month, 1–31. */
  readonly day: number;
  /** 0 = January. */
  readonly monthIndex: number;
  readonly year: number;
  /** 0 = Monday … 6 = Sunday. */
  readonly weekday: number;
  /** After the export's last day, in its unfinished last month. */
  readonly future: boolean;
}

/** Everything the dashboard shows for one month (or the whole export), from the worker's data. */
export interface MonthView {
  /** `YYYY-MM`, or `WHOLE_FILE` for the whole export. */
  readonly month: string;
  /** True for the whole export rather than one month. */
  readonly wholeFile: boolean;
  /** Of the month, or of the export's first day. */
  readonly year: number;
  /** 0 = January; of the month, or of the export's first day. */
  readonly monthIndex: number;
  /** Days in the month, or from the export's first to its last day. */
  readonly daysInMonth: number;
  /** Last day with data; smaller than `daysInMonth` for the export's unfinished last month. */
  readonly lastDay: number;
  /** First and last day with messages in the period, `YYYY-MM-DD`. */
  readonly firstDayKey: string;
  readonly lastDayKey: string;
  /** Every day the per-day charts show, in order. */
  readonly days: readonly CalendarDay[];
  readonly partial: boolean;
  readonly totals: MonthTotals;
  /** Everyone who took part: writers in order of their first message, then the rest. */
  readonly people: readonly PersonView[];
  /** Id of the person with most messages, the one selected by default. */
  readonly topWriter: string | null;
  /** Messages per day, keyed `YYYY-MM-DD`, only for this month's days with messages. */
  readonly dailyCounts: ReadonlyMap<string, number>;
  readonly recordDay: { readonly day: string; readonly messages: number } | null;
  readonly hours: readonly number[];
  readonly weekdays: readonly number[];
  readonly peakHour: number;
  readonly peakWeekday: number;
  readonly kinds: Readonly<Record<MessageKind, number>>;
  readonly rhythm: readonly (readonly number[])[];
  readonly responseTimes: MonthResponseTimes | null;
  /** Reactions received by the month's messages. */
  readonly reactions: number;
  /** The ten most used reactions; "★" stands for custom emoji. */
  readonly reactionEmojis: Ranked;
  /** The group's most used words (up to 110) and written emojis (up to 10), and who uses them. */
  readonly vocabulary: GroupVocabulary;
  readonly stickers: Omit<MonthStickers, 'people'>;
  readonly graph: GraphView;
  /** Per person, when they joined or left the group (whole export, not only this period). */
  readonly membership: Readonly<Record<string, readonly MembershipEvent[]>>;
  /** The sites and links shared in the period. */
  readonly links: MonthLinks;
  /** The messages with the most reactions and replies in the period. */
  readonly stars: Omit<MonthStars, 'people'>;
  /** Every month of the export, oldest first, whatever the period shown. */
  readonly life: readonly LifeMonth[];
  /** Who joined the group each day, by the name the notice gives, keyed `YYYY-MM-DD`. */
  readonly joinsByDay: ReadonlyMap<string, readonly (string | null)[]>;
  /** The pairs of people who replied to each other most, busiest first. */
  readonly pairs: readonly PairView[];
  /** `null` for a chat published before this statistic existed; the same for the next two. */
  readonly conversations: MonthConversations | null;
  readonly messageLengths: MonthMessageLengths | null;
  /** What each week was about; `null` too for the whole export, which has no weeks. */
  readonly weeklyWords: MonthWeeklyWords | null;
  /** The group's topics, busiest first, or `null` when nobody wrote in a topic in the period. */
  readonly topics: readonly TopicView[] | null;
  details(id: string): PersonDetails;
  /** The previous month in the export, for comparisons, or `null` for the first one. */
  readonly previous: {
    readonly month: string;
    readonly monthIndex: number;
    readonly totals: MonthTotals;
    readonly people: readonly PersonView[];
    readonly conversations: MonthConversations | null;
    readonly messageLengths: MonthMessageLengths | null;
  } | null;
}

const DAY_MS = 86_400_000;

function calendarDay(time: number, lastDay: number, month: string | null): CalendarDay {
  const date = new Date(time);
  const day = date.getUTCDate();
  return {
    key: date.toISOString().slice(0, 10),
    day,
    monthIndex: date.getUTCMonth(),
    year: date.getUTCFullYear(),
    weekday: (date.getUTCDay() + 6) % 7,
    future: month !== null && day > lastDay,
  };
}

/** Months present in the export, oldest first. */
export function monthsOf(dashboard: Dashboard): string[] {
  return [...new Set(Object.keys(dashboard.messagesPerDay).map((day) => day.slice(0, 7)))].sort();
}

/** Messages in each month, plus the whole export under `WHOLE_FILE`. */
export function messagesPerPeriod(dashboard: Dashboard): Map<string, number> {
  const counts = new Map<string, number>([[WHOLE_FILE, 0]]);
  for (const [day, messages] of Object.entries(dashboard.messagesPerDay)) {
    const month = day.slice(0, 7);
    counts.set(month, (counts.get(month) ?? 0) + messages);
    counts.set(WHOLE_FILE, (counts.get(WHOLE_FILE) ?? 0) + messages);
  }
  return counts;
}

/** Index of the first largest value, as d3's `maxIndex`. */
export function maxIndex(values: readonly number[]): number {
  let best = -1;
  values.forEach((v, i) => {
    if (best < 0 || v > (values[best] ?? 0)) best = i;
  });
  return best;
}

function sumBy<T>(items: readonly T[], value: (item: T) => number): number {
  return items.reduce((total, item) => total + value(item), 0);
}

function sumColumns(rows: readonly (readonly number[])[], length: number): number[] {
  return Array.from({ length }, (_, i) => sumBy(rows, (row) => row[i] ?? 0));
}

const NO_ACTIVITY: Omit<PersonMonthActivity, 'id'> = {
  messages: 0,
  textMessages: 0,
  words: 0,
  characters: 0,
  stickers: 0,
  voiceSeconds: 0,
  emojis: 0,
  hours: new Array<number>(24).fill(0),
  weekdays: new Array<number>(7).fill(0),
  kinds: Object.fromEntries(MESSAGE_KINDS.map((k) => [k, 0])) as Record<MessageKind, number>,
  perDay: {},
  stickersPerDay: {},
};

function people(dashboard: Dashboard, month: string): PersonView[] {
  const activity = new Map((dashboard.peoplePerMonth[month] ?? []).map((p) => [p.id, p]));
  const interactions = dashboard.interactionsPerMonth[month];
  const graph = interactions?.graph;
  const node = new Map<number, number>(graph?.nodes.map((p, k) => [p, k]));
  const participants: readonly MonthParticipant[] =
    interactions?.people ??
    [...activity.values()].map((p) => ({
      id: p.id,
      name: null,
      messages: p.messages,
      repliesSent: 0,
      repliesReceived: 0,
      reactionsSent: 0,
      reactionsReceived: 0,
      mentioned: 0,
      reactionEmojis: {},
      kind: 'person' as const,
    }));
  return participants.map((participant, i) => {
    const k = node.get(i) ?? -1;
    return {
      // The participant record comes last, so its id and message count win.
      ...(activity.get(participant.id) ?? NO_ACTIVITY),
      ...participant,
      node: k,
      community: k >= 0 ? (graph?.communities[k] ?? OTHER_COMMUNITY) : OTHER_COMMUNITY,
    };
  });
}

function totals(everyone: readonly PersonView[]): MonthTotals {
  const writers = everyone.filter((p) => p.messages > 0);
  return {
    messages: sumBy(writers, (p) => p.messages),
    writers: writers.length,
    participants: everyone.length,
    words: sumBy(writers, (p) => p.words),
    textMessages: sumBy(writers, (p) => p.textMessages),
  };
}

function graphView(
  dashboard: Dashboard,
  month: string,
  everyone: readonly PersonView[],
): GraphView {
  const graph = dashboard.interactionsPerMonth[month]?.graph;
  const nodes = graph?.nodes ?? [];
  const empty = (): number[][] =>
    Array.from({ length: nodes.length }, () => new Array<number>(nodes.length).fill(0));
  const matrices = { reply: empty(), mention: empty(), reaction: empty(), all: empty() };
  for (const type of ['reply', 'mention', 'reaction'] as const) {
    for (const [a, b, count] of graph?.edges[type] ?? []) {
      const row = matrices[type][a];
      const all = matrices.all[a];
      if (row) row[b] = (row[b] ?? 0) + count;
      if (all) all[b] = (all[b] ?? 0) + count;
    }
  }
  return {
    people: nodes.flatMap((p) => {
      const person = everyone[p];
      return person ? [person] : [];
    }),
    matrices,
  };
}

/** Replies between each two people of a month, keyed by both ids in order. */
function replyPairs(
  dashboard: Dashboard,
  month: string,
  everyone: readonly PersonView[],
): Map<string, { a: PersonView; b: PersonView; aToB: number; bToA: number }> {
  const graph = dashboard.interactionsPerMonth[month]?.graph;
  const pairs = new Map<string, { a: PersonView; b: PersonView; aToB: number; bToA: number }>();
  for (const [from, to, count] of graph?.edges.reply ?? []) {
    const sender = everyone[graph?.nodes[from] ?? -1];
    const receiver = everyone[graph?.nodes[to] ?? -1];
    if (!sender || !receiver || sender.id === receiver.id) continue;
    if (sender.kind !== 'person' || receiver.kind !== 'person') continue;
    const forward = sender.id < receiver.id;
    const key = forward ? `${sender.id}\n${receiver.id}` : `${receiver.id}\n${sender.id}`;
    const pair = pairs.get(key) ?? {
      a: forward ? sender : receiver,
      b: forward ? receiver : sender,
      aToB: 0,
      bToA: 0,
    };
    if (forward) pair.aToB += count;
    else pair.bToA += count;
    pairs.set(key, pair);
  }
  return pairs;
}

function topPairs(
  dashboard: Dashboard,
  month: string,
  everyone: readonly PersonView[],
  previousMonth: string | undefined,
  previousPeople: readonly PersonView[],
): PairView[] {
  const before = previousMonth ? replyPairs(dashboard, previousMonth, previousPeople) : null;
  return [...replyPairs(dashboard, month, everyone)]
    .map(([key, pair]) => {
      const earlier = before?.get(key);
      const previous = before ? (earlier ? earlier.aToB + earlier.bToA : 0) : null;
      const total = pair.aToB + pair.bToA;
      // The one who replied more goes first.
      return pair.aToB >= pair.bToA
        ? { ...pair, total, previous }
        : { a: pair.b, b: pair.a, aToB: pair.bToA, bToA: pair.aToB, total, previous };
    })
    .sort((x, y) => y.total - x.total)
    .slice(0, TOP_PAIRS);
}

function weeklyWords(dashboard: Dashboard, month: string): MonthWeeklyWords | null {
  const stored = dashboard.weeklyWordsPerMonth?.[month];
  return stored && 'weeks' in stored ? stored : null;
}

function topicViews(
  dashboard: Dashboard,
  month: string,
  everyone: readonly PersonView[],
): TopicView[] | null {
  const stored = dashboard.topicsPerMonth?.[month]?.topics;
  if (!stored?.length) return null;
  const byId = new Map(everyone.map((p) => [p.id, p]));
  const total = sumBy(stored, (topic) => topic.messages) || 1;
  const view = (topic: TopicActivity, kind: TopicView['kind']): TopicView => ({
    ...topic,
    kind,
    share: topic.messages / total,
    top: topic.top.flatMap(([id, messages]) => {
      const person = byId.get(id);
      return person ? [{ person, messages }] : [];
    }),
  });
  const named = stored.filter((topic) => topic.title !== null);
  const views = stored
    .filter((topic) => topic.title === null)
    .map((topic) => view(topic, 'general'))
    .concat(named.slice(0, MAX_TOPICS).map((topic) => view(topic, 'topic')));
  const rest = named.slice(MAX_TOPICS);
  if (rest.length > 0) {
    views.push(
      view(
        {
          title: null,
          messages: sumBy(rest, (topic) => topic.messages),
          // People can write in several of them, so their writers cannot simply be added up.
          writers: 0,
          top: [],
          hours: sumColumns(
            rest.map((topic) => topic.hours),
            24,
          ),
        },
        'others',
      ),
    );
  }
  return views.sort((a, b) => b.messages - a.messages);
}

const NO_LINKS: MonthLinks = { total: 0, distinctSites: 0, people: {}, sites: [], links: [] };

/** The export month by month: messages, writers, newcomers, joins and leaves. */
export function lifeOf(dashboard: Dashboard): LifeMonth[] {
  const counts = messagesPerPeriod(dashboard);
  const changes = new Map<string, { joins: number; leaves: number }>();
  for (const events of Object.values(dashboard.membership)) {
    for (const e of events) {
      const month = e.day.slice(0, 7);
      const c = changes.get(month) ?? { joins: 0, leaves: 0 };
      if (e.type === 'join') c.joins++;
      else c.leaves++;
      changes.set(month, c);
    }
  }
  const seen = new Set<string>();
  return monthsOf(dashboard).map((month) => {
    const writers = dashboard.peoplePerMonth[month] ?? [];
    let newWriters = 0;
    for (const p of writers) {
      if (!seen.has(p.id)) {
        seen.add(p.id);
        newWriters++;
      }
    }
    return {
      month,
      messages: counts.get(month) ?? 0,
      writers: writers.length,
      newWriters,
      joins: changes.get(month)?.joins ?? 0,
      leaves: changes.get(month)?.leaves ?? 0,
      byPerson: Object.fromEntries(writers.map((p) => [p.id, p.messages])),
    };
  });
}

/** Who joined the group each day, from the export's notices. */
export function joinsByDay(dashboard: Dashboard): Map<string, (string | null)[]> {
  const days = new Map<string, (string | null)[]>();
  for (const events of Object.values(dashboard.membership)) {
    for (const e of events) {
      if (e.type !== 'join') continue;
      const list = days.get(e.day) ?? [];
      list.push(e.name);
      days.set(e.day, list);
    }
  }
  return days;
}

export function monthView(dashboard: Dashboard, month: string): MonthView {
  const months = monthsOf(dashboard);
  const wholeFile = month === WHOLE_FILE;
  const allDays = Object.keys(dashboard.messagesPerDay).sort();
  const periodDays = wholeFile ? allDays : allDays.filter((day) => day.startsWith(month));
  const firstDayKey = periodDays[0] ?? `${month}-01`;
  const lastDayKey = periodDays[periodDays.length - 1] ?? firstDayKey;
  const start = wholeFile ? firstDayKey : `${month}-01`;
  const year = Number(start.slice(0, 4));
  const monthIndex = Number(start.slice(5, 7)) - 1;
  const startTime = Date.UTC(year, monthIndex, Number(start.slice(8, 10)));
  const daysInMonth = wholeFile
    ? Math.round((Date.parse(`${lastDayKey}T00:00:00Z`) - startTime) / DAY_MS) + 1
    : new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const lastDayInFile = allDays[allDays.length - 1] ?? '';
  const lastDay =
    !wholeFile && lastDayInFile.startsWith(month)
      ? Number(lastDayInFile.slice(8, 10))
      : daysInMonth;
  const days = Array.from({ length: daysInMonth }, (_, i) =>
    calendarDay(startTime + i * DAY_MS, lastDay, wholeFile ? null : month),
  );

  const dailyCounts = new Map(
    periodDays.map((day) => [day, dashboard.messagesPerDay[day] ?? 0] as const),
  );
  let recordDay: MonthView['recordDay'] = null;
  for (const [day, messages] of dailyCounts) {
    if (!recordDay || messages > recordDay.messages) recordDay = { day, messages };
  }

  const everyone = people(dashboard, month);
  const writers = everyone.filter((p) => p.messages > 0);
  const hours = sumColumns(
    writers.map((p) => p.hours),
    24,
  );
  const weekdays = sumColumns(
    writers.map((p) => p.weekdays),
    7,
  );
  const kinds = Object.fromEntries(
    MESSAGE_KINDS.map((k) => [k, sumBy(writers, (p) => p.kinds[k])]),
  ) as Record<MessageKind, number>;

  let topWriter: PersonView | null = null;
  for (const p of everyone) if (!topWriter || p.messages > topWriter.messages) topWriter = p;

  const previousMonth = wholeFile ? undefined : months[months.indexOf(month) - 1];
  const previousPeople = previousMonth ? people(dashboard, previousMonth) : [];
  const responseTimes = dashboard.responseTimesPerMonth[month] ?? null;

  return {
    month,
    wholeFile,
    year,
    monthIndex,
    daysInMonth,
    lastDay,
    firstDayKey,
    lastDayKey,
    days,
    partial: lastDay < daysInMonth,
    totals: totals(everyone),
    people: everyone,
    topWriter: topWriter?.id ?? null,
    dailyCounts,
    recordDay,
    hours,
    weekdays,
    peakHour: maxIndex(hours),
    peakWeekday: maxIndex(weekdays),
    kinds,
    rhythm: dashboard.rhythmPerMonth[month] ?? [],
    responseTimes,
    reactions: dashboard.interactionsPerMonth[month]?.reactions ?? 0,
    reactionEmojis: dashboard.interactionsPerMonth[month]?.reactionEmojis ?? [],
    vocabulary: dashboard.vocabularyPerMonth[month]?.group ?? {
      words: [],
      emojis: [],
      wordUses: {},
      emojiPeople: {},
    },
    stickers: {
      top: dashboard.stickersPerMonth[month]?.top ?? [],
      distinct: dashboard.stickersPerMonth[month]?.distinct ?? 0,
      byEmojiOnly: dashboard.stickersPerMonth[month]?.byEmojiOnly ?? false,
      perDay: dashboard.stickersPerMonth[month]?.perDay ?? {},
    },
    graph: graphView(dashboard, month, everyone),
    membership: dashboard.membership,
    links: dashboard.linksPerMonth[month] ?? NO_LINKS,
    stars: {
      mostReacted: dashboard.starsPerMonth[month]?.mostReacted ?? [],
      mostReplied: dashboard.starsPerMonth[month]?.mostReplied ?? [],
    },
    pairs: topPairs(dashboard, month, everyone, previousMonth, previousPeople),
    conversations: dashboard.conversationsPerMonth?.[month] ?? null,
    messageLengths: dashboard.messageLengthsPerMonth?.[month] ?? null,
    weeklyWords: wholeFile ? null : weeklyWords(dashboard, month),
    topics: topicViews(dashboard, month, everyone),
    life: lifeOf(dashboard),
    joinsByDay: joinsByDay(dashboard),
    details: (id) => ({
      habits: dashboard.habitsPerMonth[month]?.[id] ?? null,
      vocabulary: dashboard.vocabularyPerMonth[month]?.people[id] ?? { words: [], emojis: [] },
      stickers: dashboard.stickersPerMonth[month]?.people[id] ?? [],
      replyMedian: responseTimes?.byPerson[id]?.median ?? null,
      replyCount: responseTimes?.byPerson[id]?.count ?? 0,
      stars: dashboard.starsPerMonth[month]?.people[id] ?? {},
    }),
    previous: previousMonth
      ? {
          month: previousMonth,
          monthIndex: Number(previousMonth.slice(5, 7)) - 1,
          totals: totals(previousPeople),
          people: previousPeople,
          conversations: dashboard.conversationsPerMonth?.[previousMonth] ?? null,
          messageLengths: dashboard.messageLengthsPerMonth?.[previousMonth] ?? null,
        }
      : null,
  };
}
