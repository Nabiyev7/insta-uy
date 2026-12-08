/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Cloudflare Web Analytics tokeni (bo'sh — skript qo'shilmaydi). */
  readonly VITE_CF_ANALYTICS?: string;
  /** 51-qadam: admin panel manzili (bo'sh — saytdan hisoblanadi). */
  readonly VITE_ADMIN_URL?: string;
}
