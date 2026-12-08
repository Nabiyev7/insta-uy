/** Socket.io qatlami. Alohida Node xosti (bepul tarif) yoki lokal dev server ichida ishlaydi. */
import type { Server as HttpServer } from 'node:http';
import { Server, type Socket } from 'socket.io';
import type { Backend } from '../types.ts';
import { authorKey } from './chat.ts';
import { Room, type Who } from './room.ts';

const TICK_MS = 125;
const MAX_PLAYERS = 1500;
/** Mobil operator NAT'i ortida ko'p odam bo'lishi mumkin, shuning uchun keng. */
const MAX_PER_IP = 80;

const GUEST: Who = { userId: null, nick: null, look: null };
const CONFIG_MS = 30_000;
const REFRESH_GAP_MS = 2000;
const RECHECK_MS = 15_000;
/** Kirganlar faolligi bazaga shu oraliqda bitta to'plam bo'lib yoziladi (20-qadam D; oldin har odam o'zi `my_ping` qilardi). */
export const PRESENCE_MS = 180_000;
/** Chat xonasi: 0 — umumiy, 1..12 — mahalla. Odam faqat o'qiy oladigan xonalarga qo'shiladi. */
const chatRoom = (channel: number): string => `ch:${channel}`;
const MAX_CHANNEL = 12;
export const channelsOf = (who: Who): readonly number[] => (who.isModerator ? Array.from({ length: MAX_CHANNEL + 1 }, (_, i) => i) : [0, ...new Set((who.homes ?? []).filter((d) => Number.isInteger(d) && d >= 1 && d <= MAX_CHANNEL))]);

interface PlayerRow { readonly instagram: string | null; readonly login: string; readonly is_banned: boolean; readonly avatar: unknown; readonly homes?: readonly number[]; readonly is_moderator?: boolean; readonly can_write?: boolean }

/** Oxirgi qiymat — eng yaqin proksi qo'shgani; boshidagilarni mijoz soxtalashtirishi mumkin. */
/** Bitta ulanishdan mushak xabari shundan tez-tez emas. */
const FIREWORKS_GAP_MS = 60_000;
/** 47-qadam: faol salyutlar bazadan shu oraliqda so'raladi (bot, sayt va admin sovg'asi — hammasi bitta joydan). */
export const SALUTE_POLL_MS = 5000;
/** Faol salyut: uchastka (null — minora), nik, boshlanish va tugash vaqti (ISO). */
export interface SaluteRow { readonly id: number; readonly plot: string | null; readonly nick: string | null; readonly starts: string; readonly ends: string }
const ipOf = (socket: Socket): string => {
  const forwarded = socket.handshake.headers['x-forwarded-for'];
  return [forwarded ?? ''].flat().join(',').split(',').at(-1)?.trim() || socket.handshake.address;
};
const isLocalSocket = (socket: Socket): boolean => !socket.handshake.headers['x-forwarded-for'] && /^(::1|::ffff:127\.|127\.)/.test(socket.handshake.address);

const identify = async (db: Backend, token: unknown): Promise<Who | null> => {
  if (typeof token !== 'string' || token === '') return GUEST;
  const user = await db.userByJwt(token);
  if (!user) return GUEST;
  const p = await db.rpc<PlayerRow | null>('svc_player', { p_id: user.id });
  if (!p || p.is_banned) return null;
  return { userId: user.id, nick: p.instagram ?? `${p.login.slice(0, 2)}***`, look: p.avatar, homes: p.homes ?? [], isModerator: p.is_moderator ?? false, canWrite: p.can_write ?? true };
};

