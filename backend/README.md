# 백엔드 구조

Spring Boot 서버와 MySQL을 사용합니다. 로그인하면 JWT 토큰을 발급하고, 토큰으로 확인한 학생의 데이터를 조회·저장합니다.

| 담당 | 기능 | 주요 코드 |
|---|---|---|
| 유다연 | 공통·홈 | `StudentController`, `StudentService`, `AttendanceCheckController`, `AttendanceCheckService`, `ApiContracts` |
| 이은아 | 시간표·출결 | `TimetableController`, `TimetableService`, `StudentDataRepository` |
| 김건우 | Q&A·FAQ | `PostController`, `PostService`, `PostRepository` |
| 박지연 | 공지·설정·더보기 | `PostController`, `StudentController` 및 각 서비스·저장소 |
| 유다연 | 로그인 | `auth/` |

## 서버 파일 트리

```text
📁 backend/
├── 📁 src/
│   ├── 📁 main/
│   │   ├── 📁 java/
│   │   │   └── 📁 kr/
│   │   │       └── 📁 ac/
│   │   │           └── 📁 bu/
│   │   │               └── 📁 attendance/
│   │   │                   ├── 📁 auth/ — 로그인 · 유다연
│   │   │                   │   ├── 📄 AuthController.java
│   │   │                   │   ├── 📄 AuthService.java
│   │   │                   │   ├── 📄 CurrentUser.java — 로그인한 사용자 확인
│   │   │                   │   ├── 📄 JwtTokenService.java — 로그인 토큰 발급·검증
│   │   │                   │   ├── 📄 PasswordConfig.java
│   │   │                   │   ├── 📄 PasswordService.java
│   │   │                   │   └── 📄 UserCredentialsRepository.java
│   │   │                   ├── 📄 ApiContracts.java
│   │   │                   ├── 📄 ApiErrors.java
│   │   │                   ├── 📄 AttendanceApplication.java
│   │   │                   ├── 📄 AttendanceCheckController.java — 출석·중간·퇴실체크 API
│   │   │                   ├── 📄 AttendanceCheckRepository.java — 출석·중간·퇴실체크 DB 접근
│   │   │                   ├── 📄 AttendanceCheckService.java — 출석·중간·퇴실체크 서비스
│   │   │                   ├── 📄 DevelopmentTimetableController.java — 개발용 조회 · 이은아
│   │   │                   ├── 📄 NotificationController.java — 알림 API · 박지연
│   │   │                   ├── 📄 NotificationRepository.java — 알림 DB 접근 · 박지연
│   │   │                   ├── 📄 NotificationService.java — 알림 서비스 · 박지연
│   │   │                   ├── 📄 PendingFeature.java
│   │   │                   ├── 📄 PostAttachmentStorage.java — 첨부 사진 저장
│   │   │                   ├── 📄 PostController.java — 게시판 API · 김건우/박지연
│   │   │                   ├── 📄 PostRepository.java — 게시판 DB 접근 · 김건우/박지연
│   │   │                   ├── 📄 PostService.java — 게시판 서비스 · 김건우/박지연
│   │   │                   ├── 📄 StudentController.java — 학생·설정 API · 공통/박지연
│   │   │                   ├── 📄 StudentDataRepository.java — 학생·수강·출결 DB 조회 · 공통/이은아
│   │   │                   ├── 📄 StudentService.java — 학생·설정 서비스 · 공통/박지연
│   │   │                   ├── 📄 TimetableController.java — 시간표·출결 API · 이은아
│   │   │                   └── 📄 TimetableService.java — 시간표·출결 서비스 · 이은아
│   │   └── 📁 resources/
│   │       ├── 📁 catalog/ — 강좌 원본 목록
│   │       │   ├── 📄 course_catalog_01.sql
│   │       │   ├── 📄 course_catalog_02.sql
│   │       │   ├── 📄 course_catalog_03.sql
│   │       │   └── 📄 course_catalog_04.sql
│   │       ├── 📁 db-updates/ — 번호 순서대로 적용하는 DB 변경
│   │       │   ├── 📄 001_student_constraints.sql
│   │       │   ├── 📄 002_user_student_type.sql
│   │       │   ├── 📄 003_design_constraints_indexes.sql
│   │       │   ├── 📄 004_demo_attendance.sql
│   │       │   ├── 📄 005_demo_checkin_events.sql
│   │       │   ├── 📄 006_demo_student_passwords.sql
│   │       │   ├── 📄 007_attendance_check_types.sql
│   │       │   ├── 📄 008_demo_past_terms.sql
│   │       │   ├── 📄 009_attendance_inquiries.sql
│   │       │   ├── 📄 010_demo_past_attendance.sql
│   │       │   ├── 📄 011_current_term_calendar.sql
│   │       │   ├── 📄 012_demo_current_present.sql
│   │       │   └── 📄 013_demo_cyber_course.sql
│   │       ├── 📄 application-dev.properties
│   │       ├── 📄 application.properties
│   │       ├── 📄 demo-data.sql — 테스트 데이터
│   │       ├── 📄 demo-timetable.sql — 예시 시간표
│   │       └── 📄 schema.sql — DB 테이블 구조
│   └── 📁 test/
│       └── 📁 java/
│           └── 📁 kr/
│               └── 📁 ac/
│                   └── 📁 bu/
│                       └── 📁 attendance/
│                           ├── 📁 auth/ — 로그인 · 유다연
│                           │   ├── 📄 AuthServiceTest.java
│                           │   ├── 📄 JwtTokenServiceTest.java
│                           │   └── 📄 PasswordServiceTest.java
│                           ├── 📄 AttendanceCalendarIntegrationTest.java
│                           ├── 📄 AttendanceCheckServiceTest.java
│                           ├── 📄 AttendanceStatusTest.java
│                           ├── 📄 DatabaseReadIntegrationTest.java
│                           ├── 📄 PostServiceTest.java
│                           ├── 📄 StudentServiceTest.java
│                           └── 📄 TimetableServiceTest.java
├── 📄 pom.xml
└── 📄 README.md — 백엔드 구조
```

