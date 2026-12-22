import * as L from './logic.js';
import { icon } from './icons.js';
import { lamp, drip, end, blobPath, fitText, calm } from './lamp.js';

const $ = s => document.querySelector(s), app = $('#app');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const THEMES = { glacier: 'Glacier', reef: 'Reef', dusk: 'Dusk', daylight: 'Daylight' };
const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const iPhone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// ---- Saved on this device only
const KEY = 'dibs', BLANK = { first: '', last: '', email: '', phone: '', birthday: '', citizen: '', street: '', city: '', state: '', zip: '', school: '', gpa: '', grad: '2028', major: '', counselor: '', counselorEmail: '', facts: [], essays: [] };
function load() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch {}
  const d = L.defaults();
  return { list: s.list ?? [], fresh: s.fresh ?? [], tracked: s.tracked ?? {}, hideInstall: !!s.hideInstall, profile: { ...BLANK, ...s.profile }, set: { ...d, ...s.set, weights: { ...d.weights, ...s.set?.weights } } };
}
let db = load(), page = 0, status = '', checking = false, checkedAt = 0, lampCtl = null, rise = false;
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { toast("That change isn't stored. Free up space on this device, then try again."); }
}
addEventListener('storage', e => { if (e.key === KEY) { db = load(); render(true); } });

// ---- Lookups
const get = id => db.list.find(l => l.id === id), shown = () => L.visible(db.list, db.set), sc = l => L.score(l, db.set.weights);
const wax = l => { const i = shown().findIndex(x => x.id === l.id); return `var(--wax-${(i < 0 ? [...l.id].reduce((a, c) => a + c.charCodeAt(0), 0) : i) % 4 + 1})`; };
const items = stage => L.sorted(db.list.filter(l => db.tracked[l.id]?.stage === stage), 'dueSoon', db.set.weights);
const track = (id, change) => { const t = db.tracked[id] ?? { stage: 'saved', done: [], notes: '', essay: '' }; change(t); db.tracked[id] = t; save(); };
const fullName = p => [p.first, p.last].filter(Boolean).join(' ');
const BASICS = [['first', 'First name'], ['last', 'Last name'], ['email', 'Email'], ['phone', 'Phone'], ['birthday', 'Birthday'], ['street', 'Street'], ['city', 'City'], ['state', 'State'], ['zip', 'ZIP code'],
  ['school', 'High school'], ['gpa', 'GPA'], ['grad', 'Graduation year'], ['major', 'Intended major'], ['counselor', 'Counselor'], ['counselorEmail', 'Counselor email']];
const IDEAS = ['Activities and clubs', 'Awards and honors', 'Volunteer hours', 'Jobs', 'Heritage or culture', 'Military family', "Parent's employer", 'Unions or memberships', 'Faith community', 'Health or disability', 'First in family to attend college', 'Hobbies and talents', "Challenges you've faced", 'Languages'];
const started = () => db.profile.first || db.profile.email;

// ---- Pieces
const head = (title, { back, tools = '', big = false } = {}) => `<header class="bar${big ? ' big' : ''}">${back ? `<button class="tool" data-act="back" data-to="${back}" aria-label="Back">${icon('back')}</button>` : ''}<h1 tabindex="-1">${esc(title)}</h1><div class="tools">${tools}</div></header>`;
const blob = (color, phase = 0, cls = '') => `<svg class="blob ${cls}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path fill="${color}" d="${blobPath(phase)}"/></svg>`;
const row = l => `<a class="find" href="#/s/${l.id}"><span class="amt">${blob(wax(l), l.id.length % 7)}<b data-fit>${L.amountShort(l)}</b></span>
  <span class="mid"><b>${esc(l.name)}</b><span>${db.fresh.includes(l.id) ? '<strong>New</strong> · ' : ''}${L.dueText(l)} · ${L.KINDS[l.kind]}</span></span>
  <span class="sc"><b>${sc(l)}</b><span>Score</span></span></a>`;