export const attachRealtime = (http: HttpServer, db: Backend, origins: readonly string[], onError: (e: unknown) => void): (() => void) => {
  const io = new Server(http, { cors: { origin: [...origins] }, maxHttpBufferSize: 4096, transports: ['websocket', 'polling'] });
  const room = new Room();
  /** Har ulanish kimlarning profilini allaqachon olgan. */
  const known = new Map<string, Set<string>>();
  const perIp = new Map<string, number>();

  io.use((socket, next) => {
    if (room.size >= MAX_PLAYERS || (!isLocalSocket(socket) && (perIp.get(ipOf(socket)) ?? 0) >= MAX_PER_IP)) return next(new Error('full'));
    identify(db, socket.handshake.auth.token).then(
      (who) => {
        if (!who) return next(new Error('banned'));
        socket.data.who = who;
        return next();
      },
      (error: unknown) => {
        onError(error);
        next(new Error('server_error'));
      },
    );
  });

  io.on('connection', (socket: Socket) => {
    const who = socket.data.who as Who;
    if (who.userId) for (const old of room.sessionsOf(who.userId)) io.sockets.sockets.get(old)?.disconnect(true);
    const ip = ipOf(socket);
    perIp.set(ip, (perIp.get(ip) ?? 0) + 1);
    room.join(socket.id, who);
    known.set(socket.id, new Set());
    socket.on('move', (data: unknown) => room.move(socket.id, data, Date.now()));
    let channels = channelsOf(who);
    void socket.join(channels.map(chatRoom));
    socket.emit('chat_history', room.chatLog.messages().filter((m) => channels.includes(m.channel)));
    socket.emit('salutes', salutes);
    /** Uy yoki rol o'zgarsa — xonalar qayta. */
    const syncRooms = (next: Who): void => {
      const fresh = channelsOf(next);
      for (const c of channels) if (!fresh.includes(c)) void socket.leave(chatRoom(c));
      void socket.join(fresh.map(chatRoom));
      channels = fresh;
    };
    if (who.userId) socket.emit('me', authorKey(who.userId));
    let checkedAt = Date.now();
    /** Bloklangan yoki roli olingan odam ulanib turgan bo'lsa ham huquqi yo'qoladi. */
    const recheck = async (): Promise<boolean> => {
      if (Date.now() - checkedAt < RECHECK_MS) return true;
      checkedAt = Date.now();
      const next = await identify(db, socket.handshake.auth.token);
      if (!next) { socket.disconnect(true); return false; }
      room.update(socket.id, next);
      syncRooms(next);
      return true;
    };
    const guarded = (fn: () => void): void => {
      recheck().then((isOk) => { if (isOk) fn(); }, (error: unknown) => {
        onError(error);
        socket.emit('chat_error', 'server_error');
      });
    };
    socket.on('chat', (data: unknown) => guarded(() => {
      const r = room.chat(socket.id, data, Date.now());
      if (r.ok) io.to(chatRoom(r.message.channel)).emit('chat', r.message);
      else socket.emit('chat_error', r.code);
    }));
    socket.on('forget_me', () => { if (who.userId) for (const m of room.chatLog.forgetMessages(who.userId)) io.to(chatRoom(m.channel)).emit('chat_deleted', m.id); });
    let refreshedAt = 0;
    socket.on('refresh', () => {
      if (Date.now() - refreshedAt < REFRESH_GAP_MS) return;
      refreshedAt = Date.now();
      identify(db, socket.handshake.auth.token).then((next) => {
        if (!next) { socket.disconnect(true); return; }
        room.update(socket.id, next);
        syncRooms(next);
        for (const set of known.values()) set.delete(socket.id); // boshqalarga yangi nik qayta yuboriladi
      }, onError);
    });
    socket.on('online', (reply: unknown) => { if (typeof reply === 'function') reply(room.online()); });
    const moderate = (messageId: unknown, isBan: boolean): void => {
      const removed = room.removeMessage(socket.id, messageId);
      if (!removed) { socket.emit('chat_error', 'forbidden'); return; }
      io.to(chatRoom(removed.channel)).emit('chat_deleted', removed.id);
      if (!isBan || !who.userId) return;
      db.rpc('svc_chat_ban', { p_moderator: who.userId, p_user: removed.userId }).then(
        () => { for (const id of room.sessionsOf(removed.userId)) io.sockets.sockets.get(id)?.disconnect(true); },
        (error: unknown) => {
          onError(error);
          socket.emit('chat_error', 'forbidden');
        },
      );
    };
    /** 31-qadam: mushakbozlik — bazada hozirgina otilgan bo'lsa (egasi, kuniga 1), boshqalarga ham ko'rinadi. */
    let fireworksAt = 0;
    socket.on('fireworks', (plot: unknown) => {
      const now = Date.now();
      if (!who.userId || typeof plot !== 'string' || !/^P\d{1,5}$/.test(plot) || now - fireworksAt < FIREWORKS_GAP_MS) return;
      fireworksAt = now;
      db.rpc<boolean>('svc_fireworks_recent', { p_plot: plot }).then((isFresh) => { if (isFresh) socket.broadcast.emit('fireworks', plot); }, onError);
    });
    socket.on('chat_delete', (id: unknown) => guarded(() => moderate(id, false)));
    socket.on('chat_ban', (id: unknown) => guarded(() => moderate(id, true)));
    socket.on('disconnect', () => {
      room.leave(socket.id);
      const left = (perIp.get(ip) ?? 1) - 1;
      if (left > 0) perIp.set(ip, left);
      else perIp.delete(ip);
      known.delete(socket.id);
      for (const set of known.values()) set.delete(socket.id);
    });
  });

  /** 47-qadam: faol salyutlar; yangisi chiqsa — hammaga `fireworks` (turi `salyut`). */
  let salutes: readonly SaluteRow[] = [];
  const seenSalutes = new Set<number>();
  let isFirstSalutePoll = true;
  const pollSalutes = (): void => {
    db.rpc<readonly SaluteRow[] | null>('svc_salutes_active').then((rows) => {
      salutes = Array.isArray(rows) ? rows : [];
      for (const row of salutes) {
        if (seenSalutes.has(row.id)) continue;
        seenSalutes.add(row.id);
        if (!isFirstSalutePoll) io.emit('fireworks', { kind: 'salyut', ...row });
      }
      const live = new Set(salutes.map((r) => r.id));
      for (const id of seenSalutes) if (!live.has(id)) seenSalutes.delete(id);
      isFirstSalutePoll = false;
    }, onError);
  };
  pollSalutes();
  const saluteTimer = setInterval(pollSalutes, SALUTE_POLL_MS);

  const loadConfig = (): void => {
    db.rpc<{ slow?: number } | null>('svc_chat_config').then((c) => { room.chatLog.slowSeconds = Math.max(0, Number(c?.slow) || 0); }, onError);
  };
  loadConfig();
  const configTimer = setInterval(loadConfig, CONFIG_MS);

  let tick = 0;
  const timer = setInterval(() => {
    tick += 1;
    const all = room.snapshotAll(tick);
    for (const [id, seen] of known) {
      const snap = all.get(id);
      if (!snap) continue;
      const fresh = snap.list.map((s) => s[0]).filter((p) => !seen.has(p));
      if (fresh.length > 0) {
        io.to(id).emit('who', fresh.map((p) => room.profile(p)).filter(Boolean));
        for (const p of fresh) seen.add(p);
      }
      io.to(id).volatile.emit('snap', snap.list, room.size, snap.partial ? 1 : 0);
    }
  }, TICK_MS);

  const flushPresence = (): void => {
    const rows = room.takePresence();
    if (rows.length > 0) db.rpc('svc_presence', { p_rows: rows }).catch(onError);
  };
  const presenceTimer = setInterval(flushPresence, PRESENCE_MS);

  return () => {
    clearInterval(timer);
    clearInterval(configTimer);
    clearInterval(presenceTimer);
    clearInterval(saluteTimer);
    flushPresence();
    void io.close();
  };
};
