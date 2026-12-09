// The area pages also supply the entries for this index.
const isJapanese = document.documentElement.lang === 'ja';
const translate = (ja, en) => isJapanese ? ja : en;
const areas = {
  takanawa: translate('高輪ゲートウェイ', 'Takanawa Gateway City'),
  takeshiba: translate('竹芝ウォーターズ', 'Waters Takeshiba'),
  oimachi: translate('大井町トラックス', 'Oimachi Tracks'),
};
const dates = {
  12: translate('3月12日（金）', 'Fri 12 Mar'),
  13: translate('3月13日（土）', 'Sat 13 Mar'),
  14: translate('3月14日（日）', 'Sun 14 Mar'),
  pending: translate('日程調整中', 'Dates to be confirmed'),
};
const formats = {
  art: translate('アート・展示', 'Art & exhibitions'),
  live: translate('ライブ・DJ', 'Live & DJ'),
  talks: translate('トーク・ワークショップ', 'Talks & workshops'),
  city: translate('街・マーケット', 'City & markets'),
};
const groups = { area: areas, date: dates, programme: formats };
const views = {
  area: translate('エリア別', 'By area'),
  date: translate('日程別', 'By date'),
  programme: translate('プログラム別', 'By programme'),
};

const explorer = document.querySelector('#programmes');
const modes = explorer.querySelector('#programme-modes');
const filters = explorer.querySelector('#programme-filters');
const results = explorer.querySelector('#programme-results');
const message = explorer.querySelector('#programme-message');
const actions = explorer.querySelector('.programme-actions');
const copyButton = explorer.querySelector('#copy-programme');
const copyMessage = explorer.querySelector('#programme-copy-message');
const copyFallback = explorer.querySelector('#programme-url');
const languageLinks = [...document.querySelectorAll('.kv-language, .programme-language')]
  .map(link => ({ link, destination: link.href }));
let programmes = [];
let state = readState();
let copyTimer;

function readState() {
  const query = new URLSearchParams(location.search);
  const requestedView = query.get('view');
  const view = Object.hasOwn(groups, requestedView) ? requestedView : 'area';
  const requestedFilter = query.get('filter');
  const filter = Object.hasOwn(groups[view], requestedFilter) ? requestedFilter : 'all';
  return { view, filter };
}

function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

const textFrom = (node, selector) => node.querySelector(selector)?.textContent.trim();

async function loadArea(area) {
  const page = area + '.html';
  const response = await fetch(page);
  if (!response.ok) throw new Error('Failed to load ' + page);
  const content = new DOMParser().parseFromString(await response.text(), 'text/html');
  const entries = [...content.querySelectorAll('.programs [data-programme]')];
  if (!entries.length) throw new Error('No programme entries in ' + page);
  return entries.map(entry => {
    const article = entry.closest('article');
    const title = entry.dataset.programmeTitle
      ?? (entry === article
        ? textFrom(entry, 'h3')
        : textFrom(entry, 'strong, dt'));
    const slots = (entry.dataset.slots ?? '').split(' ').filter(Boolean)
      .map(slot => slot.split('/'));
    return {
      area,
      title,
      slots,
      venue: textFrom(article, '.label'),
      format: entry.dataset.programme,
      status: textFrom(article, '.program-status'),
      href: page + '#' + entry.id,
    };
  });
}

function setState(view, filter = 'all') {
  const url = new URL(location.href);
  url.searchParams.set('view', view);
  if (filter === 'all') url.searchParams.delete('filter');
  else url.searchParams.set('filter', filter);
  url.hash = 'programmes';
  if (url.href !== location.href) history.pushState(null, '', url);
  state = { view, filter };
  render();
}

function makeButton(label, key, selected, select) {
  const button = make('button', '', label);
  button.type = 'button';
  button.dataset.key = key;
  button.setAttribute('aria-pressed', String(selected === key));
  button.addEventListener('click', select);
  return button;
}

function entriesFor(view, key) {
  if (view === 'area') return programmes.filter(entry => entry.area === key);
  if (view === 'programme') return programmes.filter(entry => entry.format === key);
  if (key === 'pending') return programmes.filter(entry => !entry.slots.length);

  const scheduled = programmes.filter(entry => entry.slots.some(([day]) => day === key));
  const startTime = entry => entry.slots.find(([day]) => day === key)[1] ?? '99';
  return scheduled.sort((a, b) => startTime(a).localeCompare(startTime(b)));
}

