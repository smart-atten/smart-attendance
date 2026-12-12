# 🎓 스마트 출결 (Smart Attendance)

**스마트 출결**은 학생이 수강 강의와 시간표를 확인하고 출결 상태를 조회할 수 있도록 만드는 모바일 중심 웹 서비스입니다. 출석 확인부터 공지사항과 문의까지 한곳에서 이용할 수 있도록 백석대학교 스마트 출결 UI를 개선하는 것을 목표로 합니다.

> Java 응용 1조 프로젝트입니다. 팀원 학번을 사용하며 수강 시간표는 예시 데이터입니다.

## 👥 팀 소개

| 이름 | 담당 영역 | 주요 화면 |
|---|---|---|
| 유다연 | 공통 레이아웃 · 메인 홈 · 공통 도메인 | `Navbar.jsx`, `Home.jsx` |
| 이은아 | 그리드 시간표 · 출결조회 | `Timetable.jsx` |
| 김건우 | Q&A · FAQ 통합 게시판 | `QnA.jsx` |
| 박지연 | 공지사항 · 환경설정 · 더보기 | `Notice.jsx`, `Settings.jsx`, `More.jsx` |

## 🎯 프로젝트 목표

- 학생이 오늘의 강의와 출석 가능 상태를 쉽게 확인할 수 있는 화면 제공
- 요일별 시간표와 강의별 출결 정보 연결
- 공지사항, 자주 묻는 질문과 문의 기능 통합
- 팀원 학번과 예시 수강 정보를 사용한 개발 환경 구성

## ✨ 주요 기능

로그인한 학생을 기준으로 다음 기능을 제공합니다.

1. **출석체크 홈**: 오늘의 수업, 강의실, 출석 가능 시간과 상태 확인, 출석·중간·퇴실체크.
2. **시간표와 출결조회**: 요일별 그리드 시간표, 학기 선택, 사이버 강의 표시, 강의별 출결 내역 조회와 이의신청.
3. **Q&A · FAQ**: 자주 묻는 질문 검색, 문의 작성과 사진 첨부, 내 문의내역 확인.
4. **공지사항 · 환경설정**: 공지 조회, 사용자 설정 및 추가 메뉴 제공.

로그인하면 서버가 발급한 토큰으로 본인의 시간표, 출결, 문의 내역을 불러오고, 출석체크와 문의·이의신청 내용은 DB에 저장합니다.

## 🛠 기술 스택