const empty = (t, s, to, label) => `<div class="empty"><h2>${t}</h2><p>${s}</p><a class="main" href="${to}">${label}</a></div>`;
const group = (title, body, foot = '') => `<section class="group">${title ? `<h2>${title}</h2>` : ''}<div class="rows">${body}</div>${foot ? `<p class="foot">${foot}</p>` : ''}</section>`;
const toggle = (label, key, on) => `<label class="r"><span>${label}</span><input type="checkbox" role="switch" data-set="${key}" ${on ? 'checked' : ''}></label>`;
const pick = (label, attr, opts, v) => `<label class="r"><span>${label}</span><select ${attr}>${opts.map(([k, t]) => `<option value="${esc(k)}" ${String(k) === String(v) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
const go = (href, label, value = '') => `<a class="r" href="${href}"><span>${label}</span><span class="v">${esc(value)}${icon('next')}</span></a>`;
const level = v => v === 0 ? 'Off' : v < 0.7 ? 'Low' : v < 1.4 ? 'Medium' : 'High';

// ---- Screens
const V = {
  find() {
    const all = shown(), pages = Math.max(1, Math.ceil(all.length / 4)), s = db.set;
    const asList = s.asList || parseFloat(getComputedStyle(document.documentElement).fontSize) >= 22;
    const four = asList ? [] : all.slice(page % pages * 4, page % pages * 4 + 4).sort((a, b) => (b.amount ?? 0) - (a.amount ?? 0));
    const rest = all.filter(l => !four.includes(l)), fresh = db.fresh.filter(id => get(id) && L.isOpen(get(id)) && L.canEnter(get(id), db.set.home)), n = L.filterCount(s);
    const card = started() ? '' : `<a class="notice" href="#/me">${icon('card')}<span>Add your details once, then copy them into any form</span></a>`;
    const add = installed || db.hideInstall ? '' : `<div class="hint"><a href="#/install">Put Dibs on your Home Screen</a><button class="tool" data-act="hide-install" aria-label="Hide this tip">${icon('close')}</button></div>`;
    const news = fresh.length ? `<a class="hint" href="#/new"><span>${fresh.length} new ${fresh.length === 1 ? 'scholarship' : 'scholarships'}</span>${icon('next')}</a>` : '';
    return head(L.SORTS[s.sort], { big: true, tools: `<a class="tool" href="#/filters" aria-label="Sort and filter${n ? `, ${n} on` : ''}">${icon('filter')}${n ? `<i class="count">${n}</i>` : ''}</a><a class="tool" href="#/add" aria-label="Add a scholarship">${icon('plus')}</a>` })
      + add + news
      + (!db.list.length ? (checking ? '<p class="wait">Getting scholarships</p>' : `<div class="empty"><h2>Couldn't load the list</h2><p>Check your connection, then try again.</p><button class="main" data-act="check">Try again</button></div>`)
        : !all.length ? '<div class="empty"><h2>Nothing matches</h2><p>Your filters are hiding every open scholarship.</p><button class="main" data-act="clear">Clear filters</button></div>'
        : (four.length ? `<div id="lamp" ${rise ? 'data-rise="1"' : ''}><canvas aria-hidden="true"></canvas>${four.map((l, i) => {
            const say = `${esc(l.name)}, ${L.amountText(l)}, ${L.dueText(l)}, overlooked score ${sc(l)}`;
            return i === 0 ? `<div class="wax lead" style="--wax:${wax(l)}"><a href="#/s/${l.id}" aria-label="${say}"><b class="amount" data-fit>${L.amountShort(l)}</b><b class="name">${esc(l.name)}</b><span>${L.dueText(l)} · Score ${sc(l)}</span><span class="why">${esc(L.topReason(l, s.weights))}</span></a><a class="onwax" href="#/a/${l.id}">${L.notOpenYet(l) ? 'Get ready' : 'Start application'}</a></div>`
              : `<a class="wax" style="--wax:${wax(l)}" href="#/s/${l.id}" aria-label="${say}"><b class="amount" data-fit>${L.amountShort(l)}</b><b class="name">${esc(l.name)}</b><span>Score ${sc(l)}</span></a>`;
          }).join('')}${pages > 1 ? `<button class="stir" data-act="stir">${icon('stir')}Four more</button>` : ''}</div>` : '')
        + card + (rest.length ? `${asList ? '' : '<h2 class="more">More finds</h2>'}<div class="finds">${rest.map(row).join('')}</div>` : ''));
  },
  new() {
    const ls = L.sorted(db.fresh.map(get).filter(l => l && L.isOpen(l) && L.canEnter(l, db.set.home)), 'newest', db.set.weights);
    return head('New', { back: '#/find' }) + (ls.length ? `<div class="finds">${ls.map(row).join('')}</div><div class="end"><button class="plain" data-act="seen">Mark all as seen</button></div>` : empty('All caught up', 'New finds are usually added on Sundays.', '#/find', 'Find scholarships'));
  },
  s(id) {
    const l = get(id);
    if (!l) return head('Scholarship', { back: '#/find' }) + empty('No longer listed', 'This scholarship was removed.', '#/find', 'Find scholarships');
    if (db.fresh.includes(id)) { db.fresh = db.fresh.filter(x => x !== id); save(); }
    const st = db.tracked[id]?.stage, f = L.fit(l, db.profile, db.set.home), w = wax(l);
    return `<article class="detail" style="--wax:${w}"><div class="sheet"><header class="bar"><button class="tool" data-act="back" data-to="#/find" aria-label="Back">${icon('back')}</button><div class="tools"><button class="tool" data-act="share" data-id="${id}" aria-label="Share">${icon('share')}</button>
      ${!st || st === 'saved' ? `<button class="tool" data-act="save" data-id="${id}" aria-pressed="${!!st}" aria-label="Save">${icon(st ? 'saved' : 'bookmark')}</button>` : ''}</div></header>
      <p class="amount ${l.amount ? '' : 'words'}" data-fit>${L.amountText(l)}</p>${l.amountNote ? `<p class="note">${esc(l.amountNote)}</p>` : ''}<h1 tabindex="-1">${esc(l.name)}</h1><p class="note">${esc(l.sponsor)}</p></div>
      <svg class="drip" viewBox="0 0 400 52" preserveAspectRatio="none" aria-hidden="true"><path fill="${w}"/></svg>
      <div class="read"><section><h2>${L.dueText(l)}</h2>${l.deadlineNote ? `<p class="soft">${esc(l.deadlineNote)}</p>` : ''}${L.notOpenYet(l) ? `<p class="soft">${esc(l.opensNote ?? 'Opens ' + L.long(l.opens))}</p>` : ''}</section>
      <p>${esc(l.about)}</p>
      ${f.length ? `<section><h2>Do you fit?</h2><ul class="ticks">${f.map(([t, i]) => `<li>${icon(i)}${esc(t)}</li>`).join('')}</ul></section>` : ''}
      ${l.needs.length ? `<section><h2>What to send</h2><ul class="dots">${l.needs.map(n => `<li>${esc(n)}</li>`).join('')}</ul></section>` : ''}
      <section><h2>Overlooked score: ${sc(l)}</h2><p class="soft">Our estimate of how few people apply, out of 100. It doesn't mean the money went unclaimed.</p>
      ${L.scoreParts(l).map(p => `<div class="gauge"><span class="well">${p.value === null ? '' : `<i style="--v:${p.value}">${blob(w, p.value * 5)}</i>`}</span><span><b>${p.label}</b><span class="soft">${esc(p.reason)}</span></span></div>`).join('')}</section>
      ${L.link(l.sourceURL) ? `<section><a class="link" href="${esc(L.link(l.sourceURL))}" target="_blank" rel="noopener noreferrer">Read the sponsor's page${icon('out')}</a>${l.checked ? `<p class="soft small">Details checked ${L.long(l.checked)}. Confirm them before you apply.</p>` : ''}</section>` : ''}
      ${l.mine ? `<button class="plain warn" data-act="delete" data-id="${id}">Delete scholarship</button>` : ''}</div></article>
      <div class="dock"><a class="main" href="#/a/${id}">${st === 'submitted' ? 'View application' : st === 'applying' ? 'Continue application' : L.notOpenYet(l) ? 'Get ready' : 'Start application'}</a></div>`;
  },
  saved() {
    const ls = items('saved');
    return head('Saved', { big: true }) + (ls.length ? `<div class="finds">${ls.map(row).join('')}</div>` : empty('Nothing saved', 'Tap the bookmark on a scholarship to keep it here.', '#/find', 'Find scholarships'));
  },
  apply() {
    const on = items('applying'), sent = items('submitted');
    if (!on.length && !sent.length) return head('Apply', { big: true }) + empty('No applications yet', 'Start one from any scholarship. Your steps, notes and essay stay together here.', '#/find', 'Find scholarships');
    return head('Apply', { big: true }) + `<div class="cards">${on.map(l => { const n = l.needs.filter(x => db.tracked[l.id].done.includes(x)).length; return `<a class="app" style="--wax:${wax(l)}" href="#/a/${l.id}"><b class="t">${esc(l.name)}</b><span>${L.amountText(l)} · ${L.dueText(l)}</span><span class="steps" aria-hidden="true">${l.needs.map((_, i) => `<i ${i < n ? 'class="on"' : ''}></i>`).join('')}</span><b>${n === l.needs.length ? 'Ready to submit' : `${n} of ${l.needs.length} ready`}</b></a>`; }).join('')}</div>`
      + (sent.length ? `<h2 class="more">Submitted</h2><div class="finds">${sent.map(row).join('')}</div>` : '');
  },
  a(id) {
    const l = get(id);
    if (!l) return V.s(id);
    if (!['applying', 'submitted'].includes(db.tracked[id]?.stage)) track(id, t => { t.stage = 'applying'; });
    const t = db.tracked[id], sent = t.stage === 'submitted', p = db.profile, essay = p.essays.find(e => e.id === t.essay);
    const copy = (label, v) => v ? `<button class="r copy" data-act="copy" data-v="${esc(v)}"><span><small>${esc(label)}</small><span class="clip">${esc(v)}</span></span><span class="v">${icon('copy')}<span class="sr">Copy</span></span></button>` : '';
    const mine = (essay?.text ? copy(essay.title || 'Essay', essay.text) : '') + (p.first && p.last ? copy('Full name', fullName(p)) : '') + BASICS.map(([k, n]) => copy(n, k === 'birthday' && p[k] ? L.day(p[k]).toLocaleDateString('en-US') : p[k])).join('') + p.facts.map(f => copy(f.title || 'Extra information', f.detail)).join('');
    return head('Application', { back: '#/s/' + id }) + `<div class="form"><div class="lede"><h2>${esc(l.name)}</h2><p class="soft">${L.amountText(l)} · ${sent ? 'Sent ' + L.long(t.sent) : L.dueText(l)}</p></div>`
      + (l.needs.length ? group('Get ready', l.needs.map((n, i) => { const d = t.done.includes(n); return `<button class="r step" data-act="step" data-id="${id}" data-i="${i}" role="checkbox" aria-checked="${d}">${icon(d ? 'done' : 'todo')}<span>${esc(n)}</span></button>`; }).join('')) : '')
      + group('Your material', (p.essays.length ? pick('Essay', `data-essay="${id}"`, [['', 'None'], ...p.essays.map(e => [e.id, e.title || 'Untitled'])], t.essay) : go('#/essays', 'Write an essay')) + `<textarea data-notes="${id}" rows="3" aria-label="Notes and contacts" placeholder="Notes and contacts">${esc(t.notes)}</textarea>`, "Don't keep passwords here. Use the Passwords app.")
      + `<div class="act"><a class="main" href="${esc(L.link(l.url))}" target="_blank" rel="noopener noreferrer">${l.isForm ? 'Open the form' : "Open the sponsor's page"}</a><p class="foot">${L.notOpenYet(l) ? esc(l.opensNote ?? 'Opens ' + L.long(l.opens)) + '. ' : ''}${l.isForm ? '' : 'Find the entry steps there. '}Copy your details from the list here, then check and submit the form yourself.${installed && iPhone ? ' Before you start typing, tap the compass at the bottom of the page. It moves the form to Safari, so you can switch back here to copy without losing it.' : ''}</p></div>`
      + group('Tap to copy', mine && started() ? mine : go('#/me', 'Add your details'))
      + group('', sent ? `<button class="r tint" data-act="unsend" data-id="${id}">Not submitted after all</button>` : `<button class="r tint" data-act="sent" data-id="${id}">I submitted it</button>`)
      + group('', `<button class="r warn" data-act="stop" data-id="${id}">Stop this application</button>`) + '</div>';
  },
  me() {
    const p = db.profile, n = BASICS.filter(([k]) => p[k]).length;
    const f = (k, label, auto, extra = '') => `<label class="r"><span>${label}</span><input data-me="${k}" value="${esc(p[k])}" placeholder="Add" autocomplete="${auto}" ${extra}></label>`;
    const left = IDEAS.filter(i => !p.facts.some(x => x.title === i));
    return head('Me', { big: true, tools: `<a class="tool" href="#/settings" aria-label="Settings">${icon('gear')}</a>` }) + `<div class="form"><div class="lede"><h2 id="hi">${p.first ? 'Hi, ' + esc(p.first) : 'Fill this in once'}</h2><p class="soft"><span id="filled">${n}</span> of ${BASICS.length} details added. They stay on this device until you put them in a form.${installed && iPhone ? ' Removing the Dibs icon deletes them.' : ''}</p></div>`
      + (!installed && iPhone ? `<a class="notice" href="#/install">${icon('share')}<span>Add Dibs to your Home Screen first. The icon keeps its own copy of your details.</span></a>` : '')
      + group('About you', f('first', 'First name', 'given-name') + f('last', 'Last name', 'family-name') + f('email', 'Email', 'email', 'type="email" inputmode="email" autocapitalize="none"') + f('phone', 'Phone', 'tel', 'type="tel"') + f('birthday', 'Birthday', 'bday', `type="date" required max="${L.iso()}"`)
        + pick('Citizenship', 'data-me="citizen"', [['', 'Not set'], ['U.S. citizen', 'U.S. citizen'], ['Permanent resident', 'Permanent resident'], ['Other', 'Other']], p.citizen))
      + group('Address', f('street', 'Street', 'address-line1') + f('city', 'City', 'address-level2') + f('state', 'State', 'address-level1') + f('zip', 'ZIP code', 'postal-code', 'inputmode="numeric"'))
      + group('School', f('school', 'High school', 'off') + f('gpa', 'GPA', 'off', 'inputmode="decimal"') + f('grad', 'Graduation year', 'off', 'inputmode="numeric"') + f('major', 'Intended major', 'off') + f('counselor', 'Counselor', 'off') + f('counselorEmail', 'Counselor email', 'off', 'type="email" autocapitalize="none"'))
      + group('Extra information', p.facts.map((x, i) => `<div class="fact"><input data-fact="${i}" data-k="title" value="${esc(x.title)}" placeholder="Title" aria-label="Title"><button class="tool" data-act="drop-fact" data-i="${i}" aria-label="Remove ${esc(x.title || 'this')}">${icon('close')}</button><textarea data-fact="${i}" data-k="detail" rows="2" placeholder="Add details" aria-label="Details for ${esc(x.title || 'this')}">${esc(x.detail)}</textarea></div>`).join('')
        + `<label class="r tint"><span>Add information</span><select data-add-fact><option value="">Choose</option>${left.map(i => `<option>${esc(i)}</option>`).join('')}<option value="other">Something else</option></select></label>`, 'Small scholarships often look for something specific. Anything you add here is ready to copy into a form.')
      + group('Essays', go('#/essays', 'Essay library', p.essays.length)) + '</div>';
  },
  essays() {
    const es = db.profile.essays;
    return head('Essays', { back: '#/me', tools: `<button class="tool" data-act="new-essay" aria-label="New essay">${icon('plus')}</button>` }) + (es.length ? `<div class="form">${group('', es.map(e => go('#/e/' + e.id, esc(e.title || 'Untitled'), L.words(e.text) + ' words')).join(''))}</div>`
      : '<div class="empty"><h2>No essays yet</h2><p>Write or paste one here, then reuse it in any application.</p><button class="main" data-act="new-essay">New essay</button></div>');
  },
  e(id) {
    const e = db.profile.essays.find(x => x.id === id);
    if (!e) return V.essays();
    return head(L.words(e.text) + ' words', { back: '#/essays' }) + `<div class="write"><input data-e="${id}" data-k="title" value="${esc(e.title)}" placeholder="Title" aria-label="Title"><textarea data-e="${id}" data-k="text" aria-label="Essay text" placeholder="Start writing">${esc(e.text)}</textarea><button class="plain warn" data-act="drop-essay" data-id="${id}">Delete essay</button></div>`;
  },
  filters() {
    const s = db.set, some = [500, 1000, 2500, 5000, 10000, 25000];
    return head('Sort and filter', { back: '#/find', tools: '<button class="plain" data-act="clear">Clear</button>' }) + `<div class="form">`
      + group('', pick('Sort by', 'data-pick="sort"', Object.entries(L.SORTS), s.sort) + toggle('Show as a list', 'asList', s.asList))
      + group('', pick('Home state', 'data-pick="home"', [['', 'Not set'], ...Object.entries(L.STATES)], s.home), "Hides scholarships that students in your state can't enter. Clear leaves this as it is.")
      + group('', toggle('Open for 6 months or more', 'sixMonths', s.sixMonths) + `<label class="r slide"><span>Overlooked score</span><output>${s.minScore ? s.minScore + ' or more' : 'Any'}</output><input type="range" min="0" max="90" step="5" value="${s.minScore}" data-range="minScore"></label>` + pick('Award', 'data-pick="minAmount"', [[0, 'Any'], ...some.map(n => [n, L.money(n) + ' or more'])], s.minAmount),
        'Six months is based on the day a sponsor opened entries. Scholarships with no opening date are hidden when this is on.')
      + group("What you'd send", Object.entries(L.KINDS).map(([k, t]) => toggle(t, 'kind:' + k, s.kinds.includes(k))).join(''))
      + group('Hide', toggle('Income limits', 'hideNeed', s.hideNeed) + toggle('Not open yet', 'hideUnopened', s.hideUnopened)) + `</div><div class="dock"><a class="main" id="show" href="#/find">Show ${shown().length}</a></div>`;
  },
  settings() {
    const s = db.set;
    return head('Settings', { back: '#/me' }) + '<div class="form">' + group('', go('#/look', 'Look and motion', THEMES[s.theme]) + go('#/filters', 'What to show', L.filterCount(s) ? L.filterCount(s) + ' filters' : 'Everything') + go('#/score', 'Overlooked score'))
      + group('Scholarship list', `<button class="r tint" data-act="check" ${checking ? 'disabled' : ''}>Check now</button><div class="r" id="status">${esc(checking ? 'Checking' : status || 'Not checked yet')}</div>`, 'Dibs checks each time you open it. New finds are usually added on Sundays.')
      + (installed ? '' : group('', go('#/install', 'Put Dibs on your Home Screen')))
      + group('', '<button class="r warn" data-act="wipe">Delete everything on this device</button>', 'Your details, essays and applications are never sent to Dibs.') + '</div>';
  },
  look() {
    const s = db.set;
    return head('Look and motion', { back: '#/settings' }) + '<div class="form">' + group('Colors', Object.entries(THEMES).map(([k, n]) => `<label class="r theme"><span class="sw" data-theme="${k}">${[1, 2, 3, 4].map(i => blob(`var(--wax-${i})`, i)).join('')}</span><span>${n}</span><input type="radio" name="theme" value="${k}" ${s.theme === k ? 'checked' : ''}></label>`).join('') + toggle('Use Daylight when your device is light', 'matchSystem', s.matchSystem))
      + group('Movement', `<div class="r seg" role="radiogroup" aria-label="Movement">${[[0, 'Still'], [1, 'Slow'], [2.4, 'Lively']].map(([v, n]) => `<label><input type="radio" name="motion" value="${v}" ${s.motion === v ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div>`, 'Blobs stay still when Reduce Motion is on.') + '</div>';
  },
  score() {
    const w = db.set.weights, r = (k, n) => `<label class="r slide"><span>${n}</span><output>${level(w[k])}</output><input type="range" min="0" max="2" step="0.2" value="${w[k]}" data-weight="${k}"></label>`;
    return head('Overlooked score', { back: '#/settings' }) + '<div class="form">' + group('What counts most', r('narrow', 'Narrow rules') + r('small', 'Small sponsor') + r('effort', 'Extra work') + r('age', 'Time listed') + '<button class="r tint" data-act="reset-score">Reset</button>',
      'The score guesses how few people apply. Nobody publishes a full record of unclaimed scholarships, so treat it as a hint.') + `<div id="top">${top5()}</div></div>`;
  },
  add() {
    return head('Add a scholarship', { back: '#/find' }) + `<form class="form" id="adder" novalidate>` + group('', '<label class="r"><span>Name</span><input name="name" placeholder="Required" autocomplete="off"></label><label class="r"><span>Sponsor</span><input name="sponsor" placeholder="Add" autocomplete="off"></label><label class="r"><span>Link</span><input name="url" inputmode="url" autocapitalize="none" placeholder="Required" autocomplete="off"></label><label class="r"><span>Award in dollars</span><input name="amount" inputmode="numeric" placeholder="Add" autocomplete="off"></label>')
      + group('', `<label class="r"><span>Deadline</span><input name="deadline" type="date" required min="${L.iso()}"></label>` + pick('Type', 'name="kind"', Object.entries(L.KINDS), 'essay') + '<label class="r"><span>Local or small sponsor</span><input type="checkbox" role="switch" name="tiny" checked></label>')
      + group('What to send, one per line', '<textarea name="needs" rows="4" placeholder="Essay&#10;Transcript" aria-label="What to send, one per line"></textarea>') + '<p class="problem" role="alert"></p><div class="act"><button class="main">Add scholarship</button></div></form>';
  },
  install() {
    const steps = iPhone ? ['Open this page in Safari.', 'Tap the button at the left of the address bar, then Share. On older iPhones, Share is at the bottom of the screen.', 'Tap Add to Home Screen. You may need to tap View More or scroll down to see it.', 'Tap Add. Open Dibs from its new icon and add your details there.'] : ['Open this page in Chrome on your phone.', 'Tap the menu with three dots.', 'Tap Add to Home screen, then Install.'];
    return head('Put Dibs on your Home Screen', { back: '#/find' }) + `<div class="read install"><p>Dibs then opens full screen like any other app, and works without a connection.</p><ol>${steps.map(s => `<li>${s}</li>`).join('')}</ol>${iPhone ? '<p class="soft">The icon keeps its own copy of your details, so anything you typed in Safari stays in Safari.</p>' : ''}</div>`;
  },
};
const top5 = () => group('Your top five', L.sorted(db.list.filter(l => L.isOpen(l)), 'overlooked', db.set.weights).slice(0, 5).map(l => `<div class="r"><span>${esc(l.name)}</span><span class="v">${sc(l)}</span></div>`).join(''));

// ---- Moving around
const TABS = [['find', 'Find'], ['saved', 'Saved'], ['apply', 'Apply'], ['me', 'Me']], PARENT = { new: 'find', s: 'find', filters: 'find', add: 'find', install: 'find', a: 'apply', essays: 'me', e: 'me', settings: 'me', look: 'me', score: 'me' };
const where = () => { const [, n = 'find', id] = location.hash.split('/'); return Object.hasOwn(V, n) ? [n, decodeURIComponent(id ?? '')] : ['find', '']; };
const spots = {};
let last = null, goingBack = false;
history.scrollRestoration = 'manual';

function paintTheme() {
  const t = db.set.matchSystem && matchMedia('(prefers-color-scheme: light)').matches ? 'daylight' : db.set.theme;
  document.documentElement.dataset.theme = t;
  const css = getComputedStyle(document.documentElement), d = $('.detail');
  document.querySelector('meta[name=theme-color]').content = d ? getComputedStyle(d).getPropertyValue('--wax').trim() : css.getPropertyValue('--ground').trim();
}
/** iOS colors the strip behind the clock from the page background, so the sheet reaches the top edge. */
function paintTop() {
  const d = $('.detail'), on = d && installed && iPhone && scrollY < $('.sheet').offsetHeight - 40;
  document.body.style.backgroundColor = on ? getComputedStyle($('.sheet')).backgroundColor : '';
}
function render(stay) {
  const [n, id] = where(), y = stay ? scrollY : goingBack ? spots[location.hash] ?? 0 : 0;
  end(); lampCtl = null;
  app.className = 'v-' + n; app.innerHTML = V[n](id);
  const bare = ['s', 'filters', 'e', 'add'].includes(n), tab = PARENT[n] ?? n, soon = items('applying').filter(l => { const d = L.daysLeft(l); return d !== null && d >= 0 && d <= 7; }).length;
  document.body.classList.toggle('bare', bare);
  $('#tabs').innerHTML = TABS.map(([k, t]) => `<a href="#/${k}" ${k === tab ? `aria-current="${k === n ? 'page' : 'true'}"` : ''}>${icon(k)}<span>${t}</span>${k === 'apply' && soon ? `<i class="count" aria-label="${soon} due soon">${soon}</i>` : ''}</a>`).join('');
  paintTheme();
  if ($('#lamp')) { const ls = [...document.querySelectorAll('#lamp .wax')].map(e => get((e.getAttribute('href') ?? e.querySelector('a').getAttribute('href')).slice(4))); lampCtl = lamp($('#lamp'), ls, db.set.motion); rise = false; }
  document.body.classList.toggle('huge', parseFloat(getComputedStyle(document.documentElement).fontSize) >= 22);
  if ($('.drip')) drip($('.drip path'), db.set.motion);
  fitText(app); document.fonts.ready.then(() => fitText(app));
  scrollTo(0, y); paintTop();
  const h = app.querySelector('h1');
  document.title = n === 'find' ? 'Dibs' : `${h?.textContent ?? ''} · Dibs`;
  if (!stay && last !== null) h?.focus({ preventScroll: true });
  last = location.hash; goingBack = false;
}
let at = 0;
addEventListener('scroll', () => { if (last === location.hash) spots[last] = scrollY; paintTop(); }, { passive: true });
addEventListener('popstate', e => {
  // A fresh link has no state yet, so number it. A lower number means the person went back.
  if (e.state?.n === undefined) { at += 1; history.replaceState({ n: at }, ''); } else { goingBack = e.state.n < at; at = e.state.n; }
  render();
});
function back(to) { if (at > 0) history.back(); else { location.replace(to); } }
const nav = h => { location.hash = h; };

function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2600); }
function ask(title, text, action, then) {
  const d = $('#ask');
  d.innerHTML = `<h2 id="ask-t">${esc(title)}</h2><p>${esc(text)}</p><form method="dialog"><button class="plain" value="">Cancel</button><button class="plain warn" value="ok">${esc(action)}</button></form>`;
  d.returnValue = ''; d.onclose = () => { if (d.returnValue === 'ok') then(); }; d.showModal();
}

