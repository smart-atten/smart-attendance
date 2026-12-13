import { useEffect, useMemo, useState } from 'react';
import * as api from '../api/apiClient.js';
import { useAuth } from '../auth/useAuth.js';
import { ATTENDANCE_STATUS, ATTENDANCE_STATUS_UI } from '../domain/attendance.js';
import { loadStudentAttendance, loadStudentTimetable } from '../domain/timetableRequests.js';
import { academicWeek, canCheckAttendance, liveAttendanceStatus, buildTodayItems, currentTerm, toDateKey, toHHMM, timeOf } from '../domain/todaySchedule.js';

const WEEKDAY_NAMES = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];

// 이름 가운데 글자 마스킹 (예: 유다연 -> 유 * 연)
function maskDisplayName(name) {
  if (!name) return '';
  if (name.length === 2) return `${name[0]} *`;
  if (name.length >= 3) return `${name[0]} * ${name[name.length - 1]}`;
  return name;
}

const pad = (n) => String(n).padStart(2, '0');
async function loadDashboard(session, today) {
  const { year, term } = currentTerm(today);
  const [attendance, timetable, checks] = await Promise.allSettled([
    loadStudentAttendance(session, api),
    loadStudentTimetable(session, year, term, api),
    session.accessToken ? api.getMyAttendanceChecks(session.accessToken) : Promise.resolve([]),
  ]);
  if (attendance.status === 'rejected') throw attendance.reason;
  return {
    sessions: attendance.value,
    courses: timetable.status === 'fulfilled' ? timetable.value : [],
    checks: checks.status === 'fulfilled' ? toCheckMap(checks.value) : {},
  };
}

// 서버의 중간·퇴실·인증출석 기록 → { [session_id]: { mid, exit, auth } }
const CHECK_KEY_BY_TYPE = { MID: 'mid', EXIT: 'exit', AUTH: 'auth' };
function toCheckMap(rows) {
  const map = {};
  for (const row of rows ?? []) {
    const key = CHECK_KEY_BY_TYPE[row.type];
    if (!key) continue;
    const sessionId = String(row.sessionId ?? row.session_id);
    map[sessionId] = { ...map[sessionId], [key]: true };
  }
  return map;
}

const TOTAL_WEEKS = 15;

// 시작 10분 후부터 지각 (서버 TimetableService.attendanceStatus와 같은 기준)
const LATE_AFTER_MS = 10 * 60 * 1000;
const lateFrom = (session) => new Date(new Date(session.starts_at).getTime() + LATE_AFTER_MS);

// 목록 오른쪽 상태 아이콘: 출석전 회색 ✅ / 출석 초록 ✅ / 지각 노란 ✅ / 결석 빨간 ❌
const STATUS_ICON = {
  [ATTENDANCE_STATUS.PENDING]: { mark: 'check', box: 'bg-gray-300' },
  [ATTENDANCE_STATUS.PRESENT]: { mark: 'check', box: 'bg-[#16a34a]' },
  [ATTENDANCE_STATUS.LATE]: { mark: 'check', box: 'bg-[#eab308]' },
  [ATTENDANCE_STATUS.ABSENT]: { mark: 'cross', box: 'bg-[#dc2626]' },
};

function StatusIcon({ status }) {
  const icon = STATUS_ICON[status ?? ATTENDANCE_STATUS.PENDING];
  return (
    <span
      className={`inline-flex items-center justify-center w-5 h-5 rounded ${icon.box} text-white`}
      title={ATTENDANCE_STATUS_UI[status ?? ATTENDANCE_STATUS.PENDING].label}
    >
      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
        <path d={icon.mark === 'check' ? 'M5 13l4 4L19 7' : 'M6 18L18 6M6 6l12 12'} />
      </svg>
    </span>
  );
}

// 펼침 패널 버튼: 기본 회색, 출석체크·인증출석 성공 시 초록, 중간·퇴실체크 시 빨강
// 인증출석은 지각·결석한 회차의 인증 요청을 서버에 기록합니다(출결 상태는 바뀌지 않음).
const CHECK_BUTTONS = [
  { key: 'attend', label: '출석체크', color: 'green' },
  { key: 'mid', label: '중간체크', color: 'red', type: 'MID' },
  { key: 'exit', label: '퇴실체크', color: 'red', type: 'EXIT' },
  { key: 'auth', label: '인증출석', color: 'green', type: 'AUTH' },
];

