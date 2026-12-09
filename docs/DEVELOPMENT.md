# 개발 환경 및 API 안내

## DB 준비

공유된 DB 변경을 한 번에 적용하려면 저장소 루트에서 `bash tools/db-update.sh`를 실행합니다. 최초 강좌 목록과 예시 시간표, `backend/src/main/resources/db-updates/`의 번호가 붙은 SQL을 순서대로 적용하고 `db_migrations`에 기록합니다. 적용된 파일은 수정하지 말고 새 파일을 추가하세요. 이 명령은 SQL을 DB에서 내보내거나 다른 PC의 데이터를 가져오지 않습니다.

저장소 루트에서 `.env.example`을 `.env`로 복사한 후 `DB_PASSWORD`와 `MYSQL_ROOT_PASSWORD`를 각자 설정하고 `docker compose up -d`를 실행합니다. `.env`는 Git에 올리지 않습니다. 두 값은 다르게 설정하고 영문자·숫자로만 구성합니다. 변경한 비밀번호는 기존 MySQL 볼륨에 자동 적용되지 않습니다.

처음 생성한 빈 MySQL 볼륨에는 `schema.sql`, `demo-data.sql`, `catalog/course_catalog_01.sql`부터 `course_catalog_04.sql`, `demo-timetable.sql`이 자동으로 순서대로 적용됩니다. 기존 볼륨에는 적용되지 않으며 자동 마이그레이션은 지원하지 않습니다. 데이터가 있는 볼륨을 삭제하지 마세요. 기존 개발 DB에 강좌 목록을 추가하려면:

```bash
for file in backend/src/main/resources/catalog/course_catalog_*.sql; do
  docker compose exec -T mysql sh -c 'mysql --default-character-set=utf8mb4 -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE"' < "$file"
done
```

학생 학번은 `20232656`, `20221149`, `20222267`, `20221883`입니다. 예시 강좌의 학기, 시간과 수강 관계는 임의의 값이며 로그인 계정이 아닙니다. `course_catalog_import`는 엑셀 원본 목록이며 수강 관계와 실제 시간표에 자동 반영되지 않습니다. 교시별 시각과 학사 일정은 별도로 정해야 합니다.

## 서버 실행

백엔드에서 저장소 루트의 `.env`를 읽습니다.

```powershell
cd backend
mvn spring-boot:run "-Dspring-boot.run.profiles=dev"
```

## API

| 경로 | 상태 |
|---|---|
| `POST /api/auth/login` | 요청 `{ "studentNo": "...", "password": "...", "studentType": "UNDERGRAD" }` (`studentType`은 `UNDERGRAD`(학부) 또는 `GRADUATE`(대학원), `users.student_type`과 일치해야 함). 성공 시 `{ "accessToken": "...", "tokenType": "Bearer", "expiresIn": 2592000 }` (`expiresIn`은 초, 기본 30일). 빈 값·잘못된 학생 구분은 400, 학번·비밀번호·학생 구분이 틀리면 401. |
| `GET /api/me/terms` | 내가 수강한 학기 목록 `[{ "academicYear": 2026, "termCode": "2" }]` (최근 학기부터). 출결조회/시간표 상단 학기 선택(전학년 시간표)에 사용 |
| `GET /api/dev/students/20232656/timetable?year=2026&term=2` | 개발용 DB 조회 예시. 인증이 없으므로 로컬 더미 데이터에만 사용합니다. 하나의 강좌에 시간 슬롯이 여럿이면 행도 여러 개입니다. |
| `GET /api/me`, `/api/me/timetable`, `/api/me/attendance` | 로그인 토큰으로 현재 학생의 정보·시간표·출결 조회 |
| `POST /api/attendance/{sessionId}/check-in` | 출석체크. 출석 가능 시간(`checkin_open_at`~`checkin_close_at`)에만 가능하며 시작 10분 이후면 `LATE`. 응답 `{ "sessionId", "status", "checkedAt" }`. 시간 밖·중복은 409(실패 시도도 이력에 기록), 수강하지 않는 회차는 404 |
| `POST /api/attendance/{sessionId}/checks` | 요청 `{ "type": "MID" \| "EXIT" \| "AUTH" }`. 중간체크(출석 후 수업 시작~종료), 퇴실체크(출석 후 시작~종료 10분 후), 인증출석 요청(지각·결석 회차만, 출결 상태는 바꾸지 않음). 중복·조건 불충족은 409 |
| `GET /api/me/attendance-checks` | 내 회차별 중간·퇴실·인증출석 기록 `[{ "sessionId", "type", "checkedAt" }]` |
| `GET /api/posts`, `GET /api/posts/{postId}`, `POST /api/posts`, `DELETE /api/posts/{postId}` | 공지·Q&A 게시글 목록(`type`, `mine`, `query` 필터)·상세·작성·삭제. 작성·삭제·내 문의는 로그인 토큰 필요 |
| `POST /api/posts/{postId}/attachments`, `GET /api/posts/{postId}/attachments/{attachmentId}` | 게시글 첨부 사진 업로드·내려받기 |
| `PATCH /api/me/settings` | 요청 `{ "pushEnabled": true }`. 로그인한 학생의 전체 푸시 알림 여부(`users.push_enabled`) 저장. 세부 알림 항목은 기기에 저장 |
| `GET /api/notifications` | 501 미구현 |

