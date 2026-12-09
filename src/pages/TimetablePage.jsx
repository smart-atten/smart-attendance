import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import * as api from "../api/apiClient.js";
import { useAuth } from "../auth/useAuth.js";
import { loadStudentTimetable, loadStudentAttendance } from "../domain/timetableRequests.js";
import Timetable from "./Timetable.jsx";
import { currentTerm } from "../domain/todaySchedule.js";

export default function TimetablePage() {
  const { session, user, handleApiError } = useAuth();
  const [result, setResult] = useState({ state: "loading", courses: [], attendance: [] });
  const [attempt, setAttempt] = useState(0);
  // 상단 학기 선택 버튼(?year=2025&term=1)으로 고른 학기, 없으면 현재 학기
  const [searchParams] = useSearchParams();
  const [fallbackTerm] = useState(() => currentTerm(new Date()));
  const year = Number(searchParams.get("year")) || fallbackTerm.year;
  const term = searchParams.get("term") || fallbackTerm.term;

  useEffect(() => {
    if (!session || !user) return;
    let active = true;
    Promise.allSettled([
      loadStudentTimetable(session, year, term, api),
      loadStudentAttendance(session, api),
    ])
      .then(([timetable, attendance]) => {
        if (!active) return;
        if (timetable.status === "rejected") {
          handleApiError(timetable.reason);
          setResult({ state: "error", session });
          return;
        }
        if (attendance.status === "rejected") handleApiError(attendance.reason);
        setResult({
          state: "ready", session, courses: timetable.value,
          attendance: attendance.status === "fulfilled" ? attendance.value : [],
          attendanceError: attendance.status === "rejected",
        });
      })
    return () => { active = false; };
  }, [attempt, session, user, handleApiError, year, term]);

  if (!session || !user || result.state === "loading" || result.session !== session) {
    return <p className="p-6" role="status">시간표를 불러오는 중입니다.</p>;
  }
  if (result.state === "error") {
    return (
      <div className="p-6" role="alert">
        <p>시간표를 불러오지 못했습니다. 개발 서버와 데이터베이스를 확인해 주세요.</p>
        <button className="mt-3 rounded bg-blue-700 px-4 py-2 text-white" onClick={() => {
          setResult({ state: "loading", courses: [] });
          setAttempt((value) => value + 1);
        }}>다시 시도</button>
      </div>
    );
  }
  return <Timetable courses={result.courses} student={user} attendance={result.attendance} attendanceError={result.attendanceError} onRefresh={() => setAttempt((value) => value + 1)} />;
}
