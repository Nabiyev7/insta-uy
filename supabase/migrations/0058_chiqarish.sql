/* 45-qadam: saytga chiqarish (egasi qarori, 2026-12-08) — Palma villa sotuvi darhol ochiq (bot orqali Stars, 100/150 ⭐).
   Kottejlar (`premium_designs_enabled`) va Stars to'lovi serverda allaqachon yoqiq; parol bilan kirish (`password_login`) o'chiq. */
update public.settings set value = 'true' where key = 'palma_villas_open';
