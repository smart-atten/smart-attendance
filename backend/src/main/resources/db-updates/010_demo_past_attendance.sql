-- 지난 학기 시연용 출결. 휴강·공휴일을 반영하지 않은 15주 예시 데이터입니다.
-- 학생·과목별로 재현 가능한 패턴을 배정합니다. 기존 회차/출결은 변경하지 않습니다.
SET NAMES utf8mb4;
START TRANSACTION;

CREATE TEMPORARY TABLE demo_past_sessions_010 AS
SELECT o.offering_id, weeks.week_no,
       DATE_ADD(CASE WHEN o.academic_year = 2025 AND o.term_code = '1' THEN DATE('2025-03-03')
                     WHEN o.academic_year = 2025 AND o.term_code = '2' THEN DATE('2025-09-01')
                     ELSE DATE('2026-03-02') END,
                INTERVAL (s.weekday - 1 + 7 * (weeks.week_no - 1)) DAY) AS session_date,
       s.start_time, s.end_time
FROM course_offerings o
JOIN courses c ON c.course_id = o.course_id
JOIN schedule_slots s ON s.offering_id = o.offering_id
JOIN (SELECT 1 week_no UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5
      UNION ALL SELECT 6 UNION ALL SELECT 7 UNION ALL SELECT 8 UNION ALL SELECT 9 UNION ALL SELECT 10
      UNION ALL SELECT 11 UNION ALL SELECT 12 UNION ALL SELECT 13 UNION ALL SELECT 14 UNION ALL SELECT 15) weeks
WHERE o.section_code = '01'
  AND ((o.academic_year = 2025 AND o.term_code = '1' AND c.course_code IN ('01101','01102','03101'))
    OR (o.academic_year = 2025 AND o.term_code = '2' AND c.course_code IN ('03102','09101','03103'))
    OR (o.academic_year = 2026 AND o.term_code = '1' AND c.course_code IN ('03201','03202','09201')))
  AND s.slot_id = (SELECT MIN(first_slot.slot_id) FROM schedule_slots first_slot WHERE first_slot.offering_id = o.offering_id);

INSERT INTO class_sessions (offering_id, session_date, session_no, week_no, starts_at, ends_at, checkin_open_at, checkin_close_at)
SELECT d.offering_id, d.session_date, 1, d.week_no,
       TIMESTAMP(d.session_date,d.start_time), TIMESTAMP(d.session_date,d.end_time),
       TIMESTAMP(d.session_date,d.start_time) - INTERVAL 10 MINUTE,
       TIMESTAMP(d.session_date,d.end_time)
FROM demo_past_sessions_010 d
WHERE NOT EXISTS (SELECT 1 FROM class_sessions cs
                  WHERE cs.offering_id=d.offering_id AND cs.session_date=d.session_date AND cs.session_no=1);

-- 이미 저장된 출결에는 이벤트를 추가하지 않습니다.
CREATE TEMPORARY TABLE demo_past_records_010 AS
SELECT seeded.enrollment_id, seeded.session_id, seeded.user_id, seeded.starts_at,
       CASE WHEN seeded.pattern = 1 AND seeded.position IN (0,5,10) THEN 'LATE'
            WHEN seeded.pattern = 2 AND seeded.position IN (0,7) THEN 'ABSENT'
            WHEN seeded.pattern = 3 AND seeded.position = 0 THEN 'ABSENT'
            ELSE 'PRESENT' END AS status
FROM (
  SELECT e.enrollment_id, cs.session_id, u.user_id, cs.starts_at,
         MOD(CRC32(CONCAT(u.student_no,':',o.academic_year,':',o.term_code,':',c.course_code)),4) AS pattern,
         MOD(cs.week_no - 1 + MOD(CRC32(CONCAT(c.course_code,':',u.student_no)),15),15) AS position
  FROM demo_past_sessions_010 d
  JOIN class_sessions cs ON cs.offering_id=d.offering_id AND cs.session_date=d.session_date
       AND cs.session_no=1 AND cs.starts_at=TIMESTAMP(d.session_date,d.start_time)
  JOIN course_offerings o ON o.offering_id=cs.offering_id
  JOIN courses c ON c.course_id=o.course_id
  JOIN enrollments e ON e.offering_id=o.offering_id
  JOIN users u ON u.user_id=e.user_id
  WHERE u.student_no IN ('20232656','20221149','20222267','20221883')
    AND NOT EXISTS (SELECT 1 FROM attendance_records a
                    WHERE a.enrollment_id=e.enrollment_id AND a.session_id=cs.session_id)
) seeded;

INSERT INTO attendance_records (enrollment_id,session_id,status)
SELECT enrollment_id,session_id,status FROM demo_past_records_010;

-- 조회 API는 성공한 출석 이벤트 시각으로 출석·지각을 판단합니다.
INSERT INTO attendance_events (attendance_id,actor_user_id,event_type,outcome,previous_status,new_status,reason,occurred_at)
SELECT a.attendance_id,d.user_id,'CHECKIN_ATTEMPT','SUCCESS','PENDING',d.status,
       '지난 학기 화면 검증용 더미 출결',
       TIMESTAMPADD(MINUTE, CASE WHEN d.status='LATE' THEN 15 ELSE 5 END,d.starts_at)
FROM demo_past_records_010 d
JOIN attendance_records a ON a.enrollment_id=d.enrollment_id AND a.session_id=d.session_id
WHERE d.status IN ('PRESENT','LATE');

DROP TEMPORARY TABLE demo_past_records_010;
DROP TEMPORARY TABLE demo_past_sessions_010;
COMMIT;