// ---- The list
async function check(manual) {
  if (checking) return;
  checking = true; status = 'Checking'; if (manual) render(true);
  let changed = false;
  try {
    const r = await fetch('listings.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error(r.status);
    const m = L.merge(db.list, L.parseList(await r.json()));
    changed = JSON.stringify(m.all) !== JSON.stringify(db.list);
    db.list = m.all; db.fresh = [...new Set([...db.fresh, ...m.fresh])];
    if (changed) save();
    checkedAt = Date.now(); status = m.fresh.length ? `${m.fresh.length} new` : 'Up to date';
  } catch { status = navigator.onLine ? "Couldn't get the list. Try again later." : "You're offline. Showing the saved list."; }
  checking = false;
  const n = where()[0];
  if (manual || (changed && ['find', 'new', 'saved', 's', 'score'].includes(n)) || !db.list.length || n === 'settings') render(true);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - checkedAt > 6e5) check(); });

// ---- Taps
const ACT = {
  back: b => back(b.dataset.to),
  stir: () => lampCtl?.shrink(() => { if (where()[0] !== 'find') return; page++; rise = true; render(true); $('.stir')?.focus({ preventScroll: true }); }),
  clear: () => { Object.assign(db.set, { kinds: Object.keys(L.KINDS), minScore: 0, minAmount: 0, sixMonths: false, hideNeed: false, hideUnopened: false }); page = 0; save(); render(true); },
  check: () => check(true),
  seen: () => { db.fresh = []; save(); render(true); },
  'hide-install': () => { db.hideInstall = true; save(); render(true); },
  save: b => { const id = b.dataset.id; if (db.tracked[id]) { delete db.tracked[id]; save(); } else track(id, () => {}); render(true); $('[data-act=save]')?.focus({ preventScroll: true }); toast(db.tracked[id] ? 'Saved' : 'Removed from saved'); },
  share: async b => { const l = get(b.dataset.id); if (navigator.share) { try { await navigator.share({ title: l.name, url: l.url }); } catch {} } else copy(l.url); },
  delete: b => { const l = get(b.dataset.id); ask(`Delete ${l.name}?`, 'Your notes for it are deleted too.', 'Delete', () => { db.list = db.list.filter(x => x !== l); delete db.tracked[l.id]; save(); back('#/find'); }); },
  step: b => { const n = get(b.dataset.id).needs[b.dataset.i]; track(b.dataset.id, t => { t.done = t.done.includes(n) ? t.done.filter(x => x !== n) : [...t.done, n]; }); render(true); document.querySelector(`[data-act=step][data-i="${b.dataset.i}"]`)?.focus({ preventScroll: true }); },
  copy: b => copy(b.dataset.v),
  sent: b => { track(b.dataset.id, t => { t.stage = 'submitted'; t.sent = L.iso(); }); toast('Marked as submitted'); nav('#/apply'); },
  unsend: b => { track(b.dataset.id, t => { t.stage = 'applying'; delete t.sent; }); render(true); },
  stop: b => ask('Stop this application?', 'Your steps and notes for it are deleted. Your essays stay.', 'Stop and delete', () => { delete db.tracked[b.dataset.id]; save(); nav('#/apply'); }),
  'new-essay': () => { const id = Date.now().toString(36); db.profile.essays.push({ id, title: '', text: '' }); save(); nav('#/e/' + id); },
  'drop-essay': b => ask('Delete this essay?', "You can't get it back.", 'Delete', () => { db.profile.essays = db.profile.essays.filter(e => e.id !== b.dataset.id); save(); back('#/essays'); }),
  'drop-fact': b => { const go = () => { db.profile.facts.splice(b.dataset.i, 1); save(); render(true); }; db.profile.facts[b.dataset.i].detail ? ask('Remove this?', "You can't get it back.", 'Remove', go) : go(); },
  'reset-score': () => { db.set.weights = { ...L.WEIGHTS }; save(); render(true); },
  wipe: () => ask('Delete everything?', "Your details, essays, applications and settings are deleted from this device. You can't get them back.", 'Delete everything', () => { localStorage.removeItem(KEY); db = load(); page = 0; nav('#/find'); check(true); }),
};
async function copy(v) { try { await navigator.clipboard.writeText(v); toast('Copied'); } catch { toast("Couldn't copy. Press and hold the text instead."); } }
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) { if (b.type !== 'submit' || !b.form) e.preventDefault(); ACT[b.dataset.act]?.(b); } });

