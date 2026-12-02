import test from 'node:test';
import assert from 'node:assert/strict';
import { loadStudentAttendance, loadStudentTimetable } from '../src/domain/timetableRequests.js';

test('개발용 시간표와 출결은 로그인한 학생의 학번으로 조회한다', async () => {
  const calls = [];
  const api = {
    getDemoTimetable: async (...args) => { calls.push(['timetable', ...args]); return []; },
    getDemoAttendance: async (...args) => { calls.push(['attendance', ...args]); return []; },
  };
  const session = { mode: 'dev', studentNo: 'STUDENT_B', accessToken: null };
  await loadStudentTimetable(session, 2026, '2', api);
  await loadStudentAttendance(session, api);
  assert.deepEqual(calls, [['timetable', 'STUDENT_B', 2026, '2'], ['attendance', 'STUDENT_B']]);
});

test('정식 요청은 토큰을 사용하며 서버 응답을 화면 형식으로 변환한다', async () => {
  const calls = [];
  const api = {
    getMyTimetable: async (...args) => {
      calls.push(['timetable', ...args]);
      return [{ offeringId: '5', courseName: '수업', slots: [{ slotId: '8', weekday: 1, startTime: '09:00', endTime: '10:00' }] }];
    },
    getMyAttendance: async (...args) => { calls.push(['attendance', ...args]); return [{ sessionId: '3', offeringId: '5', weekNo: 1, checkedInAt: '2026-09-07T09:05:00', status: 'PRESENT' }]; },
  };
  const session = { accessToken: 'sample-token' };
  const courses = await loadStudentTimetable(session, 2026, '2', api);
  const attendance = await loadStudentAttendance(session, api);
  assert.deepEqual(calls, [['timetable', 'sample-token', 2026, '2'], ['attendance', 'sample-token']]);
  assert.equal(courses[0].offering_id, '5');
  assert.equal(courses[0].slots[0].start_time, '09:00');
  assert.equal(attendance[0].session_id, '3');
  assert.equal(attendance[0].offering_id, '5');
  assert.equal(attendance[0].checked_in_at, '2026-09-07T09:05:00');
});

test('로그인 정보가 없으면 특정 학생으로 대체하지 않는다', async () => {
  await assert.rejects(loadStudentTimetable(null, 2026, '2', {}), /로그인/);
  await assert.rejects(loadStudentAttendance({ mode: 'dev' }, {}), /로그인/);
});
