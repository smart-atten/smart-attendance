import { toCourseSchedule, toSessionAttendance } from './apiMappers.js';

export async function loadStudentTimetable(session, year, term, api) {
  if (!session?.accessToken) throw new Error('로그인 정보를 확인해 주세요.');
  return (await api.getMyTimetable(session.accessToken, year, term)).map(toCourseSchedule);
}

export async function loadStudentAttendance(session, api) {
  if (!session?.accessToken) throw new Error('로그인 정보를 확인해 주세요.');
  return (await api.getMyAttendance(session.accessToken)).map(toSessionAttendance);
}