document.addEventListener('input', e => {
  const t = e.target, d = t.dataset, p = db.profile;
  if (d.me) {
    p[d.me] = t.value.trim(); save();
    if ($('#filled')) $('#filled').textContent = BASICS.filter(([k]) => p[k]).length;
    if (d.me === 'first') $('#hi').textContent = p.first ? 'Hi, ' + p.first : 'Fill this in once';
  } else if (d.fact) { p.facts[d.fact][d.k] = t.value; save(); }
  else if (d.e) { const x = p.essays.find(x => x.id === d.e); x[d.k] = t.value; save(); if (d.k === 'text') app.querySelector('h1').textContent = L.words(x.text) + ' words'; }
  else if (d.notes) track(d.notes, x => { x.notes = t.value; });
  else if (d.range) { db.set[d.range] = +t.value; page = 0; save(); t.previousElementSibling.textContent = +t.value ? t.value + ' or more' : 'Any'; $('#show').textContent = 'Show ' + shown().length; }
  else if (d.weight) { db.set.weights[d.weight] = +t.value; save(); t.previousElementSibling.textContent = level(+t.value); $('#top').innerHTML = top5(); }
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset, s = db.set;
  if (d.set) {
    if (d.set.startsWith('kind:')) { const k = d.set.slice(5); s.kinds = t.checked ? [...s.kinds, k] : s.kinds.filter(x => x !== k); } else s[d.set] = t.checked;
    page = 0; save(); paintTheme(); if ($('#show')) $('#show').textContent = 'Show ' + shown().length;
  } else if (d.pick) { s[d.pick] = d.pick === 'minAmount' ? +t.value : t.value; page = 0; save(); if ($('#show')) $('#show').textContent = 'Show ' + shown().length; }
  else if (d.essay !== undefined) { track(d.essay, x => { x.essay = t.value; }); render(true); }
  else if (d.addFact !== undefined && t.value) { db.profile.facts.push({ title: t.value === 'other' ? '' : t.value, detail: '' }); save(); render(true); const f = [...document.querySelectorAll('.fact')].pop(); f.querySelector(t.value === 'other' ? 'input' : 'textarea').focus(); }
  else if (t.name === 'theme') { s.theme = t.value; save(); paintTheme(); }
  else if (t.name === 'motion') { s.motion = +t.value; save(); }
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'adder') return;
  e.preventDefault();
  const f = new FormData(e.target), v = k => (f.get(k) ?? '').trim(), raw = v('url'), url = L.link(raw.includes('://') ? raw : 'https://' + raw), host = url && new URL(url).hostname;
  const bad = !v('name') ? ['name', 'Add a name first.'] : !host?.includes('.') ? ['url', "That link doesn't look complete. Paste the full address."] : null;
  if (bad) { $('.problem').textContent = bad[1]; e.target.elements[bad[0]].focus(); return; }
  const tiny = !!f.get('tiny'), kind = v('kind'), id = 'mine-' + Date.now().toString(36);
  db.list.push({ id, name: v('name'), sponsor: v('sponsor') || host, amount: +v('amount').replace(/\..*|\D/g, '') || undefined, deadline: v('deadline') || undefined, added: L.iso(), kind, about: 'You added this one.', needs: v('needs').split('\n').map(x => x.trim()).filter(Boolean), url,
    narrow: 0.5, small: tiny ? 0.9 : 0.3, effort: kind === 'noEssay' ? 0.05 : 0.5, why: ['Not rated, set to the middle', tiny ? 'You marked it local or small' : 'You marked it larger', 'Guessed from the type'], mine: true });
  track(id, () => {}); toast('Added to Saved'); location.replace('#/s/' + id);
});
matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => paintTheme());
calm.addEventListener('change', () => render(true));

// ---- Start
at = history.state?.n ?? 0; history.replaceState({ n: at }, '');
checking = true; render(); checking = false; check();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
