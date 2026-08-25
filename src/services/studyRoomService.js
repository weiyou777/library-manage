/* ============================================================
 * 自习室服务 - 座位预约 / 签到 / 暂离 / 释放
 * ============================================================ */

import { getItem, setItem } from '../utils/storage.js';
import { KEYS } from './db.js';
import { genId } from '../utils/id.js';
import { today, nowISO } from '../utils/date.js';
import * as notificationService from './notificationService.js';

/* ---------- 内部辅助 ---------- */
function getAllSeats() {
  return getItem(KEYS.SEATS) || [];
}

function saveSeats(seats) {
  setItem(KEYS.SEATS, seats);
}

function updateSeat(seatId, patch) {
  const seats = getAllSeats();
  const idx = seats.findIndex((s) => s.id === seatId);
  if (idx === -1) throw new Error('座位不存在');
  seats[idx] = { ...seats[idx], ...patch, id: seatId };
  saveSeats(seats);
  return seats[idx];
}

function clearSeat(seatId) {
  return updateSeat(seatId, {
    status: 'free',
    currentUser: null,
    reserveTime: null,
    checkInTime: null,
    awayTime: null,
  });
}

/* ---------- 查询 ---------- */
export function getStudyRooms() {
  return getItem(KEYS.STUDY_ROOMS) || [];
}

export function getSeats(roomId) {
  return getAllSeats().filter((s) => s.roomId === roomId);
}

/** 获取座位地图：每个自习室挂载其座位 */
export function getSeatMap() {
  return getStudyRooms().map((room) => ({
    ...room,
    seats: getSeats(room.id),
  }));
}

export function getSeatReservations(filters = {}) {
  let srs = getItem(KEYS.SEAT_RESERVATIONS) || [];
  if (filters.userId) srs = srs.filter((r) => r.userId === filters.userId);
  if (filters.seatId) srs = srs.filter((r) => r.seatId === filters.seatId);
  if (filters.roomId) srs = srs.filter((r) => r.roomId === filters.roomId);
  if (filters.status) srs = srs.filter((r) => r.status === filters.status);
  return srs;
}

/* ---------- 操作 ---------- */
/** 预约座位 */
export function reserveSeat(userId, seatId, timeSlot = {}) {
  const seat = getAllSeats().find((s) => s.id === seatId);
  if (!seat) throw new Error('座位不存在');
  if (seat.status !== 'free') throw new Error('该座位当前不可预约');

  const srs = getSeatReservations();
  if (
    srs.some(
      (r) =>
        r.userId === userId &&
        r.reserveDate === today() &&
        ['reserved', 'checked-in'].includes(r.status)
    )
  ) {
    throw new Error('您今日已有座位预约，请先结束当前预约');
  }

  const reserveDate = timeSlot.reserveDate || today();
  const reservation = {
    id: genId('sr'),
    seatId,
    userId,
    roomId: seat.roomId,
    reserveDate,
    startTime: timeSlot.startTime || '08:00',
    endTime: timeSlot.endTime || '18:00',
    status: 'reserved',
    checkInTime: null,
    checkOutTime: null,
  };
  srs.push(reservation);
  setItem(KEYS.SEAT_RESERVATIONS, srs);

  updateSeat(seatId, {
    status: 'reserved',
    currentUser: userId,
    reserveTime: nowISO(),
  });
  return reservation;
}

/** 签到就座 */
export function checkIn(userId, seatId) {
  const srs = getSeatReservations();
  const todayRes = srs.find(
    (r) =>
      r.seatId === seatId &&
      r.userId === userId &&
      r.reserveDate === today() &&
      r.status === 'reserved'
  );
  if (!todayRes) throw new Error('未找到待签到的预约');

  const idx = srs.findIndex((r) => r.id === todayRes.id);
  srs[idx].status = 'checked-in';
  srs[idx].checkInTime = nowISO();
  setItem(KEYS.SEAT_RESERVATIONS, srs);

  updateSeat(seatId, { status: 'in-use', checkInTime: nowISO() });
  return srs[idx];
}

