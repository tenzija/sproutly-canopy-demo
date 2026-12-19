/*
 * Prototype data: quests award XP once, tree records describe the collection,
 * and one local player record holds appearance, completed quest IDs, and tier.
 * All data stays in this browser. No wallet or backend is connected.
 */
const STORAGE_KEY = 'sproutly-canopy-concept-v1';
const BASE_XP = 2450;
const NEXT_TIER_XP = 2800;
const quests = [
  { id: 'care', title: 'Tend to your grove', description: 'A little care goes a long way.', xp: 75, icon: 'drop', tone: '', action: 'care' },
  { id: 'explore', title: 'Meet your NFTrees', description: 'Discover the roots of your impact.', xp: 125, icon: 'tree', tone: 'peach', action: 'explore' },
  { id: 'impact', title: 'See the difference you make', description: 'Your small steps are adding up.', xp: 150, icon: 'leaf', tone: 'lilac', action: 'impact' },
];
const trees = [
  { id: 'fig-042', species: 'fig', name: 'Fig NFTree', number: '#0042', image: 'fig.png', rarity: 'RARE', location: 'Your growing grove', impact: 112, level: 3, story: 'A generous canopy, sweet fruit, and a little more shade. Your fig NFTree is one of the stories growing in your Sproutly world.' },
  { id: 'baobab-018', species: 'baobab', name: 'Baobab NFTree', number: '#0018', image: 'baobab.png', rarity: 'UNCOMMON', location: 'Your growing grove', impact: 136, level: 2, story: 'Strong roots and room to grow. The baobab brings a different kind of character to your collection, and a new chapter to your grove.' },
  { id: 'banana-076', species: 'banana', name: 'Banana NFTree', number: '#0076', image: 'banana.png', rarity: 'COMMON', location: 'Your growing grove', impact: 64, level: 2, story: 'Bright leaves and a fresh start. Your banana NFTree is a reminder that a thriving ecosystem grows from many different beginnings.' },
  { id: 'fig-109', species: 'fig', name: 'Fig NFTree', number: '#0109', image: 'fig.png', rarity: 'UNCOMMON', location: 'Your growing grove', impact: 106, level: 2, story: 'Another set of roots. Another story worth growing. This fig NFTree is part of the little ecosystem you are building, one tree at a time.' },
  { id: 'banana-082', species: 'banana', name: 'Banana NFTree', number: '#0082', image: 'banana.png', rarity: 'COMMON', location: 'Your growing grove', impact: 61, level: 1, story: 'There is something good about new beginnings. This young banana NFTree has plenty of room to grow in your world.' },
  { id: 'baobab-027', species: 'baobab', name: 'Baobab NFTree', number: '#0027', image: 'baobab.png', rarity: 'RARE', location: 'Your growing grove', impact: 148, level: 3, story: 'A little patience, a little care, and something lasting. This baobab is already becoming a familiar part of your grove.' },
  { id: 'fig-138', species: 'fig', name: 'Fig NFTree', number: '#0138', image: 'fig.png', rarity: 'COMMON', location: 'Your growing grove', impact: 102, level: 1, story: 'New leaves, new possibilities. Your fig NFTree adds another layer of life to the world you are growing.' },
  { id: 'baobab-031', species: 'baobab', name: 'Baobab NFTree', number: '#0031', image: 'baobab.png', rarity: 'UNCOMMON', location: 'Your growing grove', impact: 124, level: 2, story: 'Every grove needs a little variety. This baobab puts down roots alongside the rest of your collection.' },
  { id: 'banana-095', species: 'banana', name: 'Banana NFTree', number: '#0095', image: 'banana.png', rarity: 'COMMON', location: 'Your growing grove', impact: 68, level: 2, story: 'Broad leaves, bright energy, and more to discover. Your banana NFTree has found a place in your growing ecosystem.' },
  { id: 'fig-151', species: 'fig', name: 'Fig NFTree', number: '#0151', image: 'fig.png', rarity: 'UNCOMMON', location: 'Your growing grove', impact: 110, level: 2, story: 'Small beginnings become familiar landmarks. This fig is another little chapter in your Sproutly journey.' },
  { id: 'baobab-044', species: 'baobab', name: 'Baobab NFTree', number: '#0044', image: 'baobab.png', rarity: 'RARE', location: 'Your growing grove', impact: 149, level: 3, story: 'There is room for something extraordinary in every grove. Meet one of the baobabs growing in yours.' },
  { id: 'banana-112', species: 'banana', name: 'Banana NFTree', number: '#0112', image: 'banana.png', rarity: 'COMMON', location: 'Your growing grove', impact: 68, level: 1, story: 'One more tree. A little more possibility. This banana NFTree completes your twelve-tree collection.' },
];
const defaultPlayer = () => ({ theme: 'day', completed: [], tierClaimed: false });
function readPlayer() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || typeof saved !== 'object') return defaultPlayer();
    const completed = Array.isArray(saved.completed) ? [...new Set(saved.completed.filter(id => quests.some(quest => quest.id === id)))] : [];
    return { theme: saved.theme === 'night' ? 'night' : 'day', completed, tierClaimed: saved.tierClaimed === true && completed.length === quests.length };
  } catch { return defaultPlayer(); }
}
let player = readPlayer();
let activeView = 'overview';
let activeFilter = 'all';
let activePeriod = 'week';
let toastTimer;
let dialogReturnFocus;
let navigationEpoch = 0;
let dialogEpoch = 0;
let rewardEpoch = 0;
let introEpoch = 0;
let toastEpoch = 0;
let completionBusy = null;
let introRunning = false;
let activeThemeTransition;
let themeEpoch = 0;
const motion = window.SproutlyMotion;
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const icon = name => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const currentXp = () => BASE_XP + quests.reduce((total, quest) => total + (player.completed.includes(quest.id) ? quest.xp : 0), 0);
function savePlayer() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(player)); } catch { /* The concept also works without browser storage. */ }
}
function setTheme(theme, animate = true) {
  if (!['day', 'night'].includes(theme)) return;
  const epoch = ++themeEpoch;
  const apply = () => {
    if (epoch !== themeEpoch) return;
    player.theme = theme;
    document.documentElement.dataset.theme = theme;
    $('meta[name="theme-color"]').content = theme === 'night' ? '#0c2d24' : '#e3eddf';
    $$('[data-theme-choice]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.themeChoice === theme)));
    savePlayer();
  };
  activeThemeTransition?.skipTransition();
  if (animate && !motion.reduced() && document.startViewTransition && document.documentElement.dataset.theme !== theme) {
    const transition = document.startViewTransition(apply);
    activeThemeTransition = transition;
    transition.finished.catch(() => {}).finally(() => { if (activeThemeTransition === transition) activeThemeTransition = null; });
  } else apply();
}
function showToast(message, { detail = '', action = '' } = {}) {
  const epoch = ++toastEpoch;
  clearTimeout(toastTimer);
  motion.cancel('toast');
  const toast = $('#toast');
  toast.innerHTML = `${icon('check')}<span class="toast-message"><span>${message}</span>${detail ? `<small>${detail}</small>` : ''}</span>${action ? '<button class="toast-action" data-action="tier">View reward ↗</button>' : ''}`;
  toast.classList.add('visible');
  void motion.animate(toast, [{ opacity: 0, transform: 'translate(-50%,14px) scale(.97)' }, { opacity: 1, transform: 'translate(-50%,0) scale(1)' }], { group: 'toast', duration: 440 });
  toastTimer = setTimeout(async () => {
    await motion.animate(toast, [{ opacity: 1, transform: 'translate(-50%,0)' }, { opacity: 0, transform: 'translate(-50%,8px)' }], { group: 'toast', duration: 180 });
    if (epoch === toastEpoch) toast.classList.remove('visible');
  }, 4800);
}
function renderQuests(completedId) {
  if (!$('#quest-list').children.length) {
    $('#quest-list').innerHTML = quests.map(quest => `<div class="quest-row" data-quest-id="${quest.id}"><span class="quest-icon ${quest.tone}">${icon(quest.icon)}</span><div class="quest-text"><strong>${quest.title}</strong><small>${quest.description}</small></div><span class="quest-xp">+${quest.xp} XP</span><button class="quest-go" data-action="${quest.action}" aria-label="${quest.title}">${icon('chevron')}</button></div>`).join('');
  }
  quests.forEach(quest => {
    const complete = player.completed.includes(quest.id);
    const row = $(`[data-quest-id="${quest.id}"]`);
    const changed = row.classList.contains('complete') !== complete;
    row.classList.toggle('complete', complete);
    row.querySelector('small').textContent = complete ? 'A little good, already done.' : quest.description;
    row.querySelector('.quest-xp').textContent = `${complete ? 'Earned' : '+'} ${quest.xp} XP`;
    const button = row.querySelector('button');
    button.disabled = complete;
    button.setAttribute('aria-label', `${complete ? 'Completed: ' : ''}${quest.title}`);
    if (changed) {
      button.innerHTML = icon(complete ? 'check' : 'chevron');
      row.querySelector('.quest-icon').innerHTML = icon(complete ? 'check' : quest.icon);
    }
    if (quest.id === completedId && !motion.reduced()) {
      row.classList.add('is-completing');
      void motion.pulse(row.querySelector('.quest-icon'), 'quest-result');
      void motion.animate(row.querySelector('.quest-xp'), [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0)' }], { group: 'quest-result', duration: 420, delay: 90 });
      setTimeout(() => row.classList.remove('is-completing'), 1200);
    }
  });
  $('#quest-summary').textContent = `${player.completed.length} of ${quests.length} complete`;
  $$('#quest-segments i').forEach((segment, index) => segment.classList.toggle('done', index < player.completed.length));
}
function renderProgress({ animate = false, fromXp, completedId } = {}) {
  const xp = currentXp();
  $$('[data-xp]').forEach(element => {
    if (animate && !element.closest('[hidden]')) void motion.number(element, xp, { from: fromXp });
    else { void motion.number(element, xp, { from: xp }); }
  });
  $('#xp-anchor').setAttribute('aria-label', `Your experience: ${xp.toLocaleString('en-US')} XP`);
  $('#xp-earned').textContent = `+${150 + xp - BASE_XP} this week`;
  $('#tier-progress').setAttribute('aria-valuenow', String(xp));
  $('#tier-progress>span').style.width = `${Math.min(xp / NEXT_TIER_XP * 100, 100)}%`;
  $('#xp-remaining').innerHTML = player.tierClaimed ? 'A new chapter. <strong>Well earned.</strong>' : xp >= NEXT_TIER_XP ? '<strong>Your next chapter is ready.</strong>' : `<strong>${NEXT_TIER_XP - xp} XP</strong> to your next tier`;
  $('#tier-button').innerHTML = `${player.tierClaimed ? 'Your rewards, unlocked' : xp >= NEXT_TIER_XP ? 'Unlock your new tier' : 'Discover your rewards'} ${icon(player.tierClaimed ? 'check' : 'arrow')}`;
  $('#tier-rarity').textContent = player.tierClaimed ? 'TIER 02 · UNLOCKED' : 'TIER 02 · RARE';
  $('#tier-copy').innerHTML = player.tierClaimed ? 'New roots. New possibilities.<br>Welcome to your next chapter.' : 'A little more growing.<br>A whole new chapter.';
  $('#journey-tier').textContent = player.tierClaimed ? 'Biodiverse Grove' : 'Community grower';
  $('#next-achievement').classList.toggle('locked', !player.tierClaimed);
  $('#achievement-status').textContent = player.tierClaimed ? 'A NEW CHAPTER, UNLOCKED' : 'YOUR NEXT CHAPTER';
  if (xp < NEXT_TIER_XP || player.tierClaimed) $('.tier-card').classList.remove('is-ready');
  if (animate && xp >= NEXT_TIER_XP && !player.tierClaimed) {
    $('.tier-card').classList.add('is-ready');
    void motion.pulse($('.badge-display img'), 'tier-ready');
  }
  renderQuests(completedId);
  renderMilestones();
}
async function completeQuest(id) {
  const quest = quests.find(item => item.id === id);
  if (!quest || player.completed.includes(id) || completionBusy) return;
  const epoch = ++rewardEpoch;
  const sourceDialog = dialogEpoch;
  const before = currentXp();
  const button = $(`[data-complete="${id}"]`);
  const origin = button?.getBoundingClientRect();
  completionBusy = id;
  try {
    if (button) {
      button.disabled = true;
      button.setAttribute('aria-busy', 'true');
      button.innerHTML = `${id === 'care' ? 'Giving your grove a little care…' : 'A little good, worth celebrating…'}<span class="busy-icon">${icon('spark')}</span>`;
      await presentQuestAction(id);
      if (epoch !== rewardEpoch || sourceDialog !== dialogEpoch || !$('#detail-dialog').open) return;
    }
    player.completed.push(id);
    savePlayer();
    await closeDialog({ restoreFocus: false });
    if (epoch !== rewardEpoch) return;
    await motion.flyXp(quest.xp, origin, $('#xp-anchor'), () => epoch === rewardEpoch);
    if (epoch !== rewardEpoch) return;
    renderProgress({ animate: true, fromXp: before, completedId: id });
    showToast(`${quest.title} <strong>+${quest.xp} XP</strong>`, {
      detail: currentXp() >= NEXT_TIER_XP ? 'Your next chapter is ready to unlock.' : `${NEXT_TIER_XP - currentXp()} XP to your next chapter.`,
      action: currentXp() >= NEXT_TIER_XP ? 'tier' : '',
    });
    const nextQuest = quests.find(item => !player.completed.includes(item.id));
    if (activeView === 'overview') (nextQuest ? $(`[data-quest-id="${nextQuest.id}"] button`) : $('#tier-button'))?.focus({ preventScroll: true });
    else $('#xp-anchor').focus({ preventScroll: true });
  } finally {
    if (epoch === rewardEpoch) completionBusy = null;
    if (button?.isConnected && !player.completed.includes(id)) {
      button.disabled = false;
      button.removeAttribute('aria-busy');
      button.innerHTML = `${id === 'care' ? 'Water my grove' : 'Complete my discovery'} ${icon('check')}`;
    }
  }
}
async function presentQuestAction(id) {
  const art = $('#dialog-content .dialog-art');
  const image = art?.querySelector('img');
  if (id === 'care' && art && !motion.reduced()) {
    art.insertAdjacentHTML('beforeend', `<span class="care-drops" aria-hidden="true">${Array.from({ length: 8 }, (_, index) => `<i style="--drop-x:${31 + index * 5}%;--drop-delay:${index * 25}ms"></i>`).join('')}</span><span class="care-ripple" aria-hidden="true"></span>`);
  }
  await motion.animate(image, [{ transform: 'scale(1) rotate(0)' }, { transform: `scale(${id === 'care' ? '1.035' : '1.025'}) rotate(-1deg)`, offset: .45 }, { transform: 'scale(1) rotate(0)' }], { group: 'quest-action', duration: id === 'care' ? 780 : 420 });
  if (art?.isConnected) {
    art.insertAdjacentHTML('beforeend', '<span class="care-confirmation" aria-hidden="true"><svg class="icon" viewBox="0 0 24 24"><path d="m5 12 4 4L19 6"/></svg></span>');
    void motion.animate(art.querySelector('.care-confirmation'), [{ opacity: 0, transform: 'scale(.65)' }, { opacity: 1, transform: 'scale(1)' }], { group: 'quest-action', duration: 320, easing: motion.ease.spring });
  }
  const reward = $('#dialog-content .dialog-reward');
  if (reward) { reward.classList.add('is-earned'); reward.innerHTML = `${icon('check')} ${id === 'care' ? 'Your grove feels a little happier.' : 'A little discovery, a little growth.'}`; }
  await motion.wait(220);
}
function renderChart(period, { animate = true } = {}) {
  const previousColumns = $$('#impact-chart .chart-column').map(column => ({ column: column.getBoundingClientRect(), bar: column.querySelector('.chart-bar').getBoundingClientRect() }));
  const previousValue = Number($('#chart-value').textContent.replace(/[^0-9.]/g, ''));
  motion.cancel('chart');
  const chart = period === 'month'
    ? { labels: ['W1', 'W2', 'W3', 'W4'], values: [19.2, 22.4, 24.8, 20.5], current: 2, total: '86.9' }
    : { labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], values: [3.1, 3.7, 4.8, 3.6, 4.1, 2.6, 2.9], current: 2, total: '24.8' };
  const max = Math.max(...chart.values);
  $('#impact-chart').innerHTML = chart.labels.map((label, index) => `<div class="chart-column ${index === chart.current ? 'current' : ''}" style="--bar-height:${Math.round(chart.values[index] / max * 78)}%;--index:${index}" tabindex="0" aria-label="${label}: ${chart.values[index]} kilograms of estimated carbon absorption"><span class="bar-tooltip">${chart.values[index]} kg</span><div class="chart-bar"></div><span>${label}</span></div>`).join('');
  $('#impact-chart').setAttribute('aria-label', `Sample carbon absorption by ${period === 'month' ? 'week' : 'day'}`);
  $('#chart-value').innerHTML = `<span class="chart-figure">${chart.total}</span> <span>kg CO₂</span>`;
  if (animate) {
    void motion.number($('#chart-value .chart-figure'), Number(chart.total), { from: previousValue, decimals: 1, duration: 620 });
    $$('#impact-chart .chart-column').forEach((column, index) => {
      const bar = column.querySelector('.chart-bar');
      const next = column.getBoundingClientRect();
      const nextBar = bar.getBoundingClientRect();
      const previous = previousColumns[Math.round(index / Math.max(1, chart.labels.length - 1) * Math.max(0, previousColumns.length - 1))];
      const delta = previous ? previous.column.left + previous.column.width / 2 - next.left - next.width / 2 : 0;
      const scale = previous && nextBar.height ? Math.max(.1, previous.bar.height / nextBar.height) : .15;
      void motion.animate(column, [{ transform: `translateX(${delta}px)`, opacity: .65 }, { transform: 'translateX(0)', opacity: 1 }], { group: 'chart', duration: 480, delay: index * 15 });
      void motion.animate(bar, [{ transform: `scaleY(${scale})` }, { transform: 'scaleY(1)' }], { group: 'chart', duration: 680, delay: index * 25 });
    });
  }
  $$('[data-period]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.period === period)));
}
const treeNodes = new Map();
let collectionEpoch = 0;
function renderCollection({ animate = false } = {}) {
  const epoch = ++collectionEpoch;
  const grid = $('#collection-grid');
  const previousHeight = grid.getBoundingClientRect().height;
  const previous = new Map([...grid.children].map(node => [node.dataset.tree, node.getBoundingClientRect()]));
  motion.cancel('collection');
  grid.style.height = '';
  grid.style.overflow = '';
  const shown = trees.filter(tree => activeFilter === 'all' || tree.species === activeFilter);
  if (animate && !motion.reduced()) {
    [...grid.children].filter(node => !shown.some(tree => tree.id === node.dataset.tree)).forEach(node => {
      const bounds = node.getBoundingClientRect();
      const ghost = node.cloneNode(true);
      ghost.classList.add('collection-ghost');
      ghost.setAttribute('aria-hidden', 'true');
      ghost.inert = true;
      ghost.disabled = true;
      Object.assign(ghost.style, { left: `${bounds.left}px`, top: `${bounds.top}px`, width: `${bounds.width}px`, height: `${bounds.height}px` });
      document.body.append(ghost);
      void motion.animate(ghost, [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(.96) translateY(-4px)' }], { group: 'collection', duration: 160 }).then(() => ghost.remove());
    });
  }
  const nodes = shown.map(tree => {
    if (!treeNodes.has(tree.id)) {
      const node = document.createElement('button');
      node.className = 'collection-card';
      node.dataset.tree = tree.id;
      node.dataset.species = tree.species;
      node.setAttribute('aria-label', `Explore ${tree.name} ${tree.number}`);
      node.innerHTML = `<div class="collection-art"><img src="assets/${tree.image}" alt="${tree.name} artwork" loading="lazy"><span class="art-badge">${tree.rarity}</span><span class="tree-status" aria-hidden="true"></span></div><div class="collection-info"><h3>${tree.name} <span>${tree.number}</span></h3><p>Level ${tree.level} · ${tree.location}</p><div class="collection-card-footer"><span>~${tree.impact} kg CO₂ / year</span>${icon('up-right')}</div></div>`;
      treeNodes.set(tree.id, node);
    }
    return treeNodes.get(tree.id);
  });
  grid.replaceChildren(...nodes);
  if (animate) {
    const nextHeight = grid.getBoundingClientRect().height;
    nodes.forEach((node, index) => {
      const start = previous.get(node.dataset.tree);
      const end = node.getBoundingClientRect();
      void motion.animate(node, start
        ? [{ transform: `translate(${start.left - end.left}px,${start.top - end.top}px)` }, { transform: 'translate(0,0)' }]
        : [{ opacity: 0, transform: 'translateY(12px) scale(.97)' }, { opacity: 1, transform: 'translateY(0) scale(1)' }],
      { group: 'collection', duration: 520, delay: start ? 0 : Math.min(index * 30, 150) });
    });
    if (previousHeight && nextHeight && previousHeight !== nextHeight) {
      grid.style.overflow = 'clip';
      void motion.animate(grid, [{ height: `${previousHeight}px` }, { height: `${nextHeight}px` }], { group: 'collection', duration: 480 }).then(() => {
        if (epoch === collectionEpoch) { grid.style.height = ''; grid.style.overflow = ''; }
      });
    }
  }
  $$('[data-filter]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === activeFilter)));
}
function renderMilestones() {
  const milestones = [
    { title: 'A little beginning', text: 'You became part of the Sproutly community.', date: 'Your first chapter', icon: 'leaf', done: true },
    { title: 'Your first roots', text: 'Your first NFTree found a home in your grove.', date: 'Milestone complete', icon: 'tree', done: true },
    { title: 'A world of your own', text: 'Twelve NFTrees. Three species. Plenty of possibility.', date: 'Milestone complete', icon: 'heart', done: true },
    ...quests.filter(quest => player.completed.includes(quest.id)).map(quest => ({ title: quest.title, text: 'A small action. A little more progress.', date: `Today · +${quest.xp} XP`, icon: 'check', done: true })),
    { title: 'Biodiverse Grove', text: player.tierClaimed ? 'You unlocked your new tier and a fresh chapter.' : `${Math.max(0, NEXT_TIER_XP - currentXp())} XP to a new badge and profile title.`, date: player.tierClaimed ? 'Your new chapter, unlocked' : 'Your next milestone', icon: 'medal', done: player.tierClaimed },
  ];
  $('#milestone-list').innerHTML = milestones.map(milestone => `<div class="milestone ${milestone.done ? '' : 'locked'}"><span>${icon(milestone.icon)}</span><div><h3>${milestone.title}</h3><p>${milestone.text}</p><small>${milestone.date}</small></div></div>`).join('');
}
function updateNavIndicator() {
  const nav = $('#primary-nav');
  const button = nav.querySelector('.nav-item.active');
  if (!button) return;
  const parent = nav.getBoundingClientRect();
  const bounds = button.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;
  nav.style.setProperty('--nav-x', `${bounds.left - parent.left}px`);
  nav.style.setProperty('--nav-y', `${bounds.top - parent.top}px`);
  nav.style.setProperty('--nav-width', `${bounds.width}px`);
  nav.style.setProperty('--nav-height', `${bounds.height}px`);
  nav.classList.add('has-indicator');
}
function enterView(view = activeView) {
  const panel = $(`#${view}-view`);
  const elements = view === 'overview'
    ? panel.querySelectorAll('.hero,.stat-card,.quests-card,.impact-card,.grove-preview,.tier-card,.community-card,.activity-card')
    : panel.querySelectorAll('.collection-banner,.collection-toolbar,.collection-card,.collection-callout,.journey-hero,.journey-grid>.card');
  return motion.stagger(elements, { group: 'view-enter', distance: 14 });
}
async function navigate(view, focus = true) {
  if (!['overview', 'grove', 'journey'].includes(view)) view = 'overview';
  const epoch = ++navigationEpoch;
  motion.cancel('view-exit');
  motion.cancel('view-enter');
  const previous = activeView;
  const labels = { overview: ['Overview', 'Your impact, growing'], grove: ['My grove', 'Room for a little more green'], journey: ['My journey', 'Every chapter starts small'] };
  $$('.nav-item[data-view]').forEach(button => {
    const selected = button.dataset.view === view;
    button.classList.toggle('active', selected);
    if (selected) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
  });
  updateNavIndicator();
  if (focus && previous !== view) {
    $('#main').setAttribute('aria-busy', 'true');
    $(`#${previous}-view`).inert = true;
    await motion.animate($(`#${previous}-view`), [{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(-6px)' }], { group: 'view-exit', duration: 150, easing: motion.ease.in });
    if (epoch !== navigationEpoch) return;
  }
  activeView = view;
  $$('.view-panel').forEach(panel => { panel.hidden = panel.id !== `${view}-view`; panel.inert = panel.hidden; });
  $('#main').removeAttribute('aria-busy');
  $('#breadcrumb-current').textContent = labels[view][0];
  $('#page-heading').innerHTML = `${labels[view][1]}<span>.</span>`;
  if (view === 'grove') renderCollection();
  if (view === 'journey') renderMilestones();
  if (location.hash !== `#${view}`) history.replaceState(null, '', `#${view}`);
  if (focus) {
    window.scrollTo({ top: 0, behavior: 'instant' });
    $('#main').focus({ preventScroll: true });
  }
  if (focus && previous !== view) await enterView(view);
}
let dialogShouldRestoreFocus = true;
let closingDialog;
async function openDialog(content) {
  const epoch = ++dialogEpoch;
  const dialog = $('#detail-dialog');
  const container = $('#dialog-content');
  const wasOpen = dialog.open;
  const previousHeight = container.getBoundingClientRect().height;
  if (!wasOpen) dialogReturnFocus = document.activeElement;
  dialogShouldRestoreFocus = true;
  closingDialog = null;
  dialog.classList.remove('is-closing');
  motion.cancel('dialog-exit');
  motion.cancel('dialog-content');
  motion.cancel('dialog-layout');
  if (wasOpen) {
    await motion.animate(container, [{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(-5px)' }], { group: 'dialog-content', duration: 120 });
    if (epoch !== dialogEpoch) return;
  }
  container.innerHTML = content;
  container.style.overflow = '';
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  if (wasOpen && previousHeight) {
    const nextHeight = container.getBoundingClientRect().height;
    container.style.overflow = 'clip';
    void motion.animate(container, [{ height: `${previousHeight}px` }, { height: `${nextHeight}px` }], { group: 'dialog-layout', duration: 400 }).then(() => {
      if (epoch === dialogEpoch) container.style.overflow = '';
    });
  } else {
    void motion.animate(dialog, [{ opacity: 0, transform: 'translateY(16px) scale(.96)' }, { opacity: 1, transform: 'translateY(0) scale(1)' }], { group: 'dialog-content', duration: 440 });
  }
  void motion.stagger(container.children, { group: 'dialog-content', distance: 10, delay: wasOpen ? 0 : 40 });
  if (wasOpen) container.querySelector('.button:not(:disabled)')?.focus({ preventScroll: true });
}
function closeDialog({ restoreFocus = true, immediate = false } = {}) {
  const dialog = $('#detail-dialog');
  if (!dialog.open) return Promise.resolve();
  if (closingDialog && !immediate) return closingDialog;
  const epoch = ++dialogEpoch;
  dialogShouldRestoreFocus = restoreFocus;
  motion.cancel('dialog-content');
  motion.cancel('dialog-layout');
  motion.cancel('dialog-exit');
  dialog.classList.add('is-closing');
  const finish = () => {
    if (epoch !== dialogEpoch) return;
    dialog.close();
    dialog.classList.remove('is-closing');
    closingDialog = null;
  };
  if (immediate) { finish(); return Promise.resolve(); }
  closingDialog = motion.animate(dialog, [{ opacity: 1, transform: 'translateY(0) scale(1)' }, { opacity: 0, transform: 'translateY(8px) scale(.985)' }], { group: 'dialog-exit', duration: 180, easing: motion.ease.in }).then(finish);
  return closingDialog;
}
function openCare() {
  openDialog(`<div class="dialog-art"><img src="assets/fig.png" alt="Your fig NFTree"></div><p class="dialog-kicker">TODAY’S LITTLE MOMENT OF CARE</p><h2 id="dialog-heading">Good things need<br>a little tending.</h2><p class="dialog-copy">Pause for a moment and give your grove a little care. Complete today’s watering quest to help your journey grow.</p><div class="dialog-reward">${icon('spark')} Your daily care earns you <strong>75 XP</strong></div><button class="button button-forest full-width" data-complete="care">${player.completed.includes('care') ? 'Already tended today' : 'Water my grove'} ${icon(player.completed.includes('care') ? 'check' : 'drop')}</button><p class="dialog-subnote">A playful concept interaction. Caring here doesn’t water real trees.</p>`);
}
function openTree(id) {
  const tree = trees.find(item => item.id === id);
  if (!tree) return;
  const complete = player.completed.includes('explore');
  openDialog(`<div class="dialog-art"><img src="assets/${tree.image}" alt="${tree.name} artwork"></div><p class="dialog-kicker">${tree.rarity} · LEVEL ${tree.level} · ${tree.number}</p><h2 id="dialog-heading">Meet your ${tree.species}.</h2><p class="dialog-copy">${tree.story}</p><div class="dialog-facts"><div>Annual absorption estimate<strong>~${tree.impact} kg CO₂</strong></div><div>Part of your collection<strong>1 of 12 NFTrees</strong></div></div>${complete ? '' : `<div class="dialog-reward">${icon('spark')} A little discovery earns you <strong>125 XP</strong></div>`}<button class="button button-forest full-width" ${complete ? 'data-action="close-dialog"' : 'data-complete="explore"'}>${complete ? 'Keep exploring' : 'Complete my discovery'} ${icon(complete ? 'arrow' : 'check')}</button><p class="dialog-subnote">Sample NFTree and estimated impact for this concept.</p>`);
}
function openImpact() {
  const complete = player.completed.includes('impact');
  openDialog(`<div class="dialog-art island-art"><img src="assets/genesis-plot.png" alt="Your little ecosystem"></div><p class="dialog-kicker">ROOTED IN SOMETHING MEANINGFUL</p><h2 id="dialog-heading">A little greener.<br>Because of you.</h2><p class="dialog-copy">Your growing collection tells a bigger story. Each NFTree contributes to your estimated impact, bringing your grove’s total to 1,248 kg of annual carbon absorption.</p><div class="dialog-facts"><div>Your growing collection<strong>12 NFTrees</strong></div><div>Annual absorption estimate<strong>1,248 kg CO₂</strong></div></div>${complete ? '' : `<div class="dialog-reward">${icon('spark')} Discovering your impact earns you <strong>150 XP</strong></div>`}<button class="button button-forest full-width" ${complete ? 'data-action="close-dialog"' : 'data-complete="impact"'}>${complete ? 'Keep on growing' : 'That’s a little good worth celebrating'} ${icon('check')}</button><p class="dialog-subnote">Illustrative figures. Estimates are distinct from verified carbon certificates.</p>`);
}
function openTier() {
  const ready = currentXp() >= NEXT_TIER_XP;
  const claimed = player.tierClaimed;
  openDialog(`<div class="dialog-art badge-art"><img src="assets/Badge_-_Biodiverse_Grove_RARE.png" alt="Biodiverse Grove rare leaf badge"></div><p class="dialog-kicker">TIER 02 · ${claimed ? 'YOUR NEW CHAPTER' : 'YOUR NEXT CHAPTER'}</p><h2 id="dialog-heading">Biodiverse Grove.</h2><p class="dialog-copy">${claimed ? 'You put in a little care and made room for something new. Your Biodiverse Grove badge is now part of your journey.' : 'A growing world deserves a little recognition. Reach 2,800 XP to begin your next chapter.'}</p><ul class="dialog-list"><li>${icon('medal')}<span><strong>A new profile badge</strong><br>A little symbol of the progress you’ve made.</span></li><li>${icon('spark')}<span><strong>A new profile title</strong><br>Biodiverse Grove becomes part of your growing identity.</span></li></ul><div class="dialog-reward">${icon('leaf')} ${currentXp().toLocaleString('en-US')} / 2,800 XP ${ready ? '· Your new chapter is ready.' : `· ${NEXT_TIER_XP - currentXp()} XP to go.`}</div><button class="button button-forest full-width" ${claimed ? 'data-action="journey-from-dialog"' : ready ? 'data-action="claim-tier"' : 'disabled'}>${claimed ? 'See my growing journey' : ready ? 'Unlock my new chapter' : 'A little more growing to go'} ${icon(claimed ? 'arrow' : 'gift')}</button>${!ready ? '<p class="dialog-subnote">Complete the three daily quests to unlock this demo reward.</p>' : ''}`);
}
async function claimTier() {
  if (currentXp() < NEXT_TIER_XP || player.tierClaimed || completionBusy) return;
  const epoch = ++rewardEpoch;
  const sourceDialog = dialogEpoch;
  const button = $('#dialog-content [data-action="claim-tier"]');
  completionBusy = 'tier';
  try {
    if (button) {
      button.disabled = true;
      button.setAttribute('aria-busy', 'true');
      button.innerHTML = `Your next chapter is opening… ${icon('spark')}`;
      $('#dialog-content .badge-art')?.classList.add('is-charging');
      await motion.animate($('#dialog-content .badge-art img'), [{ transform: 'scale(1)' }, { transform: 'scale(.94)', offset: .28 }, { transform: 'scale(1.06)', offset: .75 }, { transform: 'scale(1)' }], { group: 'tier-unlock', duration: 820, easing: motion.ease.smooth });
      if (epoch !== rewardEpoch || sourceDialog !== dialogEpoch || !$('#detail-dialog').open) return;
    }
    player.tierClaimed = true;
    savePlayer();
    renderProgress({ animate: true });
    await openDialog(`<div class="dialog-art badge-art is-charging"><img src="assets/Badge_-_Biodiverse_Grove_RARE.png" alt="Your unlocked Biodiverse Grove badge"></div><p class="dialog-kicker">A NEW CHAPTER, UNLOCKED</p><h2 id="dialog-heading">Look how far<br>you’ve grown.</h2><p class="dialog-copy">Welcome to Biodiverse Grove. Your new badge is ready, your next chapter is open, and there’s still so much good to grow.</p><div class="dialog-reward">${icon('medal')} <strong>Biodiverse Grove · Tier 02</strong></div><button class="button button-forest full-width" data-action="journey-from-dialog">See my growing journey ${icon('arrow')}</button><p class="dialog-subnote">Concept reward. No tokens or assets are issued.</p>`);
    if (epoch !== rewardEpoch || !$('#detail-dialog').open) return;
    celebrate();
    await motion.animate($('#dialog-content .badge-art img'), [{ opacity: .3, transform: 'scale(.72) rotate(-12deg)' }, { opacity: 1, transform: 'scale(1.12) rotate(3deg)', offset: .55 }, { opacity: 1, transform: 'scale(1) rotate(0)' }], { group: 'tier-unlock', duration: 840 });
  } finally {
    if (epoch === rewardEpoch) completionBusy = null;
    if (button?.isConnected && !player.tierClaimed) {
      button.disabled = false;
      button.removeAttribute('aria-busy');
      button.innerHTML = `Unlock my new chapter ${icon('gift')}`;
      $('#dialog-content .badge-art')?.classList.remove('is-charging');
    }
  }
}
function celebrate() {
  if (motion.reduced()) return;
  const colors = ['#a3e8c4', '#e5c69d', '#739a6c', '#e4dba7', '#c5dbba'];
  const particles = document.createElement('div');
  particles.innerHTML = Array.from({ length: 28 }, (_, index) => `<i class="confetti" style="--x:${Math.random() * 100}%;--size:${4 + Math.random() * 4}px;--confetti-color:${colors[index % colors.length]};--duration:${2 + Math.random() * .8}s;--delay:${Math.random() * .2}s;--drift:${Math.random() * 180 - 90}px;--rotation:${Math.random() * 600 - 300}deg"></i>`).join('');
  $('#celebration').append(particles);
  setTimeout(() => particles.remove(), 3200);
}
function finishIntro({ focus = false } = {}) {
  const shell = $('.app-shell');
  const skipWasFocused = document.activeElement === $('#skip-intro');
  $('#intro-screen').hidden = true;
  document.documentElement.classList.remove('intro-pending', 'intro-active');
  shell.classList.remove('is-revealing');
  shell.style.clipPath = '';
  shell.inert = false;
  shell.removeAttribute('aria-busy');
  introRunning = false;
  updateNavIndicator();
  if (focus || skipWasFocused) $('#main').focus({ preventScroll: true });
}
function skipIntro() {
  ++introEpoch;
  motion.cancel('intro');
  motion.cancel('intro-art');
  motion.cancel('view-enter');
  $$('[data-count]').forEach(element => { void motion.number(element, Number(element.dataset.count), { from: Number(element.dataset.count) }); });
  finishIntro({ focus: true });
}
async function playIntro({ replay = false } = {}) {
  const epoch = ++introEpoch;
  clearTimeout(window.introFallback);
  motion.cancel('intro');
  motion.cancel('intro-art');
  motion.cancel('view-enter');
  window.scrollTo({ top: 0, behavior: 'instant' });
  const shell = $('.app-shell');
  const screen = $('#intro-screen');
  const identity = $('.intro-identity');
  const movingMark = $('.intro-wordmark');
  identity.style.opacity = '';
  identity.style.transform = '';
  movingMark.style.opacity = '';
  movingMark.style.transform = '';
  movingMark.style.color = '';
  $('.intro-leaf').style.opacity = '';
  $('.intro-tagline').style.opacity = '';
  $('.intro-halo').style.opacity = '';
  $('.intro-halo').style.transform = '';
  ++toastEpoch;
  clearTimeout(toastTimer);
  motion.cancel('toast');
  $('#toast').classList.remove('visible');
  const brand = $('.wordmark').getBoundingClientRect();
  const bounds = shell.getBoundingClientRect();
  const origin = { x: brand.width ? brand.left + Math.min(brand.width / 2, 70) : 28, y: brand.height ? brand.top + brand.height / 2 : 28 };
  const x = origin.x - bounds.left;
  const y = origin.y - bounds.top;
  screen.hidden = false;
  shell.inert = true;
  shell.setAttribute('aria-busy', 'true');
  shell.classList.add('is-revealing');
  shell.style.clipPath = `circle(0px at ${x}px ${y}px)`;
  document.documentElement.classList.add('intro-active');
  document.documentElement.classList.remove('intro-pending');
  introRunning = true;
  if (replay) {
    identity.querySelectorAll('path').forEach(path => {
      path.style.animation = 'none';
      void path.getBoundingClientRect();
      path.style.animation = '';
    });
    $('#skip-intro').focus({ preventScroll: true });
  }
  if (motion.reduced()) { finishIntro({ focus: replay }); return; }
  $$('[data-count]').forEach(element => { element.textContent = '0'; });
  try {
    await motion.animate(identity, [{ opacity: 0, transform: 'translateY(10px) scale(.97)' }, { opacity: 1, transform: 'translateY(0) scale(1)' }], { group: 'intro', duration: 520 });
    if (epoch !== introEpoch) return;
    const criticalImage = $('.hero-art>img');
    await Promise.race([
      Promise.all([document.fonts?.ready, criticalImage?.decode?.().catch(() => {})]),
      motion.wait(180),
    ]);
    await motion.wait(100);
    if (epoch !== introEpoch) return;
    const mark = movingMark.getBoundingClientRect();
    const dx = origin.x - (mark.left + mark.width / 2);
    const dy = origin.y - (mark.top + mark.height / 2);
    const scale = brand.width ? Math.max(.3, Math.min(.7, parseFloat(getComputedStyle($('.wordmark')).fontSize) / parseFloat(getComputedStyle(movingMark).fontSize))) : .35;
    const introInk = getComputedStyle(movingMark).color;
    const destinationInk = getComputedStyle($('.wordmark')).color;
    movingMark.style.opacity = '0';
    movingMark.style.transform = `translate(${dx}px,${dy}px) scale(${scale})`;
    movingMark.style.color = destinationInk;
    $('.intro-leaf').style.opacity = '0';
    $('.intro-tagline').style.opacity = '0';
    $('.intro-halo').style.opacity = '0';
    $('.intro-halo').style.transform = 'scale(1.08)';
    void motion.animate(movingMark, [{ opacity: 1, color: introInk, transform: 'translate(0,0) scale(1)' }, { opacity: .9, color: destinationInk, transform: `translate(${dx}px,${dy}px) scale(${scale})`, offset: .8 }, { opacity: 0, color: destinationInk, transform: `translate(${dx}px,${dy}px) scale(${scale})` }], { group: 'intro', duration: 620, easing: motion.ease.smooth });
    void motion.animate($('.intro-leaf'), [{ opacity: 1 }, { opacity: 0 }], { group: 'intro', duration: 180 });
    void motion.animate($('.intro-tagline'), [{ opacity: 1 }, { opacity: 0 }], { group: 'intro', duration: 180 });
    void motion.animate($('.intro-halo'), [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.08)' }], { group: 'intro', duration: 650 });
    await motion.wait(260);
    if (epoch !== introEpoch) return;
    const radius = Math.ceil(Math.hypot(Math.max(x, bounds.width - x), Math.max(y, bounds.height - y))) + 4;
    const start = `circle(0px at ${x}px ${y}px)`;
    const end = `circle(${radius}px at ${x}px ${y}px)`;
    shell.style.clipPath = end;
    await Promise.all([
      motion.animate(shell, [{ clipPath: start }, { clipPath: end }], { group: 'intro', duration: 1000, easing: 'cubic-bezier(.65,0,.2,1)' }),
      (async () => {
        await motion.wait(220);
        if (epoch !== introEpoch) return;
        $$('[data-count]').forEach(element => { void motion.number(element, Number(element.dataset.count), { from: 0, duration: 780 }); });
        void motion.animate($('#tier-progress>span'), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { group: 'intro-art', duration: 820 });
        void motion.animate($('.hero-art>img'), [{ transform: 'translateY(12px) scale(.97)' }, { transform: 'translateY(0) scale(1)' }], { group: 'intro-art', duration: 1000 });
        await enterView();
      })(),
    ]);
    if (epoch === introEpoch) finishIntro({ focus: replay });
  } catch (error) {
    if (epoch === introEpoch) finishIntro({ focus: replay });
    console.error('The intro was skipped after a motion error.', error);
  }
}
function openGuide() {
  openDialog(`<p class="dialog-kicker">A LITTLE LOOK AT WHAT’S POSSIBLE</p><h2 id="dialog-heading">Make yourself<br>at home.</h2><p class="dialog-copy">This is a clickable concept for Sproutly’s next chapter. Everything uses sample data, so you can explore freely.</p><ul class="dialog-list"><li>${icon('sun')}<span><strong>Try Day and Night.</strong><br>Compare the lighter mint direction with a forest-green alternative.</span></li><li>${icon('drop')}<span><strong>Complete the daily quests.</strong><br>Tend your grove, explore an NFTree, and discover your impact.</span></li><li>${icon('gift')}<span><strong>Unlock your next chapter.</strong><br>Reach 2,800 XP and claim your Biodiverse Grove badge.</span></li><li>${icon('reset')}<span><strong>Start again whenever you like.</strong><br>Reset demo clears progress and restores the first screen.</span></li></ul><button class="button button-forest full-width" data-action="close-dialog">Let’s do a little growing ${icon('arrow')}</button>`);
}
const actions = {
  more: () => openDialog(`<p class="dialog-kicker">YOUR SPROUTLY WORLD</p><h2 id="dialog-heading">A little more<br>to explore.</h2><p class="dialog-copy">Everything in your growing world, wherever you are.</p><button class="button button-forest full-width" data-action="wallet">Wallet & staking ${icon('wallet')}</button><button class="button button-forest full-width" data-action="market">Marketplace ${icon('shop')}</button><button class="button button-forest full-width" data-action="guide">Explore this concept ${icon('info')}</button>`),
  care: openCare,
  explore: async () => { await navigate('grove'); showToast('Choose an NFTree to discover its story.'); },
  impact: openImpact,
  tier: openTier,
  'claim-tier': claimTier,
  'close-dialog': closeDialog,
  'journey-from-dialog': async () => { await closeDialog({ restoreFocus: false }); await navigate('journey'); },
  replay: () => playIntro({ replay: true }),
  guide: openGuide,
  wallet: () => openDialog(`<p class="dialog-kicker">YOUR ECOSYSTEM, AT A GLANCE</p><h2 id="dialog-heading">A little clarity<br>for your portfolio.</h2><p class="dialog-copy">A quieter home for balances and staking, with the same visual language as the rest of your world.</p><div class="dialog-facts"><div>Sample SEED balance<strong>4,280 SEED</strong></div><div>Sample staked NFTrees<strong>8 NFTrees</strong></div></div><p class="dialog-copy">In the full dashboard, this view would bring together your wallet balances, active positions, and claimable rewards.</p><button class="button button-forest full-width" data-action="close-dialog">Back to my world ${icon('arrow')}</button><p class="dialog-subnote">Sample data. This demo does not connect to your wallet.</p>`),
  market: () => openDialog(`<div class="dialog-art"><img src="assets/baobab.png" alt="Baobab NFTree"></div><p class="dialog-kicker">SOMETHING GOOD TO GROW</p><h2 id="dialog-heading">Make room<br>for new roots.</h2><p class="dialog-copy">Imagine a marketplace that feels like part of your grove. Clear species, meaningful details, and room to discover what you’d like to grow next.</p><button class="button button-forest full-width" data-action="grove-from-dialog">Explore the collection style ${icon('arrow')}</button><p class="dialog-subnote">A preview of the visual direction. No purchases are available.</p>`),
  'grove-from-dialog': async () => { await closeDialog({ restoreFocus: false }); await navigate('grove'); },
  notifications: () => openDialog(`<p class="dialog-kicker">FRESH FROM YOUR GROWING WORLD</p><h2 id="dialog-heading">A little good news.</h2><div class="activity-list"><div class="activity-row"><span class="activity-icon">${icon('tree')}</span><p><strong>Your grove grew to 12 NFTrees</strong><span>Three species. One little ecosystem.</span></p></div><div class="activity-row"><span class="activity-icon peach">${icon('medal')}</span><p><strong>${player.tierClaimed ? 'Biodiverse Grove is yours' : 'Your next chapter is getting closer'}</strong><span>${player.tierClaimed ? 'Your new badge is waiting in My journey.' : `${NEXT_TIER_XP - currentXp()} XP to Biodiverse Grove.`}</span></p></div>${player.completed.length ? `<div class="activity-row"><span class="activity-icon">${icon('check')}</span><p><strong>${player.completed.length} daily quest${player.completed.length === 1 ? '' : 's'} complete</strong><span>A little care, already making a difference.</span></p></div>` : ''}</div><button class="button button-forest full-width" data-action="journey-from-dialog">See my journey ${icon('arrow')}</button>`),
  reset: async () => {
    ++rewardEpoch;
    completionBusy = null;
    if (introRunning) skipIntro();
    motion.cancelAll();
    await closeDialog({ restoreFocus: false, immediate: true });
    player = defaultPlayer();
    activeFilter = 'all';
    activePeriod = 'week';
    savePlayer();
    setTheme('day', false);
    renderProgress();
    renderChart(activePeriod, { animate: false });
    renderCollection();
    $('#celebration').replaceChildren();
    await navigate('overview', false);
    await playIntro({ replay: true });
    showToast('A fresh start. Ready for a little more growing.');
  },
};
document.addEventListener('click', event => {
  const target = event.target.closest('button, a');
  if (!target || target.disabled) return;
  if (target.dataset.themeChoice) setTheme(target.dataset.themeChoice);
  else if (target.dataset.view) navigate(target.dataset.view);
  else if (target.dataset.complete) completeQuest(target.dataset.complete);
  else if (target.dataset.action) actions[target.dataset.action]?.();
  else if (target.dataset.tree) openTree(target.dataset.tree);
  else if (target.dataset.filter && activeFilter !== target.dataset.filter) { activeFilter = target.dataset.filter; renderCollection({ animate: true }); }
  else if (target.dataset.period) { activePeriod = target.dataset.period; renderChart(activePeriod); }
});
$('#detail-dialog').addEventListener('click', event => {
  if (event.target !== $('#detail-dialog')) return;
  const bounds = $('#detail-dialog').getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closeDialog();
});
$('#detail-dialog').addEventListener('close', () => {
  if (dialogShouldRestoreFocus && dialogReturnFocus?.isConnected && !dialogReturnFocus.closest('[hidden]')) dialogReturnFocus.focus({ preventScroll: true });
});
$('#detail-dialog').addEventListener('cancel', event => { event.preventDefault(); void closeDialog(); });
$('#skip-intro').addEventListener('click', skipIntro);
document.addEventListener('keydown', event => { if (event.key === 'Escape' && introRunning) { event.preventDefault(); skipIntro(); } });
let resizeFrame;
window.addEventListener('resize', () => {
  cancelAnimationFrame(resizeFrame);
  resizeFrame = requestAnimationFrame(() => { if (introRunning) skipIntro(); updateNavIndicator(); });
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && introRunning) skipIntro();
});
window.addEventListener('hashchange', () => navigate(location.hash.slice(1)));
$('#grove-preview-grid').innerHTML = trees.slice(0, 3).map(tree => `<button class="tree-preview" data-tree="${tree.id}" aria-label="Explore ${tree.name} ${tree.number}"><span class="tree-preview-art"><img src="assets/${tree.image}" alt="" loading="lazy"></span><span><strong>${tree.name}</strong><small>${tree.number} · Level ${tree.level}</small></span>${icon('up-right')}</button>`).join('');
setTheme(player.theme, false);
renderProgress();
renderChart(activePeriod, { animate: false });
navigate(location.hash.slice(1) || 'overview', false);
void playIntro();
