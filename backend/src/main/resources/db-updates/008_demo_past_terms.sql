-- 학기 선택(전학년 시간표) 시연용: 팀원 4명에게 지난 학기(2025-1, 2025-2, 2026-1) 수강 예시를 넣습니다.
-- 과목·시간은 예시이며 실제 학사 데이터가 아닙니다. 여러 번 실행해도 중복되지 않습니다.
INSERT IGNORE INTO courses (course_code, course_name) VALUES
  ('01101', '기독교세계관'), ('01102', '대학영어'), ('03101', '컴퓨터개론'),
  ('03102', 'C프로그래밍'), ('09101', '이산수학'), ('03103', '웹프로그래밍기초'),
  ('03201', '자료구조'), ('03202', '운영체제'), ('09201', '선형대수');

INSERT IGNORE INTO course_offerings (course_id, academic_year, term_code, section_code, instructor_name, delivery_type)
SELECT c.course_id, t.y, t.t, '01', NULL, 'OFFLINE'
FROM courses c JOIN (
  SELECT '01101' code, 2025 y, '1' t UNION ALL SELECT '01102', 2025, '1' UNION ALL SELECT '03101', 2025, '1'
  UNION ALL SELECT '03102', 2025, '2' UNION ALL SELECT '09101', 2025, '2' UNION ALL SELECT '03103', 2025, '2'
  UNION ALL SELECT '03201', 2026, '1' UNION ALL SELECT '03202', 2026, '1' UNION ALL SELECT '09201', 2026, '1'
) t ON t.code = c.course_code;

INSERT INTO schedule_slots (offering_id, weekday, start_time, end_time, room)
SELECT o.offering_id, s.wd, s.st, s.et, s.room
FROM course_offerings o JOIN courses c ON c.course_id = o.course_id JOIN (
  SELECT '01101' code, 2025 y, '1' t, 1 wd, '10:00:00' st, '10:50:00' et, '본부513' room
  UNION ALL SELECT '01102', 2025, '1', 2, '09:00:00', '10:40:00', '본부508'
  UNION ALL SELECT '03101', 2025, '1', 4, '13:00:00', '14:40:00', '본부519'
  UNION ALL SELECT '03102', 2025, '2', 1, '13:00:00', '14:40:00', '본부520'
  UNION ALL SELECT '09101', 2025, '2', 3, '09:00:00', '10:40:00', '본부515'
  UNION ALL SELECT '03103', 2025, '2', 5, '10:00:00', '11:40:00', '본부504'
  UNION ALL SELECT '03201', 2026, '1', 2, '13:00:00', '14:40:00', '본부516'
  UNION ALL SELECT '03202', 2026, '1', 3, '15:00:00', '16:40:00', '본부519'
  UNION ALL SELECT '09201', 2026, '1', 4, '10:00:00', '11:40:00', '본부515'
) s ON s.code = c.course_code AND s.y = o.academic_year AND s.t = o.term_code AND o.section_code = '01'
WHERE NOT EXISTS (SELECT 1 FROM schedule_slots x WHERE x.offering_id = o.offering_id);

INSERT IGNORE INTO enrollments (user_id, offering_id)
SELECT u.user_id, o.offering_id
FROM users u JOIN course_offerings o
WHERE u.student_no IN ('20232656', '20221149', '20222267', '20221883')
  AND o.section_code = '01'
  AND (o.academic_year, o.term_code) IN ((2025, '1'), (2025, '2'), (2026, '1'));
