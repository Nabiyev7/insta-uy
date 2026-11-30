/** Yangi logotipning kichik belgisi (28-qadam): favicon, admin sarlavhasi va Instagram postlari — hammasi shu bitta SVG. */
const BG = '#0d1a2e';
const GOLD = '#f5c451';

/** Kichik belgi: 16 px da ham o'qiladi. Instagram postlari va admin ham shuni ishlatadi. */
export const FAVICON_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><clipPath id="c"><circle cx="32" cy="32" r="27"/></clipPath></defs>
<circle cx="32" cy="32" r="32" fill="${BG}"/>
<g clip-path="url(#c)"><rect x="9" y="22" width="11" height="30" fill="#2e5c9b"/><rect x="20" y="13" width="11" height="39" fill="#3a6db0"/><rect x="33" y="19" width="11" height="33" fill="#27508a"/><rect x="44" y="25" width="12" height="27" fill="#2e5c9b"/><rect x="0" y="48" width="64" height="16" fill="#0a1424"/></g>
<path d="M19 39 32 29 45 39" fill="none" stroke="#e0a23a" stroke-width="4" stroke-linejoin="round"/><rect x="23" y="38" width="18" height="11" fill="${GOLD}"/><rect x="30" y="42" width="4" height="7" rx="2" fill="${BG}"/>
<circle cx="32" cy="32" r="29.5" fill="none" stroke="${GOLD}" stroke-width="4"/></svg>`;

/** Kerakli o'lchamda (px). */
export const logoMark = (size) => FAVICON_SVG.replace('<svg ', `<svg width="${size}" height="${size}" `);
