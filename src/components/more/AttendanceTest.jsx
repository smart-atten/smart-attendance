import { useEffect, useMemo, useState } from 'react';
import * as api from '../../api/apiClient.js';
import { useAuth } from '../../auth/useAuth.js';
import { scanNearbyDevices, BLUETOOTH_ERROR } from '../../domain/bluetooth.js';
import { maskName } from '../../domain/settings.js';
import { loadStudentTimetable } from '../../domain/timetableRequests.js';
import { currentTerm, toDateKey, toHHMM } from '../../domain/todaySchedule.js';
import SubPageHeader from '../settings/SubPageHeader.jsx';

const WEEKDAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'];
const SCAN_MS = 5000;

/** 시간표를 (강좌, 시간 슬롯) 단위 목록으로 펼칩니다. weekday가 주어지면 그 요일만 남깁니다. */
function toSlotItems(courses, weekday) {
  return courses
    .flatMap((course) =>
      course.slots
        .filter((slot) => weekday == null || slot.weekday === weekday)
        .map((slot) => ({ key: `${course.offering_id}-${slot.slot_id}`, course, slot })),
    )
    .sort((a, b) => a.slot.weekday - b.slot.weekday || (a.slot.start_time ?? '').localeCompare(b.slot.start_time ?? ''));
}

const hhmm = (time) => time?.slice(0, 5) ?? '';

const TIPS = [
  '주위에 출결 단말기가 있는지 확인하세요.',
  '출결 단말기에 가까이 다가가 보세요.',
  '블루투스 기능이 켜져 있는지 확인해 주세요.',
  '기기를 다시 시작한 뒤 재시도해 보세요.',
];

