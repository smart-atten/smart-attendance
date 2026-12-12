INSERT INTO attendance_events (attendance_id, actor_user_id, event_type, outcome, new_status, occurred_at)
SELECT a.attendance_id, u.user_id, 'CHECKIN_ATTEMPT', 'SUCCESS', a.status,
       CASE a.status WHEN 'PRESENT' THEN s.starts_at + INTERVAL 5 MINUTE ELSE s.starts_at + INTERVAL 15 MINUTE END
FROM attendance_records a
JOIN enrollments e ON e.enrollment_id = a.enrollment_id
JOIN users u ON u.user_id = e.user_id
JOIN class_sessions s ON s.session_id = a.session_id AND s.offering_id = e.offering_id
JOIN course_offerings o ON o.offering_id = e.offering_id
WHERE u.student_no IN ('20232656','20221149','20222267','20221883')
  AND o.academic_year = 2026 AND o.term_code = '2'
  AND s.session_date BETWEEN '2026-09-07' AND '2026-09-27'
  AND a.status IN ('PRESENT','LATE')
  AND NOT EXISTS (SELECT 1 FROM attendance_events existing
                  WHERE existing.attendance_id = a.attendance_id
                    AND existing.event_type = 'CHECKIN_ATTEMPT' AND existing.outcome = 'SUCCESS');
