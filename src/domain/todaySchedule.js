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
