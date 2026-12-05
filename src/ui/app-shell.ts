import {
  AnalysisFailure,
  messagesPerPeriod,
  monthsOf,
  monthView,
  WHOLE_FILE,
  type Dashboard,
  type SharedChat,
  type MonthView,
  type PersonView,
} from '../app';
import { LOCALES, type Locale, type Messages } from '../i18n';
import { FileDrop } from './components/file-drop';
import { TabBar } from './components/tab-bar';
import { Tooltip } from './components/tooltip';
import { dayText } from './dates';
import { el } from './dom';
import { formatInt } from './format';
import { eyeIcon } from './icons';
import { ConnectionsWheelSection } from './sections/connections-wheel';
import { DayEndsSection } from './sections/day-ends';
import { MessageLengthsSection } from './sections/message-lengths';
import { PairsSection } from './sections/pairs';
import { WeeklyWordsSection } from './sections/weekly-words';
import { TopicHoursSection } from './sections/topic-hours';
import { TopicShareSection } from './sections/topic-share';
import { TopicToggle } from './components/topic-toggle';
import { rememberTopics, topicSectionsShown, topicsPreferred } from './topic-view';
import { DailyMessagesSection } from './sections/daily-messages';
import { EmojisSection } from './sections/emojis';
import { AwardsSection } from './sections/awards';
import { StickersSection } from './sections/stickers';
import { WordCloudSection } from './sections/word-cloud';
import { WordsScatterSection } from './sections/words-scatter';
import { GroupLifeSection } from './sections/group-life';
import { HabitBarsSection } from './sections/habit-bars';
import { BusyDaysSection } from './sections/busy-days';
import { PeopleTimesSection } from './sections/people-times';
import { ReplySpeedSection } from './sections/reply-speed';
import { HourHeatmapSection } from './sections/hour-heatmap';
import { KpisSection } from './sections/kpis';
import { LinksSection } from './sections/links';
import { MessageKindsSection } from './sections/message-kinds';
import { MonthPicker } from './sections/month-picker';
import { lockIcon, uploadIcon, WelcomeSection } from './sections/welcome';
import { revealDashboard } from './reveal';
import { PersonCardSection } from './sections/person-card';
import { PersonPicker } from './sections/person-picker';
import { RankingSection } from './sections/ranking';
import { StarMessagesSection } from './sections/star-messages';

export type Analyze = (file: File) => Promise<Dashboard>;

export interface ShellOptions {
  /** Asks for the page in another language. */
  readonly onLocale: (locale: Locale) => void;
  /** A chat already analysed, shown at once in the given period (after a change of language). */
  readonly restore?: { readonly dashboard: Dashboard; readonly month: string } | null;
  /** Brings the chat of a shared link, shown as soon as it arrives. */
  readonly open?: (() => Promise<SharedChat>) | null;
  /** Told every time the chat or the period on screen changes. */
  readonly onShown?: (dashboard: Dashboard, month: string) => void;
}

type TabKey = 'summary' | 'who' | 'when' | 'what';
const TAB_KEYS: readonly TabKey[] = ['summary', 'who', 'when', 'what'];

