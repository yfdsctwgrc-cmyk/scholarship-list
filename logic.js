// Rules shared with the iPhone app (Dibs/Shared/Models.swift). No page code here, so test.html can check it.
export const KINDS = { essay: 'Essay', video: 'Video', project: 'Project', creative: 'Creative', application: 'Full application', noEssay: 'No essay' };
export const SORTS = { overlooked: 'Most overlooked', newest: 'Newest', dueSoon: 'Due soonest', amount: 'Biggest award' };
export const STATES = Object.fromEntries('AL Alabama,AK Alaska,AS American Samoa,AZ Arizona,AR Arkansas,CA California,CO Colorado,CT Connecticut,DE Delaware,FL Florida,GA Georgia,GU Guam,HI Hawaii,ID Idaho,IL Illinois,IN Indiana,IA Iowa,KS Kansas,KY Kentucky,LA Louisiana,ME Maine,MD Maryland,MA Massachusetts,MI Michigan,MN Minnesota,MS Mississippi,MO Missouri,MT Montana,NE Nebraska,NV Nevada,NH New Hampshire,NJ New Jersey,NM New Mexico,NY New York,NC North Carolina,ND North Dakota,MP Northern Marianas,OH Ohio,OK Oklahoma,OR Oregon,PA Pennsylvania,PR Puerto Rico,RI Rhode Island,SC South Carolina,SD South Dakota,TN Tennessee,TX Texas,VI U.S. Virgin Islands,UT Utah,VT Vermont,VA Virginia,WA Washington,DC Washington DC,WV West Virginia,WI Wisconsin,WY Wyoming'.split(',').map(s => [s.slice(0, 2), s.slice(3)]));
export const WEIGHTS = { narrow: 1, small: 1, effort: 0.8, age: 0.8 };
export const defaults = () => ({ sort: 'overlooked', kinds: Object.keys(KINDS), minScore: 0, minAmount: 0, sixMonths: false, hideNeed: false, hideUnopened: false, home: '',
  weights: { ...WEIGHTS }, theme: 'glacier', matchSystem: false, motion: 1, asList: false });

