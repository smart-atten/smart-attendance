-- 출결 회차와 Q&A 이의신청을 연결합니다. 기존 게시글은 NULL을 유지합니다.
DROP PROCEDURE IF EXISTS attendance_link_inquiries_009;
DELIMITER //
CREATE PROCEDURE attendance_link_inquiries_009()
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
      WHERE table_schema = DATABASE() AND table_name = 'posts' AND column_name = 'related_session_id') THEN
    ALTER TABLE posts
      ADD COLUMN related_session_id BIGINT NULL,
      ADD INDEX idx_posts_author_session (author_id, related_session_id),
      ADD CONSTRAINT fk_posts_related_session FOREIGN KEY (related_session_id) REFERENCES class_sessions(session_id);
  END IF;
END//
DELIMITER ;
CALL attendance_link_inquiries_009();
DROP PROCEDURE attendance_link_inquiries_009;
