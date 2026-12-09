"use strict";
// Ikony PAU Travel: błyszczące kafle 3D (gradient + odblask + cień) z białym symbolem. Rysowane w SVG, bez zewnętrznych plików.
const ICONS = (() => {
  const G = {
    compass: '<circle cx="12" cy="12" r="9.5"/><path d="M15.8 8.2l-2.1 5.5-5.5 2.1 2.1-5.5z" fill="#fff" fill-opacity=".9"/>',
    book: '<path d="M4 19V5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5"/><path d="M20 18v3H6.5"/><path d="M8.5 7.5h7M8.5 11h5"/>',
    pin: '<path d="M12 21.5s-7-6.2-7-11.7a7 7 0 0 1 14 0c0 5.5-7 11.7-7 11.7z"/><circle cx="12" cy="9.8" r="2.6" fill="#fff"/>',
    sos: '<path d="M6.5 18v-5.5a5.5 5.5 0 0 1 11 0V18"/><path d="M4 21h16"/><path d="M4.5 18h15"/><path d="M12 2.5v2.2M4.6 5.6l1.5 1.5M19.4 5.6l-1.5 1.5"/><path d="M12 10v4" />',
    suitcase: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M8.5 7V5.2A2.2 2.2 0 0 1 10.7 3h2.6a2.2 2.2 0 0 1 2.2 2.2V7"/><path d="M3 12.5h18"/><path d="M10 12.5v2h4v-2"/>',
    bed: '<path d="M3 19V6"/><path d="M3 15h18v4"/><path d="M9 15V10.5h9a3 3 0 0 1 3 3V15"/><circle cx="6" cy="12" r="1.8" fill="#fff"/>',
    food: '<path d="M6 3v6a3 3 0 0 0 6 0V3"/><path d="M9 3v18"/><path d="M18 21V3c-2.2 1.2-3.3 3.4-3.3 6.6V14H18"/>',
    car: '<path d="M5 12.5l1.6-4.3A2 2 0 0 1 8.5 7h7a2 2 0 0 1 1.9 1.2l1.6 4.3"/><rect x="3" y="12.5" width="18" height="5" rx="1.6"/><circle cx="7.3" cy="18.6" r="1.6" fill="#fff"/><circle cx="16.7" cy="18.6" r="1.6" fill="#fff"/>',
    train: '<rect x="5.5" y="3" width="13" height="13.5" rx="3"/><path d="M5.5 10h13"/><circle cx="9" cy="13.3" r="1" fill="#fff"/><circle cx="15" cy="13.3" r="1" fill="#fff"/><path d="M8.5 21l2-4.5M15.5 21l-2-4.5"/>',
    translate: '<path d="M3.5 5.5h9M8 3.5v2"/><path d="M10.8 5.5c-.9 3.4-3.4 6.4-6.8 8"/><path d="M5.8 8.5c1.1 2.2 2.9 4 5.2 5.2"/><path d="M12.5 21l4-10 4 10"/><path d="M14 17.5h5"/>',
    esim: '<path d="M7.5 3h7l4.5 4.5V19a2 2 0 0 1-2 2h-9.5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><rect x="9" y="11" width="6.5" height="6.5" rx="1.2"/><path d="M12.25 11v6.5M9 14.25h6.5"/>',
    camera: '<rect x="3" y="7" width="18" height="13" rx="2.8"/><path d="M8.5 7l1.6-3h3.8l1.6 3"/><circle cx="12" cy="13.5" r="3.6"/>',
    note: '<path d="M4 20h4.2L19.5 8.7a2.1 2.1 0 0 0-3-3L5.2 17V20"/><path d="M14.5 7.7l3 3"/>',
    map: '<path d="M9 4.5L3.5 6.5v13l5.5-2 6 2 5.5-2v-13l-5.5 2z"/><path d="M9 4.5v13M15 6.5v13"/>',
    mountain: '<path d="M2.5 20l6.5-11 4 6.5 2.5-3.5 6 8z"/><circle cx="17" cy="6" r="2" fill="#fff"/>',
    drop: '<path d="M12 3s6.2 6.6 6.2 11.2a6.2 6.2 0 0 1-12.4 0C5.8 9.6 12 3 12 3z"/><path d="M9.2 14.5a2.8 2.8 0 0 0 2.8 2.8"/>',
    info: '<circle cx="12" cy="12" r="9.5"/><path d="M12 11v6"/><circle cx="12" cy="7.6" r="1.1" fill="#fff"/>',
    cash: '<rect x="2.5" y="6.5" width="19" height="11" rx="2"/><circle cx="12" cy="12" r="2.8"/><path d="M6 9.5v5M18 9.5v5"/>',
    atm: '<rect x="3" y="4" width="18" height="7" rx="1.8"/><path d="M6.5 11v8.5h11V11"/><path d="M9.5 14.5h5M12 8v.1"/>',
    hospital: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M12 7.5v9M7.5 12h9"/>',
    pharmacy: '<rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="M9.5 9.5l5 5"/>',
    plane: '<path d="M21 15.5v-2l-7.5-4.7V4a1.5 1.5 0 0 0-3 0v4.8L3 13.5v2l7.5-2.3V18l-2.2 1.6V21l3.7-1 3.7 1v-1.4L13.5 18v-4.8z" fill="#fff" stroke="none"/>',
  };
  const C = {
    compass: ["#5ccfff", "#1559c7"], book: ["#c39bff", "#5b2fc2"], pin: ["#53e0b4", "#04806b"], sos: ["#ff6b5f", "#c8102e"],
    suitcase: ["#ffc069", "#e0620a"], bed: ["#8a9bff", "#2f3fb0"], food: ["#ff9a72", "#d4381a"], car: ["#5fd4ff", "#0a6fc2"],
    train: ["#7fe08a", "#1f8a3c"], translate: ["#d27bff", "#7a1fb0"], esim: ["#55d6c8", "#037a70"], camera: ["#a9b8c6", "#3c4a58"],
    note: ["#ffe066", "#f0a400"], map: ["#6fc0ff", "#1a6fd6"], mountain: ["#77d98f", "#1c7a52"], drop: ["#6fd6ff", "#0b7fc4"],
    info: ["#9aa8ff", "#4152c9"], cash: ["#8fe388", "#2e8a2a"], hospital: ["#ff8080", "#d0202a"], pharmacy: ["#6fe0a0", "#14915a"], atm: ["#7fb2ff", "#2b55c9"], plane: ["#ff6b5f", "#c8102e"],
  };
  let n = 0;
  function tile(name) {
    const id = "i" + (++n), [a, b] = C[name] || C.info;
    return `<svg viewBox="0 0 48 48" aria-hidden="true" class="ico-tile"><defs>
<linearGradient id="${id}b" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>
<linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<filter id="${id}s" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="1.2" stdDeviation="1" flood-color="#000" flood-opacity=".35"/></filter></defs>
<rect x="2" y="2" width="44" height="44" rx="12.5" fill="url(#${id}b)"/>
<path d="M2 14.5A12.5 12.5 0 0 1 14.5 2h19A12.5 12.5 0 0 1 46 14.5v6c-7 4-15 5.5-22 5.5S9 24.5 2 20.5z" fill="url(#${id}g)"/>
<rect x="2.6" y="2.6" width="42.8" height="42.8" rx="12" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1"/>
<g transform="translate(12 12)" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" filter="url(#${id}s)">${G[name] || G.info}</g></svg>`;
  }
  function glyph(name) {
    return `<svg viewBox="0 0 24 24" aria-hidden="true" class="ico-glyph" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${G[name] || G.info}</svg>`;
  }
  function apply(root = document) {
    root.querySelectorAll("[data-ico]").forEach((el) => { el.innerHTML = tile(el.dataset.ico); });
    root.querySelectorAll("[data-glyph]").forEach((el) => { el.innerHTML = glyph(el.dataset.glyph); });
  }
  return { tile, glyph, apply };
})();
