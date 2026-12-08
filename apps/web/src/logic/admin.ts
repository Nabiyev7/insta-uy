/** Egasi-admin (server `owner` deb qaytaradi: rol + ADMIN_TELEGRAM_ID): hamma narsa doim ochiq, tanga yechilmaydi. Tekshiruv serverda. */
interface OwnerLike { readonly owner?: boolean }
export const isOwnerAdmin = (p: OwnerLike | null | undefined): boolean => p?.owner === true;

/** 51-qadam: admin panel manzili — VITE_ADMIN_URL yoki saytdan: localhost:5173 → :5174, citylanduz.pages.dev → citylanduz-admin.pages.dev. */
export const adminUrl = (site: URL, configured?: string): string | null => {
  if (configured) return configured.replace(/\/$/, '');
  if (site.hostname === 'localhost' || site.hostname === '127.0.0.1') return `${site.protocol}//${site.hostname}:${Number(site.port || 80) + 1}`;
  const m = /^([a-z0-9-]+)\.pages\.dev$/.exec(site.hostname);
  return m ? `https://${m[1]}-admin.pages.dev` : null;
};
/** "Sovg'a qilish" — admin panelda shu nikka sovg'a oynasi ochiladi. */
export const giftLink = (base: string, nick: string): string => `${base}/?sovga=${encodeURIComponent(nick)}#users`;