const CHECK_STYLE = {
  gray: { box: 'bg-white border-gray-300 text-gray-300', label: 'text-white' },
  green: { box: 'bg-[#16a34a] border-[#16a34a] text-white', label: 'text-[#166534]' },
  red: { box: 'bg-[#dc2626] border-[#dc2626] text-white', label: 'text-[#991b1b]' },
};

function CheckPanel({ item, marks, checking, onCheck, now }) {
  const { session } = item;
  return (
    <div className="border-t border-gray-300">
      <div className="bg-[#555555] text-white px-4 py-1.5 text-[12px] font-bold flex items-center gap-6">
        <span>출석 : {session ? `${timeOf(session.starts_at)} ~ ${timeOf(lateFrom(session))}` : '-'}</span>
        <span>지각 : {session ? `${timeOf(lateFrom(session))} ~ ${timeOf(session.checkin_close_at)}` : '-'}</span>
      </div>
      <div className="bg-[#cccccc] px-3 py-4 grid grid-cols-4 gap-2 text-center">
        {CHECK_BUTTONS.map((btn) => {
          const style = CHECK_STYLE[marks[btn.key] ? btn.color : 'gray'];
          return (
            <button
              key={btn.key}
              type="button"
              // 출석체크는 시간이 아니어도 누를 수 있게 두고, 누르면 이유를 안내합니다.
              disabled={checking || (btn.key === 'attend' ? Boolean(marks.attend) : !canCheckAttendance(session, btn.key, marks, now))}
              onClick={() => onCheck(item, btn)}
              className="flex flex-col items-center justify-center gap-1.5 py-1 group disabled:opacity-60"
            >
              <span className={`w-8 h-8 rounded border-2 flex items-center justify-center shadow-sm transition-transform group-active:scale-95 ${style.box}`}>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M5 13l4 4L19 7" />
                </svg>
              </span>
              <span className={`text-[13px] font-bold tracking-tight ${style.label}`}>{btn.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function Home() {
  const { user, session: auth, handleApiError } = useAuth();

  // 현재 날짜/시간 (1초 단위 갱신)
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const todayKey = toDateKey(now);
  const [data, setData] = useState({ state: 'loading', sessions: [], courses: [], checks: {} });
  const [expandedKey, setExpandedKey] = useState(null);
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState(null);

  // 진입 즉시(팝업·과목 선택 없이) 오늘 강의와 출결 상태를 불러옵니다. 날짜가 바뀌면 다시 조회합니다.
  useEffect(() => {
    let active = true;
    loadDashboard(auth, new Date(`${todayKey}T00:00:00`))
      .then((loaded) => active && setData({ state: 'ready', ...loaded }))
      .catch((error) => {
        if (!active) return;
        handleApiError(error);
        setData({ state: 'error', sessions: [], courses: [], checks: {} });
      });
    return () => {
      active = false;
    };
  }, [auth, todayKey, handleApiError]);

  const items = useMemo(
    () => buildTodayItems(data.sessions, data.courses, new Date(`${todayKey}T00:00:00`)),
    [data.sessions, data.courses, todayKey],
  );

  const weekNo = useMemo(
    () => academicWeek(data.sessions, data.courses, new Date(todayKey + 'T00:00:00')),
    [data.sessions, data.courses, todayKey],
  );

  const marksOf = (item) => {
    const { session } = item;
    if (!session) return {};
    const attended =
      Boolean(session.checked_in_at) ||
      session.status === ATTENDANCE_STATUS.PRESENT ||
      session.status === ATTENDANCE_STATUS.LATE;
    return { ...data.checks[session.session_id], attend: attended };
  };

  const handleCheck = async (item, btn) => {
      setMessage(null);
      const { session } = item;
      if (!session) return setMessage({ key: item.key, text: '출석 회차가 등록되지 않은 강의입니다.' });
      if (!canCheckAttendance(session, btn.key, marksOf(item), new Date())) {
        if (btn.key === 'attend' && !marksOf(item).attend) setMessage({ key: item.key, text: '출석 가능 시간이 아닙니다.' });
        return;
      }
      if (!auth?.accessToken) return setMessage({ key: item.key, text: '로그인 정보를 확인해 주세요.' });

      setChecking(true);
      try {
        if (btn.key === 'attend') {
          const result = await api.checkIn(auth.accessToken, session.session_id);
          setData((prev) => ({
            ...prev,
            sessions: prev.sessions.map((s) =>
              s.session_id === session.session_id ? { ...s, status: result.status, checked_in_at: result.checkedAt } : s,
            ),
          }));
          setMessage({ key: item.key, ok: true, text: result.status === ATTENDANCE_STATUS.LATE ? '지각으로 처리되었습니다.' : '출석되었습니다.' });
        } else {
          await api.recordAttendanceCheck(auth.accessToken, session.session_id, btn.type);
          setData((prev) => ({
            ...prev,
            checks: { ...prev.checks, [session.session_id]: { ...prev.checks[session.session_id], [btn.key]: true } },
          }));
          setMessage({ key: item.key, ok: true, text: `${btn.label}${btn.key === 'auth' ? ' 요청을 보냈습니다.' : '를 했습니다.'}` });
        }
      } catch (error) {
        handleApiError(error);
        setMessage({ key: item.key, text: error.message || `${btn.label}에 실패했습니다.` });
      } finally {
        setChecking(false);
      }
  };

  return (
    <div className="min-h-full bg-[#e9ecef] flex flex-col font-sans select-none">
      {/* 1. 사용자 정보 & 실시간 날짜/주차 */}
      <section className="bg-white py-5 px-4 text-center border-b border-gray-200">
        <h2 className="text-[19px] font-extrabold text-gray-900 tracking-tight">
          {maskDisplayName(user?.display_name)} [{user?.student_no}] {WEEKDAY_NAMES[now.getDay()]}
        </h2>
        <p className="text-[14px] text-gray-600 font-medium mt-1.5">
          {todayKey} ({toHHMM(now)}:{pad(now.getSeconds())}) {weekNo ? `${weekNo}주차/${TOTAL_WEEKS}주` : ''}
        </p>
      </section>

      {/* 2. 강의시간표 구분 바 */}
      <div className="bg-[#0b338f] text-white text-center py-2.5 text-[14px] font-bold tracking-tight shadow-sm">
        강의시간표 ({todayKey})
      </div>

      {/* 3. 오늘의 강의 목록 (불러오는 중·오류·강의 없음은 공백) */}
      <div className="flex-1 divide-y divide-gray-200">
        {data.state === 'ready' &&
          items.map((item) => {
            const isExpanded = expandedKey === item.key;
            return (
              <div key={item.key} className="bg-white">
                <button
                  type="button"
                  onClick={() => setExpandedKey((prev) => (prev === item.key ? null : item.key))}
                  aria-expanded={isExpanded}
                  className="w-full text-left px-4 py-4 flex justify-between items-start active:bg-gray-50 transition"
                >
                  <div className="space-y-1 min-w-0">
                    <h3 className="text-[17px] font-extrabold text-gray-900 leading-snug">{item.course_name}</h3>
                    <p className="text-[13px] text-gray-600 font-medium">{item.course?.instructor_name ?? ''}</p>
                    <p className="text-[13px] text-gray-600">
                      {item.room ?? ''}
                      {item.course?.course_code && ` (${item.course.course_code})`}
                    </p>
                  </div>
                  <div className="flex flex-col items-end space-y-1.5 shrink-0">
                    <span className="text-[13px] font-bold text-[#b91c1c]">일반강의</span>
                    <div className="h-5 flex items-center">{item.session && <StatusIcon status={liveAttendanceStatus(item.session, now)} />}</div>
                    <span className="text-[14px] font-bold text-gray-900 tracking-tight">
                      {item.start}~{item.end}
                    </span>
                  </div>
                </button>

                {isExpanded && (
                  <>
                    <CheckPanel item={item} marks={marksOf(item)} checking={checking} onCheck={handleCheck} now={now} />
                    {message?.key === item.key && (
                      <p role={message.ok ? 'status' : 'alert'} className={`bg-[#cccccc] ${message.ok ? 'text-[#166534]' : 'text-[#991b1b]'} text-[12px] font-bold text-center pb-3 -mt-1`}>
                        {message.text}
                      </p>
                    )}
                  </>
                )}
              </div>
            );
          })}
      </div>
    </div>
  );
}
