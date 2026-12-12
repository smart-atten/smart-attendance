SET NAMES utf8mb4;

INSERT INTO class_sessions (offering_id, session_date, session_no, week_no, starts_at, ends_at, checkin_open_at, checkin_close_at)
SELECT o.offering_id, DATE_ADD('2026-09-07', INTERVAL (s.weekday - 1 + 7 * (weeks.week_no - 1)) DAY),
       1, weeks.week_no,
       TIMESTAMP(DATE_ADD('2026-09-07', INTERVAL (s.weekday - 1 + 7 * (weeks.week_no - 1)) DAY), s.start_time),
       TIMESTAMP(DATE_ADD('2026-09-07', INTERVAL (s.weekday - 1 + 7 * (weeks.week_no - 1)) DAY), s.end_time),
       TIMESTAMP(DATE_ADD('2026-09-07', INTERVAL (s.weekday - 1 + 7 * (weeks.week_no - 1)) DAY), s.start_time) - INTERVAL 10 MINUTE,
       TIMESTAMP(DATE_ADD('2026-09-07', INTERVAL (s.weekday - 1 + 7 * (weeks.week_no - 1)) DAY), s.end_time)
FROM course_offerings o
JOIN schedule_slots s ON s.offering_id = o.offering_id
JOIN (SELECT 1 AS week_no UNION ALL SELECT 2 UNION ALL SELECT 3) weeks
WHERE o.academic_year = 2026 AND o.term_code = '2'
  AND EXISTS (SELECT 1 FROM enrollments e JOIN users u ON u.user_id = e.user_id
              WHERE e.offering_id = o.offering_id AND u.student_no IN ('20232656','20221149','20222267','20221883'))
  AND s.slot_id = (SELECT MIN(first_slot.slot_id) FROM schedule_slots first_slot WHERE first_slot.offering_id = o.offering_id)
  AND NOT EXISTS (SELECT 1 FROM class_sessions existing
                  WHERE existing.offering_id = o.offering_id AND existing.session_no = 1
                    AND existing.session_date = DATE_ADD('2026-09-07', INTERVAL (s.weekday - 1 + 7 * (weeks.week_no - 1)) DAY));

INSERT INTO attendance_records (enrollment_id, session_id, status)
SELECT e.enrollment_id, cs.session_id,
       CASE MOD(CAST(RIGHT(u.student_no, 1) AS UNSIGNED) + cs.week_no, 3)
         WHEN 0 THEN 'PRESENT' WHEN 1 THEN 'LATE' ELSE 'ABSENT' END
FROM enrollments e
JOIN users u ON u.user_id = e.user_id
JOIN course_offerings o ON o.offering_id = e.offering_id
JOIN class_sessions cs ON cs.offering_id = e.offering_id
JOIN schedule_slots s ON s.offering_id = o.offering_id
WHERE u.student_no IN ('20232656','20221149','20222267','20221883')
  AND o.academic_year = 2026 AND o.term_code = '2' AND cs.session_no = 1
  AND cs.week_no BETWEEN 1 AND 3
  AND s.slot_id = (SELECT MIN(first_slot.slot_id) FROM schedule_slots first_slot WHERE first_slot.offering_id = o.offering_id)
  AND cs.session_date = DATE_ADD('2026-09-07', INTERVAL (s.weekday - 1 + 7 * (cs.week_no - 1)) DAY)
  AND NOT EXISTS (SELECT 1 FROM attendance_records existing WHERE existing.enrollment_id = e.enrollment_id AND existing.session_id = cs.session_id);