function ResultView({ item, state, devices, error, onRetry, onBack }) {
  const success = state === 'done' && devices.length > 0;
  return (
    <div className="min-h-full bg-white">
      <SubPageHeader title="출결 테스트" onBack={onBack} />
      <div className="px-6 py-6">
        <div className="rounded-xl bg-gray-50 px-4 py-3 text-[13px]">
          <p className="font-semibold text-gray-900">{item.course.course_name}-{item.course.section_code}</p>
          <p className="text-gray-500 mt-0.5">
            {item.slot.room ?? '강의실 미정'} · {WEEKDAY_NAMES[item.slot.weekday % 7]} {hhmm(item.slot.start_time)}~{hhmm(item.slot.end_time)}
          </p>
        </div>

        {state === 'scanning' ? (
          <div className="py-16 text-center" role="status">
            <span className="mx-auto block w-12 h-12 rounded-full border-4 border-blue-100 border-t-[#0B42A4] animate-spin" />
            <p className="mt-4 text-[14px] text-gray-700">출결 단말기 신호를 찾는 중입니다…</p>
            <p className="mt-1 text-[12px] text-gray-400">최대 {SCAN_MS / 1000}초 정도 걸립니다.</p>
          </div>
        ) : success ? (
          <div className="py-10 text-center">
            <span className="mx-auto w-16 h-16 rounded-full bg-green-50 text-green-600 flex items-center justify-center">
              <svg className="w-9 h-9" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 13l4 4L19 7" />
              </svg>
            </span>
            <p className="mt-4 text-[15px] font-semibold text-green-700">블루투스 신호 {devices.length}개를 감지했습니다.</p>
            <p className="mt-1 text-[12px] text-gray-500">가장 강한 신호: {devices[0].name} ({devices[0].rssi} dBm)</p>
            <p className="mt-3 text-[11px] text-gray-400">실제 출석 인정 여부는 강의실 단말기 정보가 서버에 등록된 뒤 확인할 수 있습니다.</p>
          </div>
        ) : (
          <div className="py-8 text-center">
            <span className="mx-auto w-16 h-16 rounded-full bg-red-50 text-red-500 flex items-center justify-center">
              <svg className="w-9 h-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </span>
            <p className="mt-4 text-[14px] font-medium text-red-700">
              {error?.code === BLUETOOTH_ERROR.UNSUPPORTED ? '이 브라우저에서는 출결 비콘을 검색할 수 없습니다.' : error ? error.message : '출결 비콘 정보가 존재하지 않습니다.'}
            </p>
            {error?.code === BLUETOOTH_ERROR.UNSUPPORTED && (
              <p className="mt-1 text-[12px] text-gray-500">비콘 인증은 블루투스 검색을 지원하는 앱·브라우저에서만 동작합니다.</p>
            )}
            <div className="mt-6 rounded-lg border border-gray-200 px-4 py-3 text-left text-[12px] text-gray-600 leading-relaxed">
              <p className="font-medium text-gray-800">[오랜 시간 동안 검색되지 않을 때]</p>
              <ol className="mt-1 list-decimal pl-4 space-y-0.5">
                {TIPS.map((tip) => <li key={tip}>{tip}</li>)}
              </ol>
            </div>
            <button type="button" onClick={onRetry} className="mt-5 h-11 w-full rounded-lg bg-[#0B338F] text-white text-[14px] font-medium">
              다시 테스트
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// SCR-010 출결 테스트: 강좌를 고르면 주변 출결 단말기(비콘) 신호를 검색합니다. 실제 출석 처리는 하지 않습니다.
export default function AttendanceTest({ onBack }) {
  const { user, session, handleApiError } = useAuth();
  const [now, setNow] = useState(() => new Date());
  const [timetable, setTimetable] = useState({ state: 'loading', courses: [] });
  const [showAll, setShowAll] = useState(false);
  const [selected, setSelected] = useState(null);
  const [scan, setScan] = useState({ state: 'idle', devices: [], error: null });

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const todayKey = toDateKey(now);
  useEffect(() => {
    if (!session) return;
    let active = true;
    const { year, term } = currentTerm(new Date(`${todayKey}T00:00:00`));
    loadStudentTimetable(session, year, term, api)
      .then((courses) => active && setTimetable({ state: 'ready', courses }))
      .catch((error) => {
        if (!active) return;
        handleApiError(error);
        setTimetable({ state: 'error', courses: [] });
      });
    return () => {
      active = false;
    };
  }, [session, todayKey, handleApiError]);

  const weekday = now.getDay() === 0 ? 7 : now.getDay();
  const todayItems = useMemo(() => toSlotItems(timetable.courses, weekday), [timetable.courses, weekday]);
  const allItems = useMemo(() => toSlotItems(timetable.courses), [timetable.courses]);
  const items = showAll || todayItems.length === 0 ? allItems : todayItems;

  const runTest = async (item) => {
    setSelected(item);
    setScan({ state: 'scanning', devices: [], error: null });
    try {
      const devices = await scanNearbyDevices(SCAN_MS);
      setScan({ state: 'done', devices, error: null });
    } catch (error) {
      setScan({ state: 'done', devices: [], error });
    }
  };

  if (selected) {
    return (
      <ResultView
        item={selected}
        state={scan.state}
        devices={scan.devices}
        error={scan.error}
        onRetry={() => runTest(selected)}
        onBack={() => setSelected(null)}
      />
    );
  }

  return (
    <div className="min-h-full bg-[#F3F4F8] pb-8">
      <SubPageHeader title="출결 테스트" onBack={onBack} />

      <section className="mx-4 mt-4 bg-white rounded-xl border border-gray-200 px-4 py-3.5">
        <div className="flex items-center justify-between">
          <p className="text-[15px] font-semibold text-gray-900">
            {maskName(user?.display_name ?? '')} <span className="text-[12px] font-normal text-gray-500">[{user?.student_no}]</span>
          </p>
          <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] text-[#0B42A4]">{WEEKDAY_NAMES[now.getDay()]}요일 강의</span>
        </div>
        <p className="mt-1 text-[12px] text-gray-500">
          {todayKey} ({toHHMM(now)}:{String(now.getSeconds()).padStart(2, '0')})
        </p>
      </section>

      <p className="mx-4 mt-3 rounded-lg bg-blue-50 px-3 py-2 text-[12px] text-gray-600">
        강의실 비콘 반경 안에서 강좌를 누르면 출결 단말기 신호를 검색합니다. 테스트는 출석으로 기록되지 않습니다.
      </p>

      <div className="mt-4 bg-[#0B338F] text-white text-[12px] font-medium text-center py-1.5">테스트 대상 강좌 선택</div>

      {timetable.state === 'loading' && <p className="p-6 text-center text-sm text-gray-500" role="status">시간표를 불러오는 중입니다.</p>}
      {timetable.state === 'error' && <p className="p-6 text-center text-sm text-red-600" role="alert">시간표를 불러오지 못했습니다.</p>}
      {timetable.state === 'ready' && (
        <>
          {todayItems.length === 0 && allItems.length > 0 && (
            <p className="px-4 pt-3 text-[12px] text-gray-500">오늘은 수업이 없어 이번 학기 전체 강좌를 표시합니다.</p>
          )}
          {items.length === 0 ? (
            <p className="p-6 text-center text-sm text-gray-500">이번 학기 수강 강좌가 없습니다.</p>
          ) : (
            <ul className="bg-white divide-y divide-gray-100 border-b border-gray-200">
              {items.map((item) => (
                <li key={item.key}>
                  <button type="button" onClick={() => runTest(item)} className="w-full px-4 py-3 flex justify-between gap-3 text-left hover:bg-gray-50">
                    <span className="min-w-0">
                      <span className="block truncate text-[14px] font-semibold text-gray-900">{item.course.course_name}-{item.course.section_code}</span>
                      <span className="block text-[12px] text-gray-500">{item.slot.room ?? '강의실 미정'}</span>
                    </span>
                    <span className="text-right shrink-0">
                      <span className="block text-[12px] text-gray-600">{item.course.instructor_name ?? ''}</span>
                      <span className="block text-[12px] text-gray-500">
                        {(showAll || todayItems.length === 0) && `${WEEKDAY_NAMES[item.slot.weekday % 7]} `}
                        {hhmm(item.slot.start_time)}~{hhmm(item.slot.end_time)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {todayItems.length > 0 && (
            <button type="button" onClick={() => setShowAll((value) => !value)} className="mx-auto mt-3 block text-[12px] text-[#0B42A4] underline">
              {showAll ? '오늘 강좌만 보기' : '이번 학기 전체 강좌 보기'}
            </button>
          )}
        </>
      )}
    </div>
  );
}
