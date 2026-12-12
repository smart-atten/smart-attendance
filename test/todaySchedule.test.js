import test from 'node:test';
import assert from 'node:assert/strict';
import { academicWeek, canCheckAttendance, liveAttendanceStatus, buildTodayItems, currentTerm } from '../src/domain/todaySchedule.js';

test('홈은 오늘 요일의 수업만 시간순으로 보여주고 등록된 회차를 중복 표시하지 않는다', () => {
  const monday = new Date(2026, 8, 7);
  const courses = [{ offering_id: '1', course_name: '수업', delivery_type: 'OFFLINE', slots: [
    { slot_id: '1', weekday: 1, start_time: '09:00:00', end_time: '10:00:00', room: '101' },
    { slot_id: '2', weekday: 1, start_time: '13:00:00', end_time: '14:00:00', room: '102' },
    { slot_id: '3', weekday: 2, start_time: '08:00:00', end_time: '09:00:00' },
  ] }];
  const sessions = [{ session_id: '1', offering_id: '1', course_name: '수업', session_date: '2026-09-07', starts_at: '2026-09-07T09:00:00', ends_at: '2026-09-07T10:00:00' }];
  const result = buildTodayItems(sessions, courses, monday);
  assert.deepEqual(result.map((item) => [item.start, item.room, Boolean(item.session)]), [['09:00', '101', true], ['13:00', '102', false]]);
  assert.equal(buildTodayItems(sessions, courses, new Date(2026, 8, 9)).length, 0);
});

test('1월은 전년도 2학기이고 3월부터 1학기이다', () => {
  assert.deepEqual(currentTerm(new Date(2027, 0, 10)), { year: 2026, term: '2' });
  assert.deepEqual(currentTerm(new Date(2027, 2, 1)), { year: 2027, term: '1' });
});


test('12월 21일이 15주차인 현재 학기에서 12일은 13주, 14일은 14주이다', () => {
  const sessions = [{ offering_id: '1', session_date: '2026-12-21', week_no: 15 }];
  const courses = [{ offering_id: '1' }];
  assert.equal(academicWeek(sessions, courses, new Date(2026, 11, 12)), 13);
  assert.equal(academicWeek(sessions, courses, new Date(2026, 11, 14)), 14);
  assert.equal(academicWeek(sessions, courses, new Date(2026, 11, 21)), 15);
});

test('출석 버튼은 시작 직전에 잠기고 시작 시 열리며 종료 시 잠긴다', () => {
  const session = {
    starts_at: '2026-12-14T09:00:00+09:00', ends_at: '2026-12-14T10:40:00+09:00',
    checkin_open_at: '2026-12-14T08:50:00+09:00', checkin_close_at: '2026-12-14T10:40:00+09:00',
    checked_in_at: null,
  };
  assert.equal(canCheckAttendance(session, 'attend', {}, new Date('2026-12-14T08:59:59+09:00')), false);
  assert.equal(canCheckAttendance(session, 'attend', {}, new Date('2026-12-14T09:00:00+09:00')), true);
  assert.equal(canCheckAttendance(session, 'attend', {}, new Date('2026-12-14T10:40:00+09:00')), false);
  assert.equal(canCheckAttendance(session, 'attend', { attend: true }, new Date('2026-12-14T09:05:00+09:00')), false);
  assert.equal(liveAttendanceStatus(session, new Date('2026-12-14T08:00:00+09:00')), 'PENDING');
  assert.equal(liveAttendanceStatus(session, new Date('2026-12-14T10:40:00+09:00')), 'ABSENT');
  assert.equal(liveAttendanceStatus({ ...session, checked_in_at: '2026-12-14T09:05:00+09:00' }, new Date('2026-12-14T10:40:00+09:00')), 'PRESENT');
});

test('종강 이후 반복 시간표를 오늘의 수업으로 다시 표시하지 않는다', () => {
  const courses = [{ offering_id: '1', delivery_type: 'OFFLINE', slots: [
    {slot_id:'1',weekday:1,start_time:'09:00:00',end_time:'10:00:00'}
  ] }];
  const sessions = [{ offering_id:'1',session_id:'1',session_date:'2026-12-21',starts_at:'2026-12-21T09:00:00+09:00',ends_at:'2026-12-21T10:00:00+09:00' }];
  assert.equal(buildTodayItems(sessions,courses,new Date(2026,11,28)).length,0);
});