| 구분 | 기술 |
|---|---|
| 프런트엔드 | React 19, Vite, React Router, Tailwind CSS |
| 백엔드 | Java 17, Spring Boot 3.5, Maven, Spring JDBC, Lombok, Spring Security Crypto, JWT |
| 데이터베이스 | MySQL 8.0, Docker Compose |
| 디자인 · 협업 | [Figma 와이어프레임](https://www.figma.com/design/iVCLV3QNbnRWf9CjSYebCy/1%EC%A1%B0_UI?node-id=2-5593), Git, GitHub |

## 🏗 시스템 구조

```text
React 화면 → API 요청 → 컨트롤러 → 서비스 → DB 접근 → MySQL
```

SQL은 `backend/src/main/resources/` 아래에 있으며, 강좌 목록은 GitHub에서 볼 수 있도록 `catalog/`에 나누어 저장합니다.

강좌 목록 엑셀의 원본 2,903건은 `course_catalog_import`에 보관하고, 학생은 팀원 학번을 사용하고 수강 정보는 예시로 구성합니다. 학기·교시 시각은 임의의 테스트 값이며 실제 시간표가 아닙니다. 원본 강좌 중 일부를 팀원의 예시 시간표로 연결합니다.

| 담당 | 화면에서 서버까지 확인할 경로 |
|---|---|
| 유다연 · 공통·홈 | `src/App.jsx` → `src/components/Navbar.jsx`, `src/pages/Home.jsx` → `src/api/apiClient.js` → `backend/src/main/java/kr/ac/bu/attendance/StudentController.java`, `StudentService.java` |
| 이은아 · 시간표·출결 | `src/pages/TimetablePage.jsx` → `src/api/apiClient.js` → `backend/src/main/java/kr/ac/bu/attendance/TimetableController.java` → `TimetableService.java` → `StudentDataRepository.java` |
| 김건우 · Q&A·FAQ | `src/pages/QnA.jsx` → `src/api/apiClient.js` → `backend/src/main/java/kr/ac/bu/attendance/PostController.java` → `PostService.java` → `PostRepository.java` |
| 박지연 · 공지·설정·더보기 | `src/pages/Notice.jsx`, `Settings.jsx`, `More.jsx` → `src/api/apiClient.js` → 백엔드 `PostController.java`, `StudentController.java`와 각 서비스 |
| 유다연 · 로그인 | `src/pages/Login.jsx` → `src/api/apiClient.js` → `backend/src/main/java/kr/ac/bu/attendance/auth/AuthController.java` → `AuthService.java` → `UserCredentialsRepository.java` |

## 📁 폴더 구조

```text
📁 smart-attendance/
├── 📁 .github/
│   ├── 📁 workflows/
│   │   └── 📄 ci.yml
│   └── 📄 CODEOWNERS
├── 📁 backend/ — 백엔드
│   ├── 📁 src/
│   │   ├── 📁 main/
│   │   │   ├── 📁 java/
│   │   │   │   └── 📁 kr/
│   │   │   │       └── 📁 ac/
│   │   │   │           └── 📁 bu/
│   │   │   │               └── 📁 attendance/
│   │   │   │                   ├── 📁 auth/ — 로그인 · 유다연
│   │   │   │                   │   ├── 📄 AuthController.java
│   │   │   │                   │   ├── 📄 AuthService.java
│   │   │   │                   │   ├── 📄 CurrentUser.java — 로그인한 사용자 확인
│   │   │   │                   │   ├── 📄 JwtTokenService.java — 로그인 토큰 발급·검증
│   │   │   │                   │   ├── 📄 PasswordConfig.java
│   │   │   │                   │   ├── 📄 PasswordService.java
│   │   │   │                   │   └── 📄 UserCredentialsRepository.java
│   │   │   │                   ├── 📄 ApiContracts.java
│   │   │   │                   ├── 📄 ApiErrors.java
│   │   │   │                   ├── 📄 AttendanceApplication.java
│   │   │   │                   ├── 📄 AttendanceCheckController.java — 출석·중간·퇴실체크 API
│   │   │   │                   ├── 📄 AttendanceCheckRepository.java — 출석·중간·퇴실체크 DB 접근
│   │   │   │                   ├── 📄 AttendanceCheckService.java — 출석·중간·퇴실체크 서비스
│   │   │   │                   ├── 📄 DevelopmentTimetableController.java — 개발용 조회 · 이은아
│   │   │   │                   ├── 📄 NotificationController.java — 알림 API · 박지연
│   │   │   │                   ├── 📄 NotificationRepository.java — 알림 DB 접근 · 박지연
│   │   │   │                   ├── 📄 NotificationService.java — 알림 서비스 · 박지연
│   │   │   │                   ├── 📄 PendingFeature.java
│   │   │   │                   ├── 📄 PostAttachmentStorage.java — 첨부 사진 저장
│   │   │   │                   ├── 📄 PostController.java — 게시판 API · 김건우/박지연
│   │   │   │                   ├── 📄 PostRepository.java — 게시판 DB 접근 · 김건우/박지연
│   │   │   │                   ├── 📄 PostService.java — 게시판 서비스 · 김건우/박지연
│   │   │   │                   ├── 📄 StudentController.java — 학생·설정 API · 공통/박지연
│   │   │   │                   ├── 📄 StudentDataRepository.java — 학생·수강·출결 DB 조회 · 공통/이은아
│   │   │   │                   ├── 📄 StudentService.java — 학생·설정 서비스 · 공통/박지연
│   │   │   │                   ├── 📄 TimetableController.java — 시간표·출결 API · 이은아
│   │   │   │                   └── 📄 TimetableService.java — 시간표·출결 서비스 · 이은아
│   │   │   └── 📁 resources/
│   │   │       ├── 📁 catalog/ — 강좌 원본 목록
│   │   │       │   ├── 📄 course_catalog_01.sql
│   │   │       │   ├── 📄 course_catalog_02.sql
│   │   │       │   ├── 📄 course_catalog_03.sql
│   │   │       │   └── 📄 course_catalog_04.sql
│   │   │       ├── 📁 db-updates/ — 번호 순서대로 적용하는 DB 변경
│   │   │       │   ├── 📄 001_student_constraints.sql
│   │   │       │   ├── 📄 002_user_student_type.sql
│   │   │       │   ├── 📄 003_design_constraints_indexes.sql
│   │   │       │   ├── 📄 004_demo_attendance.sql
│   │   │       │   ├── 📄 005_demo_checkin_events.sql
│   │   │       │   ├── 📄 006_demo_student_passwords.sql
│   │   │       │   ├── 📄 007_attendance_check_types.sql
│   │   │       │   ├── 📄 008_demo_past_terms.sql
│   │   │       │   ├── 📄 009_attendance_inquiries.sql
│   │   │       │   ├── 📄 010_demo_past_attendance.sql
│   │   │       │   ├── 📄 011_current_term_calendar.sql
│   │   │       │   ├── 📄 012_demo_current_present.sql
│   │   │       │   └── 📄 013_demo_cyber_course.sql
│   │   │       ├── 📄 application-dev.properties
│   │   │       ├── 📄 application.properties
│   │   │       ├── 📄 demo-data.sql — 테스트 데이터
│   │   │       ├── 📄 demo-timetable.sql — 예시 시간표
│   │   │       └── 📄 schema.sql — DB 테이블 구조
│   │   └── 📁 test/
│   │       └── 📁 java/
│   │           └── 📁 kr/
│   │               └── 📁 ac/
│   │                   └── 📁 bu/
│   │                       └── 📁 attendance/
│   │                           ├── 📁 auth/ — 로그인 · 유다연
│   │                           │   ├── 📄 AuthServiceTest.java
│   │                           │   ├── 📄 JwtTokenServiceTest.java
│   │                           │   └── 📄 PasswordServiceTest.java
│   │                           ├── 📄 AttendanceCalendarIntegrationTest.java
│   │                           ├── 📄 AttendanceCheckServiceTest.java
│   │                           ├── 📄 AttendanceStatusTest.java
│   │                           ├── 📄 DatabaseReadIntegrationTest.java
│   │                           ├── 📄 PostServiceTest.java
│   │                           ├── 📄 StudentServiceTest.java
│   │                           └── 📄 TimetableServiceTest.java
│   ├── 📄 pom.xml
│   └── 📄 README.md — 백엔드 구조
├── 📁 docs/ — 개발 환경 안내
│   └── 📄 DEVELOPMENT.md
├── 📁 public/
│   ├── 📄 favicon.svg
│   └── 📄 icons.svg
├── 📁 src/
│   ├── 📁 api/
│   │   └── 📄 apiClient.js — 공통 API 요청
│   ├── 📁 assets/
│   │   ├── 📁 attendance/ — 출결 상세 아이콘 · 이은아
│   │   │   ├── 📄 back.svg
│   │   │   └── 📄 refresh.svg
│   │   ├── 📄 hero.png
│   │   ├── 📄 react.svg
│   │   └── 📄 vite.svg
│   ├── 📁 auth/ — 로그인 상태 관리 · 유다연
│   │   ├── 📄 AuthProvider.jsx — 로그인 상태·JWT 보관 · 유다연
│   │   ├── 📄 RequireAuth.jsx — 로그인 필요 경로 보호 · 유다연
│   │   ├── 📄 token.js — 토큰 저장·만료 확인 · 유다연
│   │   └── 📄 useAuth.js — 로그인 정보 훅 · 유다연
│   ├── 📁 components/
│   │   ├── 📁 attendance/
│   │   │   └── 📄 AttendanceDetail.jsx — 출결 상세 화면 · 이은아
│   │   ├── 📁 more/
│   │   │   ├── 📄 AttendanceTest.jsx
│   │   │   └── 📄 BeaconSensitivity.jsx
│   │   ├── 📁 notice/
│   │   │   ├── 📄 NoticeDetail.jsx — 공지 상세
│   │   │   └── 📄 NoticeList.jsx — 공지 목록
│   │   ├── 📁 qna/
│   │   │   ├── 📄 InquiryFormView.jsx — 문의·이의신청 작성
│   │   │   ├── 📄 MyInquiriesView.jsx — 내 문의내역
│   │   │   ├── 📄 PostListView.jsx — 게시글 목록
│   │   │   └── 📄 qnaUtils.js
│   │   ├── 📁 settings/
│   │   │   ├── 📄 AppReset.jsx
│   │   │   ├── 📄 DeviceChange.jsx
│   │   │   ├── 📄 PushSettings.jsx
│   │   │   └── 📄 SubPageHeader.jsx
│   │   ├── 📄 Navbar.jsx — 공통 메뉴 · 유다연
│   │   └── 📄 TermSheet.jsx — 학기 선택
│   ├── 📁 domain/
│   │   ├── 📄 apiMappers.js — API 응답 → 도메인 규격 변환 · 유다연
│   │   ├── 📄 attendance.js
│   │   ├── 📄 bluetooth.js
│   │   ├── 📄 notice.js
│   │   ├── 📄 post.js
│   │   ├── 📄 settings.js
│   │   ├── 📄 timetable.js
│   │   ├── 📄 timetableMapper.js — 시간표 데이터 변환 · 이은아
│   │   ├── 📄 timetableRequests.js — 시간표·출결 요청 · 이은아
│   │   ├── 📄 timetableScale.js — 시간표 시간축 · 이은아
│   │   ├── 📄 timetableSelection.js — 선택한 수업 시간 확인 · 이은아
│   │   ├── 📄 todaySchedule.js — 학기와 오늘 강의 계산
│   │   └── 📄 user.js
│   ├── 📁 pages/
│   │   ├── 📄 Home.jsx — 홈 · 유다연
│   │   ├── 📄 Login.jsx — 로그인 · 유다연
│   │   ├── 📄 More.jsx — 더보기 · 박지연
│   │   ├── 📄 Notice.jsx — 공지 · 박지연
│   │   ├── 📄 QnA.jsx — Q&A·FAQ · 김건우
│   │   ├── 📄 Settings.jsx — 설정 · 박지연
│   │   ├── 📄 Timetable.jsx — 시간표 화면 · 이은아
│   │   └── 📄 TimetablePage.jsx — 시간표 데이터 조회 · 이은아
│   ├── 📄 App.css
│   ├── 📄 App.jsx — 공통 화면 연결 · 유다연
│   ├── 📄 index.css
│   ├── 📄 main.jsx
│   └── 📄 README.md — 프런트엔드 구조
├── 📁 test/
│   ├── 📄 notice.test.js
│   ├── 📄 settings.test.js
│   ├── 📄 timetableMapper.test.js
│   ├── 📄 timetableRequests.test.js
│   ├── 📄 timetableScale.test.js
│   ├── 📄 timetableSelection.test.js
│   └── 📄 todaySchedule.test.js
├── 📁 tools/
│   ├── 📄 db-update.sh — 공통 DB 변경 적용
│   └── 📄 export_course_catalog.py
├── 📄 .env.example
├── 📄 .gitignore
├── 📄 .oxlintrc.json
├── 📄 compose.yaml — MySQL 실행 설정
├── 📄 index.html
├── 📄 package-lock.json
├── 📄 package.json — 프런트 의존성·명령
├── 📄 postcss.config.js
├── 📄 README.md — 전체 소개·설치·구조
├── 📄 tailwind.config.js
└── 📄 vite.config.js
```

세부 구조는 [프런트엔드](src/README.md), [백엔드](backend/README.md), 실행 방법은 [개발 환경 안내](docs/DEVELOPMENT.md)를 확인하세요.

| 영역 | 프런트엔드 | 백엔드 |
|---|---|---|
| 공통 · 홈 | `src/components/Navbar.jsx`, `src/pages/Home.jsx`, `src/domain/` | `ApiContracts.java`, `ApiErrors.java`, `StudentController.java`, `StudentService.java`, `AttendanceCheckController.java`, `AttendanceCheckService.java` |
| 시간표 · 출결 | `src/pages/Timetable.jsx`, `src/pages/TimetablePage.jsx`, `src/components/attendance/`, `src/domain/timetable*.js` | `TimetableController.java`, `TimetableService.java`, `StudentDataRepository.java` |
| Q&A · FAQ | `src/pages/QnA.jsx` | `PostController.java`, `PostService.java` |
| 공지 · 설정 · 더보기 | `src/pages/Notice.jsx`, `Settings.jsx`, `More.jsx` | `PostController.java`, `StudentController.java` 및 각 서비스 |
| 로그인 | `src/pages/Login.jsx`, `src/auth/` | `backend/src/main/java/kr/ac/bu/attendance/auth/` |

아래 API는 로그인 토큰(`Authorization: Bearer ...`)으로 동작합니다. 자세한 요청·응답은 `docs/DEVELOPMENT.md`를 참고합니다. 요청·응답 타입은 `ApiContracts.java`, 프론트 요청 함수는 `src/api/apiClient.js`에서 확인할 수 있습니다.

| 담당 | API | 요청 및 응답 |
|---|---|---|
| 공통 · 홈 | `GET /api/me`, `GET /api/me/terms` | 학생 정보 `Student`; 수강한 학기 목록 |
| 시간표 · 출결 | `GET /api/me/timetable?year=2026&term=2` | `Course` 목록 |
| 시간표 · 출결 | `GET /api/me/attendance?offeringId=1` | 선택적 강좌 ID, `Attendance` 목록 |
| 출석체크 | `POST /api/attendance/{sessionId}/check-in` | `CheckInResult` |
| 출석체크 | `POST /api/attendance/{sessionId}/checks`, `GET /api/me/attendance-checks` | 중간·퇴실체크와 인증출석 요청 `type`; 내 체크 기록 |
| Q&A · FAQ / 공지 | `GET /api/posts`, `GET /api/posts/{postId}`, `POST /api/posts`, `DELETE /api/posts/{postId}` | 목록 필터 `type`, `faq`, `query`, `mine`, `answered`; 작성 `CreatePostRequest`; 응답 `Post` |
| Q&A · FAQ / 공지 | `POST /api/posts/{postId}/attachments`, `GET /api/posts/{postId}/attachments/{attachmentId}` | 첨부 사진 업로드·조회 |
| 설정 | `PATCH /api/me/settings` | `SettingsRequest` → `Settings` |
| 로그인 | `POST /api/auth/login` | 학번 `studentNo`, 비밀번호 `password` → 토큰 응답; 담당자 유다연 |

로그인하면 서버가 JWT 토큰을 발급하고, 인증이 필요한 API는 서버에서 토큰을 검증합니다.

## 🧰 개발 환경 준비

| 도구 | 설치 기준 | 확인 명령 |
|---|---|---|
| Node.js · npm | Node.js 24, npm 11 | `node -v`, `npm -v` |
| Java | JDK 17 | `java -version` |
| Maven | 3.9 계열 (확인 환경 3.9.16) | `mvn -v` |
| Docker Desktop · Compose | Docker Desktop 실행, Docker Compose v2 | `docker --version`, `docker compose version` |
| MySQL | Docker 이미지 `mysql:8.0` 사용 | `docker compose ps` |

명령은 Windows PowerShell 기준입니다. 각 팀원의 PC에서 저장소를 받은 뒤 저장소 폴더를 열고 실행합니다. Node.js는 React 개발 서버와 빌드에 필요하며, JDK와 Maven은 Spring Boot 서버에 필요합니다.

Node.js는 [공식 다운로드](https://nodejs.org/)에서 24 계열을 설치합니다. Git Bash에서 저장소를 받을 때는 다음을 실행합니다.

```bash
git clone --branch develop https://github.com/smart-atten/smart-attendance.git
cd smart-attendance
```

## 🐳 로컬 DB 실행

Docker Desktop을 실행하고 저장소 루트에서 최초 한 번 환경 파일을 만듭니다.

```powershell
Copy-Item .env.example .env
```

`.env`를 열어 `DB_PASSWORD`와 `MYSQL_ROOT_PASSWORD`를 각자 설정하세요. 두 값은 다르게 설정하고, 영문자·숫자로만 구성해 입력합니다. `.env`는 Git에 올리지 않습니다. DB는 `localhost:3307`, DB 이름과 계정은 `attendance`입니다. 3307 포트가 이미 사용 중이면 `compose.yaml`과 백엔드의 DB 주소를 함께 조정해야 합니다.

비밀번호를 설정한 뒤 DB를 시작합니다.

```powershell
docker compose up -d
```

처음 생성한 빈 DB에는 스키마, 가상 데이터, 강좌 원본 목록이 순서대로 자동 적용됩니다. 기존 볼륨에는 자동으로 다시 실행되지 않으며, 각 PC의 DB는 서로 동기화되지 않습니다. `docker compose stop`은 DB를 정지하고 데이터 볼륨은 유지합니다. 볼륨을 삭제하면 저장된 데이터도 삭제됩니다.

팀에서 Git으로 공유한 DB 변경을 기존 로컬 DB에 적용하려면 저장소 루트에서 Git Bash로 실행합니다.

```bash
git pull origin develop
docker compose up -d
bash tools/db-update.sh
```

적용 기록은 각 DB의 `db_migrations`에 남으며 이미 적용한 파일은 건너뜁니다. 팀이 추가하는 변경은 `backend/src/main/resources/db-updates/`에 `001_설명.sql` 형식의 영문 파일명으로 추가합니다. 이미 적용된 파일을 수정하지 말고 새 번호의 파일을 추가하세요. 이 명령은 Git에 공유된 SQL만 적용하며 다른 사람의 로컬 DB를 자동으로 복사하지 않습니다. 대량 변경 전에는 DB를 백업하세요.

## ▶ 실행 방법

**백엔드:** DB를 실행한 뒤 별도 PowerShell 창에서 실행합니다. 서버가 저장소 루트의 `.env`를 읽습니다.

```powershell
cd backend
mvn spring-boot:run "-Dspring-boot.run.profiles=dev"
```

**프런트엔드:** Node.js 설치 후 저장소 루트에서 실행합니다.

```powershell
npm ci
npm run dev
```

브라우저에서 Vite가 안내하는 주소(기본 `http://localhost:5173`)를 엽니다. 개발 환경의 `/api` 요청은 `127.0.0.1:8080`으로 전달됩니다. 서버와 DB를 함께 실행한 뒤 로컬 테스트 계정으로 로그인하면 시간표와 출결을 확인할 수 있습니다. 테스트 계정과 상세 API는 [개발 환경 안내](docs/DEVELOPMENT.md)를 확인하세요.

### Git Bash 실행

저장소 루트에서 환경 파일을 만듭니다. `.env`가 이미 있으면 복사하지 않습니다.

```bash
cp -n .env.example .env
```

`.env`에 비밀번호 두 개를 입력한 다음 `docker compose up -d`를 실행합니다.

별도 Git Bash 창에서 백엔드를 실행합니다.

```bash
cd backend
mvn spring-boot:run -Dspring-boot.run.profiles=dev
```

또 다른 창에서 저장소 루트로 이동해 `npm ci` 후 `npm run dev`를 실행합니다.

### macOS + Colima 실행

Docker Desktop 대신 Colima, Docker CLI와 Compose 플러그인을 사용합니다. Homebrew 설치 후 다음을 실행합니다.

```bash
brew install colima docker docker-compose
mkdir -p ~/.docker/cli-plugins
ln -s "$(brew --prefix)/opt/docker-compose/bin/docker-compose" ~/.docker/cli-plugins/docker-compose
colima start
docker context use colima
docker compose version
```

이미 `~/.docker/cli-plugins/docker-compose`가 있으면 기존 파일을 확인하고 링크 생성은 생략합니다. 프로젝트를 복제한 후 `cp -n .env.example .env`, `.env`의 비밀번호 설정, `docker compose up -d`를 실행합니다. 백엔드와 프런트 명령은 위 안내와 같습니다. DB 업데이트 스크립트는 Git Bash의 `sha256sum` 또는 macOS의 `shasum`을 사용합니다.

## 🌿 브랜치 운영

개발 작업은 `develop`에서 기능별 브랜치를 만들어 진행하고, PR로 `develop`에 합친 뒤 `main`에 반영하는 방식을 사용합니다. 저장소의 기본 브랜치 및 병합 권한은 저장소 관리자 설정이 필요합니다.

| 용도 | 이름 예시 | 포함할 작업 |
|---|---|---|
| 기능 개발 | `feature/timetable/grid` | 관련 화면, API, 서버와 필요한 DB 변경 |
| 공통 뼈대 | `feature/common/foundation` | 공통 프런트·서버·DB 설정 |
| 문서 정리 | `docs/readme-filetree` | README, 파일 트리와 개발 안내 |
| 수정 | `fix/timetable/layout` | 해당 기능의 오류 수정 |

```bash
git switch develop
git pull origin develop
git switch -c feature/timetable/grid
```

작업 후 커밋하고 원격 브랜치를 push한 다음 GitHub에서 PR을 생성합니다. 기본 브랜치는 `develop`이며 `main`과 `develop`에 적용되는 보호 규칙은 저장소 관리자 설정에서 확인합니다.
