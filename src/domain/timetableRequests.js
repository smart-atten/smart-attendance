import { toCourseSchedule, toSessionAttendance } from './apiMappers.js';
import { groupTimetableRows } from './timetableMapper.js';

// 내 시간표·출결 API가 아직 501(미구현)이면 개발 서버에서만 학번으로 예시 데이터 API를 대신 씁니다.
async function withDevFallback(session, request, fallback) {
  try {
    return await request();
  } catch (error) {
    if (import.meta.env?.DEV && error?.status === 501 && session?.studentNo) return fallback();
    throw error;
  }
}

export async function loadStudentTimetable(session, year, term, api) {
  const demo = async () => groupTimetableRows(await api.getDemoTimetable(session.studentNo, year, term));
  if (session?.mode === 'dev' && session.studentNo) return demo();
  if (session?.accessToken) {
    return withDevFallback(session, async () => (await api.getMyTimetable(session.accessToken, year, term)).map(toCourseSchedule), demo);
  }
  throw new Error('로그인 정보를 확인해 주세요.');
}

export async function loadStudentAttendance(session, api) {
  const demo = async () => (await api.getDemoAttendance(session.studentNo)).map(toSessionAttendance);
  if (session?.mode === 'dev' && session.studentNo) return demo();
  if (session?.accessToken) {
    return withDevFallback(session, async () => (await api.getMyAttendance(session.accessToken)).map(toSessionAttendance), demo);
  }
  throw new Error('로그인 정보를 확인해 주세요.');
}