/** 签退离座 */
export function checkOut(userId, seatId) {
  const seat = getAllSeats().find((s) => s.id === seatId);
  if (!seat) throw new Error('座位不存在');
  if (seat.currentUser !== userId)
    throw new Error('该座位并非您在使用');

  const srs = getSeatReservations();
  const idx = srs.findIndex(
    (r) =>
      r.seatId === seatId &&
      r.userId === userId &&
      ['reserved', 'checked-in'].includes(r.status)
  );
  if (idx !== -1) {
    srs[idx].status = 'completed';
    srs[idx].checkOutTime = nowISO();
    setItem(KEYS.SEAT_RESERVATIONS, srs);
  }
  clearSeat(seatId);
  return true;
}

/** 标记暂离 */
export function markAway(userId, seatId) {
  const seat = getAllSeats().find((s) => s.id === seatId);
  if (!seat) throw new Error('座位不存在');
  if (seat.currentUser !== userId) throw new Error('该座位并非您在使用');
  if (seat.status !== 'in-use') throw new Error('当前状态不可暂离');
  return updateSeat(seatId, { status: 'away', awayTime: nowISO() });
}

/** 暂离后恢复入座（away → in-use） */
export function resumeSeat(userId, seatId) {
  const seat = getAllSeats().find((s) => s.id === seatId);
  if (!seat) throw new Error('座位不存在');
  if (seat.currentUser !== userId) throw new Error('该座位并非您在使用');
  if (seat.status !== 'away') throw new Error('当前状态不可恢复入座');
  return updateSeat(seatId, { status: 'in-use', awayTime: null });
}

/** 释放座位（用户主动或自动） */
export function releaseSeat(seatId) {
  const seat = getAllSeats().find((s) => s.id === seatId);
  if (!seat) throw new Error('座位不存在');
  const userId = seat.currentUser;
  const srs = getSeatReservations();
  const idx = srs.findIndex(
    (r) =>
      r.seatId === seatId &&
      ['reserved', 'checked-in'].includes(r.status)
  );
  if (idx !== -1) {
    srs[idx].status = 'completed';
    srs[idx].checkOutTime = nowISO();
    setItem(KEYS.SEAT_RESERVATIONS, srs);
  }
  clearSeat(seatId);
  return userId;
}

/** 管理员强制释放座位 */
export function forceReleaseSeat(seatId) {
  const seat = getAllSeats().find((s) => s.id === seatId);
  if (!seat) throw new Error('座位不存在');
  const userId = releaseSeat(seatId);
  if (userId) {
    notificationService.addNotification({
      userId,
      type: 'seat-warning',
      title: '座位已被释放',
      content: `您的座位 ${seat.seatNo} 已被管理员释放。`,
      link: '/student/study-room',
    });
  }
  return true;
}

/**
 * 扫描暂离超时座位并自动释放
 * @returns {string[]} 被释放的座位号列表
 */
export function checkAwayTimeout() {
  const timeout = getItem(KEYS.AWAY_TIMEOUT) || 30;
  const seats = getAllSeats();
  const now = Date.now();
  const released = [];
  seats.forEach((seat) => {
    if (seat.status === 'away' && seat.awayTime) {
      const elapsed = (now - Date.parse(seat.awayTime)) / 60000;
      if (elapsed > timeout) {
        const userId = seat.currentUser;
        releaseSeat(seat.id);
        released.push(seat.seatNo);
        if (userId) {
          notificationService.createSeatWarning(userId, seat.seatNo);
        }
      }
    }
  });
  return released;
}

/** 配置暂离超时阈值（分钟） */
export function configAwayTimeout(minutes) {
  setItem(KEYS.AWAY_TIMEOUT, Number(minutes));
  return Number(minutes);
}

export default {
  getStudyRooms,
  getSeats,
  getSeatMap,
  reserveSeat,
  checkIn,
  checkOut,
  markAway,
  resumeSeat,
  releaseSeat,
  forceReleaseSeat,
  getSeatReservations,
  checkAwayTimeout,
  configAwayTimeout,
};