## DB 연결 구조

`Controller`가 요청을 받고, 같은 기능의 `Service`가 처리한 뒤 `Repository`가 DB에 접근합니다.

| 담당 | 서버 파일 | 관련 DB |
|---|---|---|
| 유다연 · 공통·홈 | `StudentController.java` → `StudentService.java` → `StudentDataRepository.java` | `users` |
| 이은아 · 시간표·출결 | `TimetableController.java` → `TimetableService.java` → `StudentDataRepository.java` | `enrollments`, `course_offerings`, `courses`, `schedule_slots`, `class_sessions`, `attendance_records` |
| 김건우 · Q&A·FAQ | `PostController.java` → `PostService.java` → `PostRepository.java` | `posts`, `post_attachments` |
| 박지연 · 공지·설정·더보기 | `PostController.java`, `StudentController.java` → 각 서비스와 저장소 | `posts`, `users` |
| 유다연 · 로그인 | `auth/AuthController.java` → `auth/AuthService.java` → `auth/UserCredentialsRepository.java`, `auth/PasswordService.java` | `users` |

출석·중간·퇴실체크는 `AttendanceCheckController.java` → `AttendanceCheckService.java` → `AttendanceCheckRepository.java` 순서로 처리합니다.

`schema.sql`은 테이블 구조, `demo-data.sql`은 팀원 학번과 예시 수강, `catalog/` SQL은 강좌 원본, `demo-timetable.sql`은 예시 시간표를 담습니다. Docker가 빈 볼륨을 최초 생성할 때 적용하며 기존 DB에는 다시 적용되지 않습니다.

`/api/dev/students/...`는 `dev` 프로필에서 DB를 확인하기 위한 로컬 전용 조회 API입니다. API 계약과 실행법은 [프로젝트 README](../README.md)를 참고하세요.
