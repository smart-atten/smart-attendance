import { toCourseSchedule, toSessionAttendance } from './apiMappers.js';
import { groupTimetableRows } from './timetableMapper.js';

export async function loadStudentTimetable(session, year, term, api) {
  if (session?.mode === 'dev' && session.studentNo) {
    return groupTimetableRows(await api.getDemoTimetable(session.studentNo, year, term));
  }
  if (session?.accessToken) {
    return (await api.getMyTimetable(session.accessToken, year, term)).map(toCourseSchedule);
  }
  throw new Error('로그인 정보를 확인해 주세요.');
}

export async function loadStudentAttendance(session, api) {
  if (session?.mode === 'dev' && session.studentNo) {
    return (await api.getDemoAttendance(session.studentNo)).map(toSessionAttendance);
  }
  if (session?.accessToken) {
    return (await api.getMyAttendance(session.accessToken)).map(toSessionAttendance);
  }
  throw new Error('로그인 정보를 확인해 주세요.');
}
