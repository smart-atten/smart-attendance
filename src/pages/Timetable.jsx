import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { DELIVERY_TYPE, WEEKDAY, WEEKDAY_LABELS } from "../domain/timetable.js";
import { layoutDay, timetableRange } from "../domain/timetableScale.js";
import AttendanceDetail from "../components/attendance/AttendanceDetail.jsx";

const weekdays = [
  WEEKDAY.MONDAY,
  WEEKDAY.TUESDAY,
  WEEKDAY.WEDNESDAY,
  WEEKDAY.THURSDAY,
  WEEKDAY.FRIDAY,
];

const courseColors = [
  { background: '#3674B5', text: '#ffffff' },
  { background: '#578FCA', text: '#111827' },
  { background: '#F5F0CD', text: '#111827' },
  { background: '#FADA7A', text: '#111827' },
];

function formatTime(time) {
  return time.slice(0, 5);
}

function courseLabel(course) {
  return `${course.course_name}-${course.section_code}`;
}

function StudentInfo({ student }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  const weekday = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', weekday: 'long' }).format(now);
  const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  const time = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(now);
  return (
    <div className="bg-white px-4 py-4 text-center">
      <p className="text-base font-bold text-gray-900">{student.display_name} [{student.student_no}] {weekday}</p>
      <p className="mt-1 text-sm text-gray-600">{date} ({time})</p>
    </div>
  );
}

function scheduleLabel(course) {
  if (course.slots.length === 0) {
    return course.delivery_type === DELIVERY_TYPE.CYBER
      ? "사이버 강의"
      : "등록된 시간이 없어요";
  }

  return course.slots
    .map(
      ({ weekday, start_time, end_time }) =>
        `${WEEKDAY_LABELS[weekday]} ${formatTime(start_time)}~${formatTime(end_time)}`,
    )
    .join(" / ");
}

function WeeklyTimetable({ courses, onSelect }) {
  const colorByCourse = new Map(
    courses.map((course, index) => [course.offering_id, courseColors[index % courseColors.length]]),
  );
  const blocks = courses.flatMap((course) =>
    course.slots.map((slot) => ({ course, slot })),
  );
  const days = [
    ...new Set([...weekdays, ...blocks.map(({ slot }) => slot.weekday)]),
  ].sort((a, b) => a - b);
  const { start, end } = timetableRange(blocks.map(({ slot }) => slot));
  const pixelsPerHour = 56;
  const height = ((end - start) / 60) * pixelsPerHour;
  const hours = Array.from({ length: (end - start) / 60 + 1 }, (_, index) => start + index * 60);
  const coursesWithoutSlots = courses.filter(
    (course) => course.slots.length === 0,
  );

  return (
    <div className="bg-white p-2 text-gray-800">
      <div className="overflow-hidden rounded-xl border border-gray-200">
          <div className="overflow-x-auto">
            <div
              className="grid"
              style={{
                gridTemplateColumns: `3rem repeat(${days.length}, minmax(3rem, 1fr))`,
              }}
            >
              <div className="border-b border-r border-gray-200">
                <div className="border-b border-gray-200 py-2 text-center text-xs text-gray-600">
                  시간
                </div>
                <div className="relative" style={{ height }}>
                  {hours.map((minutes) => (
                    <span key={minutes} className="absolute left-0 right-0 text-center text-[11px] text-gray-600"
                      style={{ top: ((minutes - start) / 60) * pixelsPerHour, transform: minutes === end ? 'translateY(-100%)' : 'none' }}>
                      {String(Math.floor(minutes / 60)).padStart(2, '0')}:00
                    </span>
                  ))}
                </div>
              </div>

              {days.map((day) => (
                <div
                  key={day}
                  className="min-w-0 border-r border-gray-200 last:border-r-0"
                >
                  <div className="border-b border-gray-200 py-2 text-center text-xs text-gray-600">
                    {WEEKDAY_LABELS[day]}
                  </div>
                  <div
                    className="relative"
                    style={{
                      height,
                      backgroundImage: 'repeating-linear-gradient(to bottom, transparent 0, transparent 55px, #e5e7eb 55px, #e5e7eb 56px)',
                    }}
                  >
                    {layoutDay(blocks.filter(({ slot }) => slot.weekday === day))
                      .map(({ course, slot, start: blockStart, end: blockEnd, lane, lanes }) => (
                        <button
                          type="button"
                          key={`${course.offering_id}-${slot.slot_id}`}
                          onClick={() => onSelect(course.offering_id, slot.slot_id)}
                          aria-label={`${courseLabel(course)} ${WEEKDAY_LABELS[slot.weekday]} ${formatTime(slot.start_time)} 출결 내역 보기`}
                          className="absolute overflow-auto break-words border border-white p-1 text-left text-[11px] leading-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-700"
                          style={{
                            backgroundColor: colorByCourse.get(course.offering_id).background,
                            color: colorByCourse.get(course.offering_id).text,
                            top: ((blockStart - start) / 60) * pixelsPerHour,
                            height: ((blockEnd - blockStart) / 60) * pixelsPerHour,
                            left: `${(lane / lanes) * 100}%`,
                            width: `${100 / lanes}%`,
                          }}
                        >
                          <span className="block font-bold">
                            {course.course_name}
                          </span>
                          {slot.room && (
                            <span className="mt-1 block">{slot.room}</span>
                          )}
                        </button>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

        {coursesWithoutSlots.length > 0 && (
          <ul className="divide-y divide-gray-200">
            {coursesWithoutSlots.map((course) => (
              <li
                key={course.offering_id}
                className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-3 text-xs text-gray-600"
              >
                <button type="button" onClick={() => onSelect(course.offering_id)} className="w-full text-left">
                  <span className="block break-words font-semibold">{courseLabel(course)}</span>
                  <span>{scheduleLabel(course)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default function Timetable({ courses = [], student, attendance = [], attendanceError = false, onRefresh }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedId = searchParams.get("course");
  const selectedCourse = courses.find(
    (course) => course.offering_id === selectedId,
  );

  function selectCourse(offeringId, slotId) {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("course", offeringId);
    nextParams.set("view", "attendance");
    if (slotId != null) nextParams.set("slot", slotId);
    else nextParams.delete("slot");
    setSearchParams(nextParams);
  }

  function showTimetable() {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("course");
    nextParams.delete("view");
    nextParams.delete("slot");
    setSearchParams(nextParams);
  }

  if (selectedCourse && searchParams.get("view") === "attendance") {
    return <AttendanceDetail course={selectedCourse} selectedSlotId={searchParams.get("slot")} records={attendance} hasError={attendanceError} onBack={showTimetable} onRefresh={onRefresh} />;
  }

  return (
    <section className="w-full min-w-0 bg-[#f3f5f9]">
      {student && <StudentInfo student={student} />}
      <WeeklyTimetable courses={courses} onSelect={selectCourse} />
      {courses.length === 0 && <p className="bg-white px-4 py-6 text-center text-sm text-gray-600">등록된 강의가 없어요.</p>}
    </section>
  );
}
