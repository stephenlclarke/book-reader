const paths = {
  book: '<path d="M12 6C9 3.8 5.5 3.6 2.5 5v14c3-1.4 6.5-1.2 9.5 1 3-2.2 6.5-2.4 9.5-1V5c-3-1.4-6.5-1.2-9.5 1v14"/>',
  mic: '<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-3 0h6"/>',
  pause: '<path d="M9 5v14m6-14v14"/>',
  volume: '<path d="M11 5 6 9H3v6h3l5 4V5Zm4 4a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>',
  list: '<path d="m2 6 2 2 3-4m-5 8 2 2 3-4m-5 8 2 2 3-4M11 6h10m-10 6h10m-10 6h10"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  play: '<path d="M8 5v14l11-7Z"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
};

export function setIcon(element, name) {
  element.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
}