/** Builds the page: header with month picker and upload, then the dashboard sections. */
export function renderAppShell(
  root: HTMLElement,
  t: Messages,
  analyze: Analyze,
  options: ShellOptions,
): void {
  const tooltip = new Tooltip();

  // Header, left: brand, group name, subtitle and month picker.
  const logo = el('div', 'logo');
  logo.append(eyeIcon(), t.app.title);
  const title = el('h1');
  title.id = 'gname';
  const subtitle = el('p', 'sub');
  subtitle.id = 'gsub';

  const monthPicker = new MonthPicker(t, (month) => {
    showMonth(month);
  });
  const controls = monthPicker.element;

  const brand = el('div', 'brand');
  brand.append(logo, title, subtitle);

  // Header, right corner: upload button, hint and status line.
  const pick = el('button', 'btn');
  pick.id = 'pick';
  pick.type = 'button';
  const pickIcon = uploadIcon();
  pickIcon.setAttribute('width', '16');
  pickIcon.setAttribute('height', '16');
  pick.append(pickIcon, t.upload.pick);

  const input = el('input');
  input.id = 'file';
  input.type = 'file';
  input.accept = '.json,.zip,application/json,application/zip';
  input.hidden = true;

  const what = el('span');
  what.append(t.upload.hintBefore, el('b', undefined, t.upload.hintFile), t.upload.hintAfter);
  const privacy = el('span', 'lk');
  privacy.append(lockIcon(), t.upload.privacy);
  const hint = el('small');
  hint.append(what, privacy);
  const status = el('div');
  status.id = 'msg';
  status.setAttribute('role', 'status');

  // ES · EN, at the top of the corner.
  const languages = el('div', 'seg lang');
  languages.setAttribute('role', 'group');
  languages.setAttribute('aria-label', t.language.label);
  for (const code of LOCALES) {
    const button = el('button', undefined, code.toUpperCase());
    button.type = 'button';
    button.lang = code;
    button.title = t.language.names[code];
    button.setAttribute('aria-label', t.language.names[code]);
    button.setAttribute('aria-pressed', String(code === t.language.code));
    button.addEventListener('click', () => {
      if (code !== t.language.code) options.onLocale(code);
    });
    languages.append(button);
  }

  const upload = el('div', 'upl');
  upload.append(languages, pick, input, hint, status);

  const header = el('header', 'top');
  header.append(brand, upload);

  // Body: the welcome view until a file is analysed, then the sections.
  const welcome = new WelcomeSection(t, () => {
    input.click();
  });
  const fileDrop = new FileDrop(
    t.welcome.dropHere,
    uploadIcon(),
    (file) => {
      void analyzeFile(file);
    },
    (over) => {
      if (welcome.element.hidden) return false;
      welcome.setOver(over);
      return true;
    },
  );
  /** Choosing someone anywhere (the wheel, a ranking, an award) makes them the page's person. */
  const select = (id: string): void => {
    marked = true;
    selectPerson(id, true);
  };
  /** Choosing someone in the bar keeps the page where it is. */
  const choose = (id: string): void => {
    marked = true;
    selectPerson(id, false);
  };
  /** Back to the whole group: nobody highlighted, and the card shows the top writer. */
  const clearMark = (): void => {
    marked = false;
    if (view?.topWriter) selectPerson(view.topWriter, false);
  };
  const kpis = new KpisSection(t);
  const wheel = new ConnectionsWheelSection(t, tooltip, select);
  const person = new PersonCardSection(t, tooltip);
  const picker = new PersonPicker(t, choose, clearMark);
  const daily = new DailyMessagesSection(t, tooltip);
  const ranking = new RankingSection(t, select);
  /** Choosing someone in the "when" tab shows them right there; choosing them again goes back. */
  const toggle = (id: string): void => {
    if (marked && selected === id) clearMark();
    else choose(id);
  };
  const hourBars = new HabitBarsSection(t, tooltip, 'hours');
  const dayBars = new HabitBarsSection(t, tooltip, 'weekdays');
  const replySpeed = new ReplySpeedSection(t);
  const busyDays = new BusyDaysSection(t, tooltip);
  const hours = new HourHeatmapSection(t, tooltip, toggle);
  const peopleTimes = new PeopleTimesSection(t, toggle);
  const messageKinds = new MessageKindsSection(t, tooltip);
  const scatter = new WordsScatterSection(t, tooltip, select);
  const wordCloud = new WordCloudSection(t, tooltip);
  const stickers = new StickersSection(t, tooltip, select);
  const awards = new AwardsSection(t, select);
  const emojis = new EmojisSection(t);
  const links = new LinksSection(t);
  const stars = new StarMessagesSection(t, select);
  const pairs = new PairsSection(t, tooltip);
  const lengths = new MessageLengthsSection(t, tooltip);
  const dayEnds = new DayEndsSection(t, tooltip);
  const weeklyWords = new WeeklyWordsSection(t, tooltip);
  const topicShare = new TopicShareSection(t, tooltip);
  const topicHours = new TopicHoursSection(t, tooltip);
  let topicsOn = topicsPreferred();
  /** Shows or hides the topic charts; the rest of the page counts every message either way. */
  const applyTopics = (): void => {
    const shown = topicSectionsShown(Boolean(view?.topics), topicsOn);
    topicShare.element.hidden = !shown;
    topicHours.element.hidden = !shown;
  };
  const topicToggle = new TopicToggle(t, topicsOn, (on) => {
    topicsOn = on;
    rememberTopics(on);
    applyTopics();
  });
  const life = new GroupLifeSection(t, tooltip, (month) => {
    showMonth(month);
  });
  const footNote = el('p', 'foot', t.footNote);
  footNote.id = 'footNote';

  // One panel per tab; each is a two-column grid where wide sections take both columns.
  const panels = new Map<TabKey, HTMLElement>();
  const board = el('div');
  let openTabKey: TabKey | null = null;
  const stale = new Map<TabKey, Set<'month' | 'person'>>();
  const tabs = new TabBar<TabKey>(
    t.tabs.label,
    TAB_KEYS.map((key) => ({ key, label: t.tabs[key] })),
    (key) => {
      for (const [k, panel] of panels) panel.hidden = k !== key;
      openTabKey = key;
      // A tab is drawn once it shows: names and lists fit the space it really has.
      drawTab(key);
    },
  );
  const layout: [TabKey, [HTMLElement, boolean][]][] = [
    [
      'summary',
      [
        [kpis.element, true],
        [daily.element, true],
        [life.element, true],
        [awards.element, true],
      ],
    ],
    [
      'who',
      [
        [person.element, true],
        [wheel.element, true],
        [pairs.element, false],
        [lengths.element, false],
        [ranking.element, false],
        [scatter.element, false],
      ],
    ],
    [
      'when',
      [
        [hourBars.element, true],
        [dayBars.element, false],
        [replySpeed.element, false],
        [busyDays.element, false],
        [dayEnds.element, false],
        [hours.element, true],
        [peopleTimes.element, true],
      ],
    ],
    [
      'what',
      [
        [topicToggle.element, true],
        [wordCloud.element, true],
        [weeklyWords.element, true],
        [topicShare.element, true],
        [topicHours.element, true],
        [stars.element, true],
        [messageKinds.element, true],
        [links.element, true],
        [stickers.element, true],
        [emojis.element, true],
      ],
    ],
  ];
  for (const [key, sections] of layout) {
    const panel = el('div', 'grid2 panel');
    panel.id = `panel-${key}`;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', `tab-${key}`);
    for (const [section, wide] of sections) {
      section.classList.toggle('span2', wide);
      panel.append(section);
    }
    panels.set(key, panel);
    board.append(panel);
  }
  tabs.side.append(picker.element, controls);
  /** Switches tabs and, if the page was further down, goes back to the top of the new one. */
  const openTab = (key: TabKey): void => {
    tabs.show(key);
    const panel = panels.get(key);
    if (!panel) return;
    const top = panel.getBoundingClientRect().top + scrollY - tabs.element.offsetHeight - 12;
    if (scrollY > top) window.scrollTo({ top, behavior: 'auto' });
  };
  tabs.element.addEventListener('click', (ev) => {
    const tab = ev.target instanceof Element ? ev.target.closest<HTMLElement>('[role=tab]') : null;
    const key = tab?.id.slice(4) as TabKey | undefined;
    if (key) openTab(key);
  });
  const dashboardParts = [tabs.element, board, footNote];

  // While another file is analysed over a chat already on screen, the page dims under this notice.
  const loadName = el('span');
  const loadText = el('div');
  loadText.append(el('b', undefined, t.upload.analysing), loadName);
  const loadSpinner = el('div', 'spinner');
  loadSpinner.setAttribute('aria-hidden', 'true');
  const loadCard = el('div');
  loadCard.id = 'loadCard';
  loadCard.setAttribute('role', 'status');
  loadCard.setAttribute('aria-live', 'polite');
  loadCard.append(loadSpinner, loadText);

  const wrap = el('div', 'wrap');
  wrap.append(header, welcome.element, ...dashboardParts);
  root.replaceChildren(wrap, tooltip.element, fileDrop.element, loadCard);

  let dashboard: Dashboard | null = null;
  let view: MonthView | null = null;
  let selected: string | null = null;
  /**
   * Whether the selected person is marked: their lines stay lit in the wheel and the per-day,
   * sticker and emoji charts show their share, until the mark is cleared. The mark follows
   * whoever is selected next and survives a change of month.
   */
  let marked = false;
  tabs.show(tabs.initial());

  /**
   * Brings the person card to the middle of the screen, or to its top when it is taller,
   * opening its tab first when the click came from another one (an award, a heat-map row).
   */
  function centerCard(): void {
    tabs.show('who');
    const box = person.element.getBoundingClientRect();
    const gap = Math.max(16, (innerHeight - box.height) / 2);
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: scrollY + box.top - gap, behavior: reduced ? 'auto' : 'smooth' });
  }

  /** Shows a person in the card and highlights them everywhere, as the prototype does. */
  function selectPerson(id: string, scroll: boolean): void {
    if (!view) return;
    selected = id;
    picker.render(view, markedPersonIn(view));
    markStale('person');
    if (scroll) centerCard();
  }

  function markedPersonIn(shown: MonthView): PersonView | null {
    return marked ? (shown.people.find((p) => p.id === selected) ?? null) : null;
  }

  /**
   * What each tab still has to draw: `month` for the parts that only change with the period,
   * `person` for those that follow the chosen person. Only the open tab is drawn right away; the
   * others wait until they are opened, so a click does not redraw charts nobody sees.
   */
  function markStale(part: 'month' | 'person'): void {
    for (const key of TAB_KEYS) {
      const parts = stale.get(key) ?? new Set();
      parts.add(part);
      stale.set(key, parts);
    }
    if (openTabKey) drawTab(openTabKey);
  }

  function drawTab(key: TabKey): void {
    const parts = stale.get(key);
    if (!view || !selected || !parts?.size) return;
    const month = parts.has('month');
    const id = selected;
    const markedPerson = markedPersonIn(view);
    switch (key) {
      case 'summary':
        if (month) {
          kpis.render(view);
          awards.render(view);
        }
        daily.render(view, markedPerson);
        life.render(view, markedPerson);
        break;
      case 'who':
        if (month) {
          pairs.render(view);
          lengths.render(view);
        }
        person.render(view, id);
        wheel.render(view, id, marked);
        ranking.render(view, id);
        scatter.render(view, id);
        break;
      case 'when':
        hourBars.render(view, markedPerson);
        dayBars.render(view, markedPerson);
        replySpeed.render(view, markedPerson);
        busyDays.render(view, markedPerson);
        dayEnds.render(view, markedPerson);
        hours.render(view, id, marked);
        peopleTimes.render(view, markedPerson);
        break;
      case 'what':
        if (month) {
          messageKinds.render(view);
          weeklyWords.render(view);
          topicShare.render(view);
          topicHours.render(view);
          topicToggle.element.hidden = !view.topics;
          applyTopics();
        }
        wordCloud.render(view, id);
        stars.render(view, markedPerson);
        links.render(view, markedPerson);
        stickers.render(view, markedPerson);
        emojis.render(view, markedPerson);
        break;
    }
    parts.clear();
  }

  function setDashboardVisible(visible: boolean): void {
    welcome.element.hidden = visible;
    document.body.classList.toggle('is-empty', !visible);
    for (const part of dashboardParts) part.hidden = !visible;
  }

  function showEmpty(): void {
    title.textContent = t.empty.title;
    subtitle.textContent = t.empty.subtitle;
    setDashboardVisible(false);
  }

  function showMonth(month: string): void {
    if (!dashboard) return;
    view = monthView(dashboard, month);
    monthPicker.set(month);
    // A marked person stays marked in the new month if they took part in it.
    const keep = marked && view.people.some((p) => p.id === selected);
    marked = keep;
    if (!keep) selected = view.topWriter;
    const monthName = t.dates.months[view.monthIndex] ?? '';
    title.textContent = dashboard.title ?? t.header.defaultGroupName;
    const participants = formatInt(view.totals.participants);
    subtitle.textContent = view.wholeFile
      ? t.header.wholeFileSubtitle(
          dayText(view.firstDayKey, t),
          dayText(view.lastDayKey, t),
          participants,
        )
      : t.header.subtitle(monthName, String(view.year), participants) +
        (view.partial ? t.header.partialMonth(String(view.lastDay)) : '');
    options.onShown?.(dashboard, month);
    if (selected) {
      picker.render(view, markedPersonIn(view));
      markStale('month');
    }
  }

  /** Returns the number of months shown, or 0 when the file had no messages. */
  /** `fresh`: a newly analysed file, which starts on the summary; false when it is restored. */
  function showDashboard(next: Dashboard, fresh = true, month?: string): number {
    const months = monthsOf(next);
    if (months.length === 0) return 0;
    dashboard = next;
    // A new file starts on the summary, with nobody marked and nobody hidden.
    if (fresh) tabs.show('summary');
    marked = false;
    scatter.reset();
    // The whole export first, then the months, newest first.
    const counts = messagesPerPeriod(next);
    monthPicker.setOptions(
      [
        {
          value: WHOLE_FILE,
          label: t.header.wholeFileOption,
          messages: counts.get(WHOLE_FILE) ?? 0,
        },
        ...[...months].reverse().map((m) => ({
          value: m,
          label: t.header.monthOption(t.dates.months[Number(m.slice(5)) - 1] ?? m, m.slice(0, 4)),
          messages: counts.get(m) ?? 0,
        })),
      ],
      months.length,
    );
    const latest = months[months.length - 1] ?? '';
    setDashboardVisible(true);
    showMonth(month !== undefined && counts.has(month) ? month : latest);
    return months.length;
  }

  /** Status and errors go to the welcome view while it is shown, to the header after. */
  function say(text: string, error = false): void {
    const first = !welcome.element.hidden;
    welcome.say(first ? text : '', error);
    status.textContent = first ? '' : text;
  }

  async function analyzeFile(file: File): Promise<void> {
    say(t.upload.reading(file.name));
    welcome.setBusy(true);
    loadName.textContent = file.name;
    document.body.classList.add('is-loading');
    pick.disabled = true;
    try {
      const result = await analyze(file);
      const first = !welcome.element.hidden;
      // Measured before the switch, so the button can fly from here to the header.
      const from = welcome.pick.getBoundingClientRect();
      const months = showDashboard(result);
      if (first && months) {
        window.scrollTo({ top: 0, behavior: 'auto' });
        revealDashboard(from, pick, [
          ...brand.children,
          ...[...upload.children].filter((child) => child !== pick),
          tabs.element,
          ...[...board.children].flatMap((panel) =>
            panel instanceof HTMLElement && !panel.hidden ? [...panel.children] : [],
          ),
        ]);
      }
      // The header already shows the months and messages; only problems are reported here.
      say(
        !months
          ? t.upload.noMessages
          : result.skippedMessages
            ? t.upload.skipped(result.skippedMessages, formatInt(result.skippedMessages))
            : '',
        !months,
      );
    } catch (error) {
      const code = error instanceof AnalysisFailure ? error.code : 'unknown';
      say(t.errors[code], true);
    } finally {
      welcome.setBusy(false);
      document.body.classList.remove('is-loading');
      pick.disabled = false;
    }
  }

  async function openShared(open: () => Promise<SharedChat>): Promise<void> {
    say(t.upload.opening);
    welcome.setBusy(true);
    try {
      const chat = await open();
      showDashboard(chat.dashboard, false, chat.month);
      say('');
    } catch (error) {
      console.error(error);
      say(t.upload.openFailed, true);
    } finally {
      welcome.setBusy(false);
    }
  }

  pick.addEventListener('click', () => {
    input.click();
  });
  input.addEventListener('change', () => {
    const file = input.files?.[0];
    input.value = '';
    if (file) void analyzeFile(file);
  });

  showEmpty();
  if (options.restore) showDashboard(options.restore.dashboard, false, options.restore.month);
  else if (options.open) void openShared(options.open);
}