`src/api/apiClient.js`는 공통 요청 함수입니다. 화면은 모두 로그인 토큰으로 정식 API(`/api/me/...`)를 호출하며, 예전의 개발 모드 임시 로그인(학번만으로 로그인)은 제거했습니다. `/api/dev/...` 조회 API는 dev 프로필에서 DB를 직접 확인할 때만 씁니다. 알림 목록은 아직 구현하지 않았습니다.

`PasswordService.hashPassword`, `matchesPassword`는 BCrypt로 학생 비밀번호를 해시하고 검증합니다. `users.password_hash`에 해시를 저장하며 `UNUSABLE` 값은 로그인할 수 없는 자리 표시자입니다. MySQL 접속 비밀번호는 서버가 DB에 접속할 때 원본이 필요하므로 해시로 대체할 수 없으며 `.env`와 환경 변수로 관리합니다.

### 로그인 토큰 (JWT)

- 로그인에 성공하면 서버가 HS256으로 서명한 토큰을 발급합니다. 토큰에는 사용자 ID(`sub`), 학번(`studentNo`), 만료 시각(`exp`)이 들어 있습니다.
- 서명 키는 `.env`의 `JWT_SECRET`(32자 이상)입니다. 비워 두면 서버를 켤 때마다 임시 키가 만들어져 재시작 후 다시 로그인해야 합니다. 예: `openssl rand -hex 32`
- 유효기간은 `JWT_EXPIRES_IN_SECONDS`(기본 2592000초 = 30일)입니다. 한 번 로그인하면 자동 로그인 상태가 유지됩니다.
- 인증이 필요한 API는 `Authorization: Bearer <accessToken>`을 보냅니다. 서버 코드에서는 `CurrentUser.require()`로 로그인한 사용자 ID를 얻고, 토큰이 없거나 잘못되면 401을 반환합니다.
- 현재 토큰을 쓰는 API: `GET /api/me`, Q&A 작성·내 문의·첨부·삭제(토큰이 없으면 dev 프로필에서만 `X-Dev-Student-No` 사용). `/api/me/timetable`, `/api/me/attendance`, 출석·중간·퇴실·인증출석 체크도 로그인한 학생 기준으로 동작합니다.

### 로컬 테스트 계정

`db-updates/006_demo_student_passwords.sql`을 적용하면 예시 학생 4명(20232656, 20221149, 20222267, 20221883, 모두 학부)의 비밀번호가 `bu2026test`로 설정됩니다. 로컬 개발 전용이며 실제 서비스 계정에 쓰지 않습니다.

실제 서비스 API의 요청·응답 필드는 `ApiContracts.java`의 camelCase를 따릅니다. 예를 들어 시간표는 `offeringId`, `courseCode`, `sectionCode`, `slots`를 반환하며 각 `slots`에 `weekday`, `startTime`, `endTime`, `room`을 담습니다. 게시글 작성은 `{ "postType": "QUESTION", "title": "...", "body": "...", "anonymous": false }`를 사용합니다. 설정 변경은 `{ "pushEnabled": true }`를 사용합니다. 개발용 시간표 API의 snake_case 응답은 별도이며 정식 API 계약과 다릅니다. 시간표와 출결 조회, 출석 체크는 토큰을 검증합니다.

스키마는 설계서 1.2 기반의 초안입니다. 학부·학과와 학점·시수는 현재 설계에 직접 대응하는 필드가 없으며, 팀 합의 후 반영해야 합니다. 과목코드와 분반은 앞자리 0을 보존하는 문자열입니다. 학년도·학기, 수업 날짜, 교시별 시각, 휴강·보강과 `사` 등 원본 시간표 표기의 의미도 확인이 필요합니다.
