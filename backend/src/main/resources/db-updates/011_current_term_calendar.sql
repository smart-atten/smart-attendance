-- 2026-2 시연 일정: 12/21이 15주차이며 12/21 종강. 1주차 기준 월요일은 9/14.
-- 기존 3주 예시의 ID와 출결/문의 연결은 유지하고 날짜만 같은 주차 기준으로 조정합니다.
SET NAMES utf8mb4;
START TRANSACTION;

CREATE TEMPORARY TABLE current_term_old_sessions_011 AS
SELECT cs.session_id,cs.starts_at AS old_start,cs.ends_at AS old_end
FROM class_sessions cs JOIN course_offerings o ON o.offering_id=cs.offering_id
JOIN schedule_slots s ON s.offering_id=o.offering_id
WHERE o.academic_year=2026 AND o.term_code='2' AND cs.week_no BETWEEN 1 AND 3
  AND cs.session_no=1
  AND s.slot_id=(SELECT MIN(x.slot_id) FROM schedule_slots x WHERE x.offering_id=o.offering_id)
  AND cs.session_date=DATE_ADD('2026-09-07',INTERVAL(s.weekday-1+7*(cs.week_no-1)) DAY)
  AND EXISTS(SELECT 1 FROM enrollments e JOIN users u ON u.user_id=e.user_id
             WHERE e.offering_id=o.offering_id AND u.student_no IN ('20232656','20221149','20222267','20221883'));

UPDATE attendance_events ev JOIN attendance_records a ON a.attendance_id=ev.attendance_id
JOIN current_term_old_sessions_011 d ON d.session_id=a.session_id
SET ev.occurred_at=ev.occurred_at+INTERVAL 7 DAY
WHERE ev.event_type='CHECKIN_ATTEMPT'
  AND ev.occurred_at BETWEEN d.old_start-INTERVAL 1 DAY AND d.old_end+INTERVAL 1 DAY;

-- 날짜 고유키 충돌을 피하도록 뒤 주차부터 이동합니다.
UPDATE class_sessions cs JOIN current_term_old_sessions_011 d ON d.session_id=cs.session_id
SET cs.session_date=DATE(d.old_start)+INTERVAL 7 DAY,
    cs.starts_at=d.old_start+INTERVAL 7 DAY,cs.ends_at=d.old_end+INTERVAL 7 DAY,
    cs.checkin_open_at=d.old_start+INTERVAL 7 DAY,cs.checkin_close_at=d.old_end+INTERVAL 7 DAY
WHERE cs.week_no=3;

UPDATE class_sessions cs JOIN current_term_old_sessions_011 d ON d.session_id=cs.session_id
SET cs.session_date=DATE(d.old_start)+INTERVAL 7 DAY,
    cs.starts_at=d.old_start+INTERVAL 7 DAY,cs.ends_at=d.old_end+INTERVAL 7 DAY,
    cs.checkin_open_at=d.old_start+INTERVAL 7 DAY,cs.checkin_close_at=d.old_end+INTERVAL 7 DAY
WHERE cs.week_no=2;

UPDATE class_sessions cs JOIN current_term_old_sessions_011 d ON d.session_id=cs.session_id
SET cs.session_date=DATE(d.old_start)+INTERVAL 7 DAY,
    cs.starts_at=d.old_start+INTERVAL 7 DAY,cs.ends_at=d.old_end+INTERVAL 7 DAY,
    cs.checkin_open_at=d.old_start+INTERVAL 7 DAY,cs.checkin_close_at=d.old_end+INTERVAL 7 DAY
WHERE cs.week_no=1;

CREATE TEMPORARY TABLE current_term_calendar_011 AS
SELECT o.offering_id,w.week_no,
       DATE_ADD('2026-09-14',INTERVAL(s.weekday-1+7*(w.week_no-1)) DAY) AS session_date,
       s.start_time,s.end_time
FROM course_offerings o JOIN schedule_slots s ON s.offering_id=o.offering_id
JOIN (SELECT 1 week_no UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5
      UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9 UNION ALL SELECT 10
      UNION ALL SELECT 11 UNION ALL SELECT 12 UNION ALL SELECT 13 UNION ALL SELECT 14 UNION ALL SELECT 15) w
WHERE o.academic_year=2026 AND o.term_code='2'
  AND s.slot_id=(SELECT MIN(x.slot_id) FROM schedule_slots x WHERE x.offering_id=o.offering_id)
  AND DATE_ADD('2026-09-14',INTERVAL(s.weekday-1+7*(w.week_no-1)) DAY)<='2026-12-21'
  AND EXISTS(SELECT 1 FROM enrollments e JOIN users u ON u.user_id=e.user_id
             WHERE e.offering_id=o.offering_id AND u.student_no IN ('20232656','20221149','20222267','20221883'));

INSERT INTO class_sessions(offering_id,session_date,session_no,week_no,starts_at,ends_at,checkin_open_at,checkin_close_at)
SELECT d.offering_id,d.session_date,1,d.week_no,TIMESTAMP(d.session_date,d.start_time),TIMESTAMP(d.session_date,d.end_time),
       TIMESTAMP(d.session_date,d.start_time),TIMESTAMP(d.session_date,d.end_time)
FROM current_term_calendar_011 d
WHERE NOT EXISTS(SELECT 1 FROM class_sessions cs WHERE cs.offering_id=d.offering_id
                 AND cs.session_date=d.session_date AND cs.session_no=1);

-- 기존 출결 상태는 보존하며 새 회차는 출석전 상태로 추가합니다.
INSERT INTO attendance_records(enrollment_id,session_id,status)
SELECT e.enrollment_id,cs.session_id,'PENDING'
FROM current_term_calendar_011 d
JOIN class_sessions cs ON cs.offering_id=d.offering_id AND cs.session_date=d.session_date AND cs.session_no=1
JOIN enrollments e ON e.offering_id=d.offering_id JOIN users u ON u.user_id=e.user_id
WHERE u.student_no IN ('20232656','20221149','20222267','20221883')
AND NOT EXISTS(SELECT 1 FROM attendance_records a WHERE a.enrollment_id=e.enrollment_id AND a.session_id=cs.session_id);

DROP TEMPORARY TABLE current_term_calendar_011;
DROP TEMPORARY TABLE current_term_old_sessions_011;
COMMIT;
