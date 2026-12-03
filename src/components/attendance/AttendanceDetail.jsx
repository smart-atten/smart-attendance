import backIcon from '../../assets/attendance/back.svg';
import refreshIcon from '../../assets/attendance/refresh.svg';
import { ATTENDANCE_STATUS_UI } from '../../domain/attendance.js';
import { WEEKDAY_LABELS } from '../../domain/timetable.js';
import { selectedScheduleSlots } from '../../domain/timetableSelection.js';

const statusLabels = { PENDING: '출석전', PRESENT: '출석', LATE: '지각', ABSENT: '결석' };

export default function AttendanceDetail({ course, selectedSlotId, records, hasError, onBack, onRefresh }) {
  const items = records.filter((record) => record.offering_id === course.offering_id);
  const count = (status) => items.filter((record) => record.status === status).length;
  const totals = [
    ['전체', items.length], ['출석', count('PRESENT')], ['결석', count('ABSENT')],
    ['중퇴', '—'], ['지각', count('LATE')], ['조퇴', '—'], ['휴강', '—'],
  ];
  const slots = selectedScheduleSlots(course.slots, selectedSlotId);

  return (
    <div className="bg-white text-[#111]">
      <div className="flex h-[46px] items-center justify-between bg-[#1a3589] px-3 text-white">
        <button type="button" onClick={onBack} className="flex items-center gap-2 text-sm">
          <img src={backIcon} alt="" /> 이전
        </button>
        <h2 className="text-base font-medium">출결조회 상세</h2>
        <button type="button" onClick={onRefresh} aria-label="출결 내역 새로고침">
          <img src={refreshIcon} alt="" />
        </button>
      </div>
      <div className="border-b border-[#58a6d3] px-3 py-4 text-sm font-semibold">
        <div className="flex justify-between gap-2"><span className="min-w-0 break-words">{course.course_name}-{course.section_code}</span><span>{course.instructor_name}</span></div>
        {slots.length > 0 ? slots.map((slot) => (
          <div key={slot.slot_id} className="mt-3 flex justify-between gap-2">
            <span className="min-w-0 break-words">{slot.room || '강의실 미등록'}</span>
            <span className="shrink-0">{WEEKDAY_LABELS[slot.weekday]} {slot.start_time.slice(0, 5)}~{slot.end_time.slice(0, 5)}</span>
          </div>
        )) : <p className="mt-3 text-xs font-normal text-gray-600">등록된 수업 시간이 없습니다.</p>}
      </div>
      {hasError ? (
        <p role="alert" className="px-4 py-8 text-center text-sm text-gray-600">출결 내역을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.</p>
      ) : (
        <>
          <div className="grid grid-cols-7 gap-1 px-2 py-3 text-center text-xs font-semibold">
            {totals.map(([label, value]) => <div key={label}><p>{label}</p><p className="mt-2">{value}</p></div>)}
          </div>
          <div className="grid grid-cols-[0.6fr_1.3fr_1fr_0.8fr_1fr] bg-[#1a3589] px-2 py-1 text-center text-xs text-white">
            <span>주차</span><span>일자</span><span>시간</span><span>출결</span><span>이의신청</span>
          </div>
          {items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-gray-600">등록된 출결 내역이 없습니다.</p>
          ) : (
            <ul className="divide-y divide-gray-100 px-2">
              {items.map((record) => (
                <li key={record.session_id} className="grid grid-cols-[0.6fr_1.3fr_1fr_0.8fr_1fr] items-center py-3 text-center text-xs">
                  <span>{record.week_no}주</span><span>{record.session_date || '—'}</span>
                  <span>{record.checked_in_at?.slice(11, 19) || '—'}</span>
                  <span className={ATTENDANCE_STATUS_UI[record.status]?.badgeClass || 'text-gray-600'}>{statusLabels[record.status] || '미확인'}</span><span>—</span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
