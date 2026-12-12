import { DELIVERY_TYPE } from './timetable.js';

const pad = (value) => String(value).padStart(2, '0');
export const toDateKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
export const toHHMM = (date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;
export const timeOf = (value) => (value ? toHHMM(new Date(value)) : '');

export function currentTerm(date) {
  const month = date.getMonth() + 1;
  if (month >= 3 && month <= 8) return { year: date.getFullYear(), term: '1' };
  return { year: month <= 2 ? date.getFullYear() - 1 : date.getFullYear(), term: '2' };
}

export function buildTodayItems(sessions, courses, today) {
  const todayKey = toDateKey(today);
  const weekday = today.getDay() === 0 ? 7 : today.getDay();
  const courseById = new Map(courses.map((course) => [course.offering_id, course]));
  const termSessions = sessions.filter((session) => courseById.has(session.offering_id));
  const lastDate = termSessions.map((session) => session.session_date).sort().at(-1);
  if (lastDate && todayKey > lastDate) return [];

  const items = [];
  const coveredSlots = new Set();

  for (const session of sessions.filter((item) => item.session_date === todayKey)) {
    const course = courseById.get(session.offering_id);
    if (course?.delivery_type === DELIVERY_TYPE.CYBER) continue;
    const start = timeOf(session.starts_at);
    const slot = course?.slots.find((item) => item.weekday === weekday && item.start_time?.slice(0, 5) === start);
    if (slot) coveredSlots.add(`${course.offering_id}:${slot.slot_id}`);
    items.push({ key: `s-${session.session_id}`, session, course, course_name: session.course_name, room: slot?.room, start, end: timeOf(session.ends_at) });
  }

  for (const course of courses) {
    if (course.delivery_type === DELIVERY_TYPE.CYBER) continue;
    for (const slot of course.slots.filter((item) => item.weekday === weekday)) {
      if (coveredSlots.has(`${course.offering_id}:${slot.slot_id}`)) continue;
      items.push({ key: `c-${course.offering_id}-${slot.slot_id}`, session: null, course, course_name: course.course_name,
        room: slot.room, start: slot.start_time?.slice(0, 5) ?? '', end: slot.end_time?.slice(0, 5) ?? '' });
    }
  }
  return items.sort((a, b) => a.start.localeCompare(b.start));
}

// 가장 마지막 회차의 DB 주차를 기준으로 현재 주차를 계산합니다.
export function academicWeek(sessions, courses, date) {
  const courseIds = new Set(courses.map((course) => course.offering_id));
  const last = sessions.filter((session) => courseIds.has(session.offering_id))
    .sort((a, b) => b.session_date.localeCompare(a.session_date))[0];
  if (!last) return null;
  const day = new Date(last.session_date + 'T00:00:00Z');
  const weekday = day.getUTCDay() || 7;
  const lastMonday = day.getTime() - (weekday - 1) * 86400000;
  const today = Date.parse(toDateKey(date) + 'T00:00:00Z');
  const week = last.week_no + Math.floor((today - lastMonday) / (7 * 86400000));
  return week < 1 ? null : Math.min(15, week);
}

export function liveAttendanceStatus(session, now) {
  if (session.checked_in_at) {
    return new Date(session.checked_in_at).getTime() > new Date(session.starts_at).getTime() + 10 * 60000
      ? 'LATE' : 'PRESENT';
  }
  return now.getTime() >= new Date(session.ends_at).getTime() ? 'ABSENT' : 'PENDING';
}

export function canCheckAttendance(session, type, marks, now) {
  if (!session || marks[type]) return false;
  const time = now.getTime();
  const starts = new Date(session.starts_at).getTime();
  const ends = new Date(session.ends_at).getTime();
  if (type === 'attend') {
    return time >= Math.max(starts, new Date(session.checkin_open_at).getTime())
      && time < Math.min(ends, new Date(session.checkin_close_at).getTime());
  }
  if (type === 'mid') return Boolean(marks.attend) && time >= starts && time <= ends;
  if (type === 'exit') return Boolean(marks.attend) && time >= starts && time <= ends + 10 * 60000;
  return ['LATE', 'ABSENT'].includes(liveAttendanceStatus(session, now));
}
