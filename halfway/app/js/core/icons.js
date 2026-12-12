// Custom line icons (24x24, stroke 1.6). Path data only; rendered with createElementNS (no innerHTML).
export const ICONS = {
  us: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  heart: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  draw: 'M4 20l4-1 10.5-10.5a2.1 2.1 0 0 0-3-3L5 16l-1 4z|M14 7l3 3',
  photos: 'M4 7a2 2 0 0 1 2-2h2l1.5-2h5L16 5h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z|M12 16a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  together: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z|M16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6z|M3 19c.6-3 2.6-5 5-5s4.4 2 5 5|M11 19c.6-3 2.6-5 5-5s4.4 2 5 5',
  letters: 'M4 6h16v12H4z|M4 7l8 6 8-6',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z|M19 12l2-1-1-3-2.2.2-1.3-1.3L16.7 5l-3-1-1 2h-1.4l-1-2-3 1 .2 2.2L6.2 8.4 4 8.2l-1 3 2 1v1.6l-2 1 1 3 2.2-.2 1.3 1.3-.2 2.2 3 1 1-2h1.4l1 2 3-1-.2-2.2 1.3-1.3 2.2.2 1-3-2-1z',
  plus: 'M12 5v14|M5 12h14',
  close: 'M6 6l12 12|M18 6L6 18',
  back: 'M15 5l-7 7 7 7',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  trash: 'M5 7h14|M10 7V5h4v2|M7 7l1 12h8l1-12',
  undo: 'M9 14L4 9l5-5|M4 9h10a6 6 0 0 1 0 12h-3',
  send: 'M4 12l16-8-6 16-2.5-6.5z|M11.5 13.5L20 4',
  moon: 'M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z|M12 2v2|M12 20v2|M4.9 4.9l1.4 1.4|M17.7 17.7l1.4 1.4|M2 12h2|M20 12h2|M4.9 19.1l1.4-1.4|M17.7 6.3l1.4-1.4',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z|M12 7v5l3 2',
  calendar: 'M4 6h16v14H4z|M4 10h16|M8 3v4|M16 3v4',
  pin: 'M12 21s-6-5.3-6-11a6 6 0 0 1 12 0c0 5.7-6 11-6 11z|M12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  note: 'M5 4h10l4 4v12H5z|M15 4v4h4|M8 12h8|M8 16h5',
  lock: 'M6 11h12v9H6z|M8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  shield: 'M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z|M9 12l2 2 4-4',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z|M10 20a2 2 0 0 0 4 0',
  camera: 'M4 8a2 2 0 0 1 2-2h2l1.5-2h5L16 6h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z|M12 16a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  image: 'M4 5h16v14H4z|M4 15l4.5-4.5L13 15l2.5-2.5L20 17|M15.5 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z',
  mic: 'M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3z|M6 11a6 6 0 0 0 12 0|M12 17v4',
  play: 'M8 5v14l11-7z',
  pause: 'M8 5v14|M16 5v14',
  stop: 'M7 7h10v10H7z',
  eraser: 'M8 20h12|M5.5 15.5l9-9a2 2 0 0 1 2.8 0l1.2 1.2a2 2 0 0 1 0 2.8L12 17H8z',
  pen: 'M4 20l4-1 10.5-10.5a2.1 2.1 0 0 0-3-3L5 16l-1 4z',
  download: 'M12 4v11|M7 10l5 5 5-5|M5 20h14',
  share: 'M12 15V4|M8 8l4-4 4 4|M5 12v7h14v-7',
  sparkle: 'M12 4v4|M12 16v4|M4 12h4|M16 12h4',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z|M3 12h18|M12 3c2.5 2.5 3.5 5.5 3.5 9s-1 6.5-3.5 9c-2.5-2.5-3.5-5.5-3.5-9s1-6.5 3.5-9z',
  list: 'M9 6h11|M9 12h11|M9 18h11|M4.5 6h.01|M4.5 12h.01|M4.5 18h.01',
  grid: 'M4 4h7v7H4z|M13 4h7v7h-7z|M4 13h7v7H4z|M13 13h7v7h-7z',
  question: 'M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14|M12 17.5h.01|M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
  game: 'M7 9v4|M5 11h4|M15 10.5h.01|M17.5 12.5h.01|M6 6h12a4 4 0 0 1 4 4v1a6 6 0 0 1-6 6l-2-2h-4l-2 2a6 6 0 0 1-6-6v-1a4 4 0 0 1 4-4z',
  film: 'M4 4h16v16H4z|M8 4v16|M16 4v16|M4 8h4|M4 12h4|M4 16h4|M16 8h4|M16 12h4|M16 16h4',
  star: 'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z',
  envelope: 'M4 6h16v12H4z|M4 7l8 6 8-6',
  hourglass: 'M7 3h10|M7 21h10|M8 3c0 5 8 5 8 9s-8 4-8 9|M16 3c0 5-8 5-8 9s8 4 8 9',
  thumb: 'M12 21c-3.3 0-6-2.7-6-6v-3a6 6 0 0 1 12 0v3c0 3.3-2.7 6-6 6z|M12 8v4',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1|M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  key: 'M14.5 13a4.5 4.5 0 1 0-4.2-2.9L4 16.4V20h3.6l1-1v-2h2v-2h2l1.3-1.3a4.5 4.5 0 0 0 .6-.7z',
  device: 'M7 3h10v18H7z|M11 18h2',
  refresh: 'M20 12a8 8 0 1 1-2.3-5.7|M20 4v4h-4',
  more: 'M5 12h.01|M12 12h.01|M19 12h.01',
};

const NS = 'http://www.w3.org/2000/svg';
export function icon(name, cls = '') {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', `i ${cls}`.trim());
  svg.setAttribute('aria-hidden', 'true');
  for (const d of (ICONS[name] || ICONS.more).split('|')) {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', d);
    svg.appendChild(p);
  }
  return svg;
}