const isDay = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(day(s));
export const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const iso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Whole calendar days from a to b, steady across clock changes. */
export const between = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
export const long = s => day(s).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
const short = s => day(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
export const link = s => { try { const u = new URL(s); return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null; } catch { return null; } };

export const money = n => '$' + n.toLocaleString('en-US');
export const amountText = l => l.amount ? money(l.amount) : 'Prize varies';
export const amountShort = l => !l.amount ? 'Varies' : l.amount < 1000 ? '$' + l.amount : '$' + +(l.amount / 1000).toFixed(2) + 'K';
export const daysLeft = (l, now = new Date()) => l.deadline ? between(now, day(l.deadline)) : null;
export const daysListed = (l, now = new Date()) => l.opened ? between(day(l.opened), now) : null;
export const isOpen = (l, now) => (daysLeft(l, now) ?? 0) >= 0;
export const notOpenYet = (l, now = new Date()) => !!l.opens && day(l.opens) > now;
export function dueText(l, now = new Date()) {
  const d = daysLeft(l, now);
  if (d === null) return 'No date posted';
  if (d < 0) return 'Closed';
  if (d === 0) return 'Due today';
  if (d === 1) return 'Due tomorrow';
  return d <= 14 ? `Due in ${d} days` : 'Due ' + short(l.deadline);
}

export function scoreParts(l, now = new Date()) {
  const n = daysListed(l, now), why = i => l.why?.[i] ?? 'Estimated';
  return [
    { id: 'narrow', label: 'Narrow rules', reason: why(0), value: l.narrow },
    { id: 'small', label: 'Small sponsor', reason: why(1), value: l.small },
    { id: 'effort', label: 'Extra work', reason: why(2), value: l.effort },
    { id: 'age', label: 'Time listed', reason: n === null ? 'Opening date unknown, so not counted' : n >= 180 ? 'Open for over 6 months' : `Open for ${Math.max(0, n)} days`,
      value: n === null ? null : Math.min(1, Math.max(0, n / 180)) },
  ];
}
/** 0 to 100. Signals with no data are left out instead of counting as zero. */
export function score(l, w, now) {
  let sum = 0, total = 0;
  for (const p of scoreParts(l, now)) if (p.value !== null) { sum += p.value * w[p.id]; total += w[p.id]; }
  return total > 0 ? Math.round(sum / total * 100) : 0;
}
export const topReason = (l, w, now) => scoreParts(l, now).filter(p => p.value !== null).reduce((a, b) => b.value * w[b.id] > a.value * w[a.id] ? b : a).reason;

export function sorted(ls, sort, w, now) {
  const by = (a, b) => score(b, w, now) - score(a, w, now) || a.name.localeCompare(b.name);
  return [...ls].sort({
    overlooked: by,
    newest: (a, b) => b.added.localeCompare(a.added) || by(a, b),
    dueSoon: (a, b) => (a.deadline ?? '9999').localeCompare(b.deadline ?? '9999') || by(a, b),
    amount: (a, b) => (b.amount ?? 0) - (a.amount ?? 0) || by(a, b),
  }[sort] ?? by);
}
/** False only when this person set a home state and the sponsor leaves it out. */
export const canEnter = (l, home) => !home || !l.states || l.states.includes(home);
export const visible = (all, s, now = new Date()) => sorted(all.filter(l => isOpen(l, now) && canEnter(l, s.home) && s.kinds.includes(l.kind) && score(l, s.weights, now) >= s.minScore
  && (!s.minAmount || (l.amount ?? 0) >= s.minAmount) && (!s.sixMonths || (daysListed(l, now) ?? 0) >= 180)
  && (!s.hideNeed || l.maxIncome == null) && (!s.hideUnopened || !notOpenYet(l, now))), s.sort, s.weights, now);
export const filterCount = s => [s.kinds.length < Object.keys(KINDS).length, s.minScore, s.minAmount, s.sixMonths, s.hideNeed, s.hideUnopened].filter(Boolean).length;

/** Keeps only entries the app can show safely. Anything malformed is skipped, not shown half broken. */
export function parseList(raw) {
  if (!Array.isArray(raw)) throw new Error('not a list');
  const text = (...v) => v.every(x => typeof x === 'string' && x), part = v => typeof v === 'number' && v >= 0 && v <= 1;
  return raw.filter(l => l && text(l.id, l.name, l.sponsor, l.about) && /^[\w-]+$/.test(l.id) && KINDS[l.kind] && link(l.url) && isDay(l.added)
    && Array.isArray(l.needs) && l.needs.every(x => text(x)) && Array.isArray(l.why) && l.why.every(x => text(x)) && part(l.narrow) && part(l.small) && part(l.effort)
    && ['opened', 'opens', 'deadline', 'checked'].every(k => l[k] == null || isDay(l[k])) && ['amount', 'minGPA', 'maxIncome'].every(k => l[k] == null || typeof l[k] === 'number')
    && (l.states == null || Array.isArray(l.states) && l.states.length && l.states.every(x => STATES[x])));
}
/** New entries win, but the day this person first saw one is kept. `fresh` is empty on the very first load. */
export function merge(old, incoming, today = iso()) {
  const map = new Map(old.map(l => [l.id, l])), fresh = [];
  for (const l of incoming) {
    const had = map.get(l.id);
    if (had?.checked && l.checked && had.checked > l.checked) continue;
    if (had) map.set(l.id, { ...l, added: had.added });
    else { map.set(l.id, old.length ? { ...l, added: today } : l); if (old.length) fresh.push(l.id); }
  }
  return { all: [...map.values()], fresh };
}

export function fit(l, p, home) {
  const r = [];
  if (l.states) r.push(!home ? ['Only open in some states. Set your home state in filters', 'ask'] : canEnter(l, home) ? [`Open to students in ${STATES[home]}`, 'ok'] : [`Not open to students in ${STATES[home]}`, 'warn']);
  if (l.citizen) r.push(!p.citizen ? ['Citizenship or residency rules apply. Add yours in Me', 'ask'] : p.citizen === 'Other' ? ['Check the citizenship rules first', 'warn']
    : [`Check your status against the rules: ${p.citizen}`, p.citizen === 'U.S. citizen' ? 'ok' : 'ask']);
  if (l.minGPA != null) { const g = parseFloat(p.gpa); r.push(isNaN(g) ? [`GPA of ${l.minGPA} or higher`, 'ask'] : [`GPA of ${l.minGPA} or higher. Yours is ${g}`, g >= l.minGPA ? 'ok' : 'warn']); }
  if (l.maxIncome != null) r.push([`Family income of ${money(l.maxIncome)} or less`, 'ask']);
  return r;
}
export const words = t => (t.match(/\S+/g) ?? []).length;
