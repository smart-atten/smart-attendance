-- 로그인 화면의 학생 구분(학부/대학원)을 저장하고 로그인 시 검사하기 위한 칸
DROP PROCEDURE IF EXISTS attendance_apply_user_student_type_002;
DELIMITER //
CREATE PROCEDURE attendance_apply_user_student_type_002()
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = DATABASE() AND table_name = 'users' AND column_name = 'student_type') THEN
    ALTER TABLE users ADD COLUMN student_type VARCHAR(10) NOT NULL DEFAULT 'UNDERGRAD' AFTER role;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_schema = DATABASE() AND table_name = 'users' AND constraint_name = 'ck_users_student_type') THEN
    ALTER TABLE users ADD CONSTRAINT ck_users_student_type CHECK (student_type IN ('UNDERGRAD','GRADUATE'));
  END IF;
END//
DELIMITER ;
CALL attendance_apply_user_student_type_002();
DROP PROCEDURE attendance_apply_user_student_type_002;
