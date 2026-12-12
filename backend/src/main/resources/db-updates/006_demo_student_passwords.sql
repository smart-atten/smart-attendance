-- 로컬 개발용 예시 학생 4명에게 공통 테스트 비밀번호를 넣습니다. (평문: docs/DEVELOPMENT.md 참고)
-- 아직 UNUSABLE(로그인 불가)인 계정만 바꾸므로, 각자 비밀번호를 바꾼 계정은 그대로 둡니다.
UPDATE users
SET password_hash = '$2y$10$QBxeFnJssjIv3JaEseP1Re8d10nMLaXSilwafNiMn5zMS94DrSnc.'
WHERE student_no IN ('20232656', '20221149', '20222267', '20221883')
  AND password_hash = 'UNUSABLE';
