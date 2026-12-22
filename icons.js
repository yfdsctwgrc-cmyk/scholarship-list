// One set, drawn on a 24 grid with a 2 unit round stroke.
const P = {
  find: '<g fill="currentColor" stroke="none"><circle cx="12" cy="12" r="2.9"/><circle cx="5.4" cy="12" r="2.9"/><circle cx="18.6" cy="12" r="2.9"/><circle cx="8.7" cy="6.2" r="2.9"/><circle cx="15.3" cy="6.2" r="2.9"/><circle cx="8.7" cy="17.8" r="2.9"/><circle cx="15.3" cy="17.8" r="2.9"/></g>',
  saved: '<path d="M6 4.5A1.5 1.5 0 0 1 7.500 3h9A1.5 1.5 0 0 1 18 4.500V21l-6-4.500L6 21z" fill="currentColor"/>',
  bookmark: '<path d="M6 4.500A1.500 1.500 0 0 1 7.500 3h9A1.500 1.500 0 0 1 18 4.500V21l-6-4.500L6 21z"/>',
  apply: '<path d="M21 3 3 10.500l7 3.500 3.500 7z" fill="currentColor"/><path d="m10 14 4-4"/>',
  me: '<g fill="currentColor"><circle cx="12" cy="7.500" r="3.700"/><path d="M4.500 20c.4-4 3.400-6 7.500-6s7.100 2 7.500 6z"/></g>',
  back: '<path d="m15 5-7 7 7 7"/>', next: '<path d="m9 5 7 7-7 7"/>', filter: '<path d="M4 7h16M7 12h10M10 17h4"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  gear: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.700"/><circle cx="8" cy="17" r="2.700"/>',
  share: '<path d="M12 15V3.500M8 7l4-3.500L16 7M7.500 11H6v9.500h12V11h-1.500"/>', stir: '<path d="M4.500 11a7.700 7.700 0 0 1 13.700-3.800L20 9M20 4.500V9h-4.500M19.500 13a7.700 7.700 0 0 1-13.700 3.800L4 15M4 19.500V15h4.500"/>',
  card: '<rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="8.500" cy="10.500" r="1.700"/><path d="M5.800 15.500c.4-1.700 5-1.700 5.400 0M14.500 10h3.500M14.500 14h3.500"/>',
  check: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', done: '<circle cx="12" cy="12" r="10" fill="currentColor" stroke="none"/><path d="m7.500 12.300 3 3 6-6.300" stroke="var(--panel)"/>', todo: '<circle cx="12" cy="12" r="9"/>',
  ok: '<circle cx="12" cy="12" r="9"/><path d="m8 12.300 2.700 2.700L16 9.500"/>', warn: '<path d="M12 4 2.800 20h18.400zM12 10v4.500M12 17.200v.1"/>', ask: '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500c.3-3.300 5.300-3 5 .2-.2 1.800-2.500 1.900-2.500 3.900M12 16.700v.1"/>',
  out: '<path d="M7 17 17 7M9 7h8v8"/>', copy: '<rect x="8.500" y="8.500" width="12" height="12" rx="2.500"/><path d="M15.500 5.500V5A1.500 1.500 0 0 0 14 3.500H5A1.500 1.500 0 0 0 3.500 5v9A1.500 1.500 0 0 0 5 15.500h.5"/>', close: '<path d="M6 6l12 12M18 6 6 18"/>',
};
export const icon = n => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n]}</svg>`;
