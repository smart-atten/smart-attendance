import test from 'node:test';
import assert from 'node:assert/strict';
import { selectedScheduleSlots } from '../src/domain/timetableSelection.js';

test('선택한 강의 칸의 시간과 강의실만 표시한다', () => {
  const slots = [{ slot_id: '1', room: '101' }, { slot_id: '2', room: '202' }];
  assert.deepEqual(selectedScheduleSlots(slots, '2'), [slots[1]]);
  assert.deepEqual(selectedScheduleSlots(slots, null), slots);
  assert.deepEqual(selectedScheduleSlots(slots, 'unknown'), slots);
  assert.deepEqual(selectedScheduleSlots([], null), []);
});
