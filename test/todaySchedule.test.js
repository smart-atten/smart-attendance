import test from 'node:test';
import assert from 'node:assert/strict';
import { buildTodayItems, currentTerm } from '../src/domain/todaySchedule.js';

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
