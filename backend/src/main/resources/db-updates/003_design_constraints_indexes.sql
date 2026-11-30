-- DB 설계서 v1.2에 맞춘 제약조건(A.2)과 권장 인덱스(A.3) 추가
-- 여러 번 실행해도 안전하도록, 이미 있는 제약조건·인덱스는 건너뜁니다.
DROP PROCEDURE IF EXISTS attendance_apply_design_constraints_indexes_003;
DELIMITER //
CREATE PROCEDURE attendance_apply_design_constraints_indexes_003()
BEGIN
  -- 기존 데이터가 새 규칙을 어기면 아무것도 바꾸지 않고 중단합니다.
  IF EXISTS (SELECT 1 FROM schedule_slots GROUP BY offering_id, weekday, start_time HAVING COUNT(*) > 1)
     OR EXISTS (SELECT 1 FROM class_sessions WHERE ends_at <= starts_at OR checkin_close_at <= checkin_open_at)
     OR EXISTS (SELECT 1 FROM post_attachments WHERE size_bytes < 0) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Existing data does not meet design v1.2 constraints';
  END IF;

  -- 제약조건 (설계서 A.2, 3.4, 3.6, 3.10)
  IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_schema = DATABASE() AND table_name = 'schedule_slots' AND constraint_name = 'uq_schedule_slots_offering_day_start') THEN
    ALTER TABLE schedule_slots ADD CONSTRAINT uq_schedule_slots_offering_day_start UNIQUE (offering_id, weekday, start_time);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_schema = DATABASE() AND table_name = 'class_sessions' AND constraint_name = 'ck_class_sessions_time') THEN
    ALTER TABLE class_sessions ADD CONSTRAINT ck_class_sessions_time CHECK (ends_at > starts_at);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_schema = DATABASE() AND table_name = 'class_sessions' AND constraint_name = 'ck_class_sessions_checkin') THEN
    ALTER TABLE class_sessions ADD CONSTRAINT ck_class_sessions_checkin CHECK (checkin_close_at > checkin_open_at);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_schema = DATABASE() AND table_name = 'post_attachments' AND constraint_name = 'ck_post_attachments_size') THEN
    ALTER TABLE post_attachments ADD CONSTRAINT ck_post_attachments_size CHECK (size_bytes >= 0);
  END IF;

  -- 권장 인덱스 (설계서 A.3)
  IF NOT EXISTS (SELECT 1 FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'course_offerings' AND index_name = 'idx_course_offerings_term') THEN
    CREATE INDEX idx_course_offerings_term ON course_offerings (academic_year, term_code, offering_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'class_sessions' AND index_name = 'idx_class_sessions_week') THEN
    CREATE INDEX idx_class_sessions_week ON class_sessions (offering_id, week_no, session_date);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'attendance_records' AND index_name = 'idx_attendance_records_session_status') THEN
    CREATE INDEX idx_attendance_records_session_status ON attendance_records (session_id, status);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'attendance_events' AND index_name = 'idx_attendance_events_attendance_time') THEN
    CREATE INDEX idx_attendance_events_attendance_time ON attendance_events (attendance_id, occurred_at);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'posts' AND index_name = 'idx_posts_list') THEN
    CREATE INDEX idx_posts_list ON posts (post_type, is_faq, deleted_at, created_at);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'posts' AND index_name = 'ftx_posts_title_body') THEN
    CREATE FULLTEXT INDEX ftx_posts_title_body ON posts (title, body) WITH PARSER ngram;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'notifications' AND index_name = 'idx_notifications_type_created') THEN
    CREATE INDEX idx_notifications_type_created ON notifications (notification_type, created_at);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.statistics WHERE table_schema = DATABASE() AND table_name = 'notification_recipients' AND index_name = 'idx_notification_recipients_user_read') THEN
    CREATE INDEX idx_notification_recipients_user_read ON notification_recipients (user_id, read_at);
  END IF;
END//
DELIMITER ;
CALL attendance_apply_design_constraints_indexes_003();
DROP PROCEDURE attendance_apply_design_constraints_indexes_003;
