import { Link, useLocation } from 'react-router-dom';
import SubPageHeader from '../settings/SubPageHeader.jsx';
import { ATTENDANCE_STATUS_UI } from '../../domain/attendance.js';
import { WEEKDAY_LABELS } from '../../domain/timetable.js';
import { selectedScheduleSlots } from '../../domain/timetableSelection.js';

const statusLabels = { PENDING: '출석전', PRESENT: '출석', LATE: '지각', ABSENT: '결석' };

export default function AttendanceDetail({ course, selectedSlotId, records, inquiries = [], inquiriesError = false, hasError, isRefreshing = false, refreshMessage = '', onBack, onRefresh }) {
  const location = useLocation();
  // 진행 전 회차는 조회 목록과 전체 집계에서 제외합니다. 원본 출결 데이터는 유지합니다.
  const items = records.filter((record) => record.offering_id === course.offering_id && record.status !== 'PENDING');
  const count = (status) => items.filter((record) => record.status === status).length;
  const totals = [
    ['전체', items.length], ['출석', count('PRESENT')], ['결석', count('ABSENT')],
    ['중퇴', '—'], ['지각', count('LATE')], ['조퇴', '—'], ['휴강', '—'],
  ];
  const slots = selectedScheduleSlots(course.slots, selectedSlotId);

  return (
    <div className="bg-white text-[#111]">
      <SubPageHeader
        title="출결조회 상세"
        onBack={onBack}
        right={
          <button type="button" onClick={onRefresh} aria-label="출결 내역 새로고침" disabled={isRefreshing}
            aria-busy={isRefreshing} className="p-1.5 text-white/90 hover:text-white disabled:opacity-50">
            <svg className={isRefreshing ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} fill="none" stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20 7v5h-5M4 17v-5h5" />
              <path d="M6.1 7a7 7 0 0111.6-1L20 9M4 15l2.3 3A7 7 0 0017.9 17" />
            </svg>
          </button>
        }
      />
      {!isRefreshing && refreshMessage && (
        <p role="status" aria-live="polite"
          className="pointer-events-none fixed bottom-6 left-1/2 z-[60] max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-xl bg-gray-900/90 px-4 py-3 text-center text-sm text-white shadow-lg">
          {refreshMessage}
        </p>
      )}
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
              {items.map((record) => {
                const inquiry = inquiries.find((post) => String(post.relatedSessionId) === String(record.session_id));
                return (
                <li key={record.session_id} className="grid grid-cols-[0.6fr_1.3fr_1fr_0.8fr_1fr] items-center py-3 text-center text-xs">
                  <span>{record.week_no}주</span><span>{record.session_date || '—'}</span>
                  <span>{record.checked_in_at?.slice(11, 19) || '—'}</span>
                  <span className={ATTENDANCE_STATUS_UI[record.status]?.badgeClass || 'text-gray-600'}>{statusLabels[record.status] || '미확인'}</span>
                  {inquiriesError ? (
                    <button type="button" onClick={onRefresh} className="text-blue-800 underline">
                      접수 확인 재시도
                    </button>
                  ) : inquiry ? (
                    <Link to="/qna?view=mine" className="mx-1 rounded bg-blue-50 px-1 py-2 font-semibold text-blue-800">
                      {inquiry.answerBody?.trim() ? '답변 완료' : '답변 대기'}
                    </Link>
                  ) : <Link
                    to="/qna?view=write"
                    state={{
                      returnTo: location.pathname + location.search,
                      inquiryDraft: {
                        category: '이의신청',
                        relatedSessionId: record.session_id,
                        title: ('[이의신청] ' + course.course_name + ' ' + record.session_date).slice(0, 100),
                        body: [
                          '과목: ' + course.course_name + '-' + course.section_code,
                          '수업 날짜: ' + record.session_date + ' (' + record.week_no + '주차)',
                          '수업 시간: ' + (record.starts_at?.slice(11, 16) || '미등록') + '~' + (record.ends_at?.slice(11, 16) || '미등록'),
                          '현재 출결: ' + (statusLabels[record.status] || '미확인'),
                          '수업 회차 ID: ' + record.session_id,
                          '',
                          '신청 사유: ',
                        ].join('\n'),
                      },
                    }}
                    aria-label={record.session_date + ' ' + course.course_name + ' 이의신청'}
                    className="mx-1 rounded border border-blue-700 px-1 py-2 font-semibold text-blue-800 hover:bg-blue-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-700"
                  >
                    신청
                  </Link>}
                </li>
              );
              })}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
