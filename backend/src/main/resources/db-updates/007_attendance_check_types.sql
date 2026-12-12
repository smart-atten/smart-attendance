-- 홈 체크 패널의 중간체크·퇴실체크·인증출석 요청을 출결 이력(attendance_events)에 남기기 위한 종류 추가
DROP PROCEDURE IF EXISTS attendance_apply_check_types_007;
DELIMITER //
CREATE PROCEDURE attendance_apply_check_types_007()
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_schema = DATABASE() AND table_name = 'attendance_events' AND constraint_name = 'ck_attendance_events_type') THEN
    ALTER TABLE attendance_events DROP CHECK ck_attendance_events_type;
  END IF;
  ALTER TABLE attendance_events ADD CONSTRAINT ck_attendance_events_type
    CHECK (event_type IN ('CHECKIN_ATTEMPT','STATUS_CHANGE','MID_CHECK','EXIT_CHECK','AUTH_REQUEST'));
END//
DELIMITER ;
CALL attendance_apply_check_types_007();
DROP PROCEDURE attendance_apply_check_types_007;
