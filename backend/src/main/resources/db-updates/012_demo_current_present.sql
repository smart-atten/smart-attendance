-- 2026-2 팀원 4명의 12/12까지 지난 수업을 출석 시연 데이터로 보완합니다.
-- 고정 기준일 사용: 나중에 실행해도 다음 주 실제 출석을 자동 생성하지 않습니다.
-- 기존 이벤트/이의신청은 보존하며 미래 회차는 수정하지 않습니다.
SET NAMES utf8mb4;
START TRANSACTION;

CREATE TEMPORARY TABLE demo_current_present_012 AS
SELECT e.enrollment_id,cs.session_id,u.user_id,cs.starts_at
FROM enrollments e JOIN users u ON u.user_id=e.user_id
JOIN course_offerings o ON o.offering_id=e.offering_id
JOIN class_sessions cs ON cs.offering_id=o.offering_id
WHERE u.student_no IN ('20232656','20221149','20222267','20221883')
  AND o.academic_year=2026 AND o.term_code='2'
  AND cs.ends_at < '2026-12-13 00:00:00';

INSERT INTO attendance_records(enrollment_id,session_id,status)
SELECT d.enrollment_id,d.session_id,'PRESENT'
FROM demo_current_present_012 d
WHERE NOT EXISTS(SELECT 1 FROM attendance_records a
                 WHERE a.enrollment_id=d.enrollment_id AND a.session_id=d.session_id);

INSERT INTO attendance_events(attendance_id,actor_user_id,event_type,outcome,previous_status,new_status,reason,occurred_at)
SELECT a.attendance_id,d.user_id,'CHECKIN_ATTEMPT','SUCCESS',a.status,'PRESENT',
       '2026-2 지난 수업 출석 시연 데이터 (12/12 기준)',d.starts_at
FROM demo_current_present_012 d JOIN attendance_records a
ON a.enrollment_id=d.enrollment_id AND a.session_id=d.session_id
WHERE NOT EXISTS(SELECT 1 FROM attendance_events ev
 WHERE ev.attendance_id=a.attendance_id AND ev.event_type='CHECKIN_ATTEMPT' AND ev.outcome='SUCCESS'
 AND ev.occurred_at<=d.starts_at+INTERVAL 10 MINUTE);

UPDATE attendance_records a JOIN demo_current_present_012 d
ON a.enrollment_id=d.enrollment_id AND a.session_id=d.session_id
SET a.status='PRESENT';

DROP TEMPORARY TABLE demo_current_present_012;
COMMIT;