function programmeRow(entry, day) {
  const row = make('li', 'programme-row');
  const details = make('div', 'programme-row-info');
  const title = make('h4');
  const link = make('a', '', entry.title);
  link.href = entry.href;
  title.append(link);
  if (state.view !== 'area') details.append(make('p', 'programme-row-area', areas[entry.area]));
  details.append(title);
  if (entry.venue) details.append(make('p', 'programme-row-venue', entry.venue));
  row.append(details);
  const timing = make('ul', 'programme-row-times');
  if (!entry.slots.length) {
    timing.append(make('li', '', entry.status ?? dates.pending));
  } else {
    for (const [date, hours] of entry.slots) {
      if (day && date !== day) continue;
      const slot = make('li');
      const dateLabel = make('time', '', dates[date]);
      dateLabel.dateTime = '2027-03-' + date;
      slot.append(dateLabel);
      if (hours) slot.append(make('span', '', hours));
      timing.append(slot);
    }
  }
  row.append(timing);
  return row;
}

function syncLanguageLinks() {
  for (const { link, destination } of languageLinks) {
    const url = new URL(destination);
    url.search = location.search;
    url.hash = location.hash === '#programmes' ? '#programmes' : '';
    link.href = url.href;
  }
}

function render() {
  const restoreFocus = filters.contains(document.activeElement);
  for (const button of modes.children) {
    button.setAttribute('aria-pressed', String(button.dataset.key === state.view));
  }
  const filtersForView = groups[state.view];
  const labels = { all: translate('すべて', 'All'), ...filtersForView };
  const keys = ['all', ...Object.keys(filtersForView)];
  filters.replaceChildren(...keys.map(key =>
    makeButton(labels[key], key, state.filter, () => setState(state.view, key))
  ));
  if (restoreFocus) filters.querySelector('[aria-pressed="true"]')?.focus();

  const visibleGroups = state.filter === 'all' ? Object.keys(filtersForView) : [state.filter];
  const uniqueEntries = new Set();
  results.replaceChildren(...visibleGroups.flatMap(key => {
    const entries = entriesFor(state.view, key);
    if (!entries.length) return [];
    const section = make('section', 'programme-group');
    const title = make('h3', '', filtersForView[key]);
    const list = make('ul', 'programme-list');
    for (const entry of entries) {
      uniqueEntries.add(entry);
      const day = state.view === 'date' && key !== 'pending' ? key : null;
      list.append(programmeRow(entry, day));
    }
    section.append(title, list);
    return [section];
  }));
  message.textContent = translate(
    uniqueEntries.size + '件の企画',
    uniqueEntries.size + (uniqueEntries.size === 1 ? ' programme' : ' programmes')
  );
  syncLanguageLinks();
  copyFallback.hidden = true;
  copyMessage.textContent = '';
  clearTimeout(copyTimer);
}

copyButton.addEventListener('click', async () => {
  const url = new URL(location.href);
  url.hash = 'programmes';
  try {
    await navigator.clipboard.writeText(url.href);
    copyMessage.textContent = translate('リンクをコピーしました', 'Link copied');
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => { copyMessage.textContent = ''; }, 3500);
  } catch {
    copyFallback.value = url.href;
    copyFallback.hidden = false;
    copyFallback.focus();
    copyFallback.select();
  }
});

window.addEventListener('hashchange', syncLanguageLinks);
message.hidden = false;

try {
  programmes = (await Promise.all(Object.keys(areas).map(loadArea))).flat();
  for (const [key, label] of Object.entries(views)) {
    modes.append(makeButton(label, key, state.view, () => setState(key)));
  }
  explorer.querySelector('.programme-controls').hidden = false;
  explorer.querySelector('#programme-fallback').hidden = true;
  actions.hidden = false;
  state = readState();
  render();
  window.addEventListener('popstate', () => {
    state = readState();
    render();
  });
} catch (error) {
  message.textContent = translate('プログラムを読み込めませんでした。', 'The programme index could not be loaded.');
  console.error(error);
}
