-- 시간표 하단의 사이버 강의 표시 시연용: 이은아(20232656)의 2026-2 수강에 사이버 강의 1개를 추가합니다.
-- 과목은 강좌 목록(course_catalog_import)에 요일·시간 없이 '사'로만 표기된 생성형AI활용과 이해 01분반이며, 수강 관계는 예시입니다.
-- 요일·시간이 없는 강의이므로 schedule_slots는 넣지 않습니다. 여러 번 실행해도 중복되지 않습니다.
SET NAMES utf8mb4;

INSERT IGNORE INTO courses (course_code, course_name)
SELECT source.course_code, source.course_name
FROM course_catalog_import source
WHERE source.course_code = '32056' AND source.section_code = '01';

INSERT IGNORE INTO course_offerings (course_id, academic_year, term_code, section_code, instructor_name, delivery_type)
SELECT c.course_id, 2026, '2', source.section_code, NULL, 'CYBER'
FROM course_catalog_import source JOIN courses c ON c.course_code = source.course_code
WHERE source.course_code = '32056' AND source.section_code = '01';

INSERT IGNORE INTO enrollments (user_id, offering_id)
SELECT u.user_id, o.offering_id
FROM users u JOIN course_offerings o ON o.academic_year = 2026 AND o.term_code = '2' AND o.section_code = '01'
JOIN courses c ON c.course_id = o.course_id
WHERE u.student_no = '20232656' AND c.course_code = '32056' AND o.delivery_type = 'CYBER';
