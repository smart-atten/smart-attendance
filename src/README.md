# 프런트엔드 구조

React 애플리케이션은 저장소 루트의 `src/`에 있습니다. 별도의 `frontend/` 폴더는 현재 없습니다. 실행 방법은 [프로젝트 README](../README.md#-실행-방법)를 확인하세요.

## 담당 화면

| 파트 | 담당 | 경로 | 화면 파일 |
|---|---|---|---|
| 공통 레이아웃·홈·도메인 | 유다연 | `/` | `components/Navbar.jsx`, `pages/Home.jsx`, `domain/` |
| 시간표·출결조회 | 이은아 | `/timetable` | `pages/TimetablePage.jsx`, `pages/Timetable.jsx` |
| Q&A·FAQ | 김건우 | `/qna` | `pages/QnA.jsx` |
| 공지·환경설정·더보기 | 박지연 | `/notice`, `/settings`, `/more` | `pages/Notice.jsx`, `pages/Settings.jsx`, `pages/More.jsx` |
| 로그인·인증 | 유다연 | `/login` | `pages/Login.jsx`, `auth/` |

## 현재 파일 트리

```text
📁 src/
├── 📁 api/
│   └── 📄 apiClient.js — 공통 API 요청
├── 📁 auth/
│   ├── 📄 AuthProvider.jsx — 로그인 상태·JWT 보관 · 유다연
│   ├── 📄 RequireAuth.jsx — 로그인 필요 경로 보호 · 유다연
│   ├── 📄 token.js — 토큰 저장·만료 확인 · 유다연
│   └── 📄 useAuth.js — 로그인 정보 훅 · 유다연
├── 📁 assets/
│   ├── 📁 attendance/ — 출결 상세 아이콘 · 이은아
│   ├── 📄 hero.png
│   ├── 📄 react.svg
│   └── 📄 vite.svg
├── 📁 components/
│   ├── 📁 attendance/
│   │   └── 📄 AttendanceDetail.jsx — 출결 상세 화면 · 이은아
│   └── 📄 Navbar.jsx — 공통 메뉴 · 유다연
├── 📁 domain/
│   ├── 📄 apiMappers.js — API 응답 → 도메인 규격 변환 · 유다연
│   ├── 📄 attendance.js
│   ├── 📄 post.js
│   ├── 📄 timetable.js
│   ├── 📄 timetableMapper.js — 시간표 데이터 변환 · 이은아
│   ├── 📄 timetableScale.js — 시간표 시간축 · 이은아
│   ├── 📄 timetableRequests.js — 시간표·출결 요청 · 이은아
│   ├── 📄 timetableSelection.js — 선택한 수업 시간 확인 · 이은아
│   ├── 📄 todaySchedule.js — 학기와 오늘 강의 계산
│   └── 📄 user.js
├── 📁 pages/
│   ├── 📄 Home.jsx — 홈 · 유다연
│   ├── 📄 Login.jsx — 로그인 · 유다연
│   ├── 📄 More.jsx — 더보기 · 박지연
│   ├── 📄 Notice.jsx — 공지 · 박지연
│   ├── 📄 QnA.jsx — Q&A·FAQ · 김건우
│   ├── 📄 Settings.jsx — 설정 · 박지연
│   ├── 📄 Timetable.jsx — 시간표 화면 · 이은아
│   └── 📄 TimetablePage.jsx — 시간표 데이터 조회 · 이은아
├── 📄 App.css
├── 📄 App.jsx — 공통 화면 연결 · 유다연
├── 📄 index.css
├── 📄 main.jsx
└── 📄 README.md — 프런트엔드 구조
```

## 연결 구조

화면 경로는 `App.jsx`, 메뉴는 `components/Navbar.jsx`에서 확인합니다. 서버 호출은 `api/apiClient.js`에 모여 있습니다. 각 담당자는 위 표의 화면 파일과 다음 공통 경로를 함께 확인합니다.

| 담당 | 화면 | 확인할 연결 파일 |
|---|---|---|
| 유다연 | `pages/Home.jsx` | `components/Navbar.jsx`, `domain/`, `api/apiClient.js` |
| 이은아 | `pages/TimetablePage.jsx`, `pages/Timetable.jsx` | `components/attendance/AttendanceDetail.jsx`, `domain/timetableRequests.js`, `domain/timetableMapper.js`, `domain/timetableScale.js`, `api/apiClient.js` |
| 김건우 | `pages/QnA.jsx` | `domain/post.js`, `api/apiClient.js` |
| 박지연 | `pages/Notice.jsx`, `pages/Settings.jsx`, `pages/More.jsx` | `domain/post.js`, `domain/user.js`, `api/apiClient.js` |

```text
App.jsx → TimetablePage.jsx → timetableRequests.js → apiClient.js → 시간표·출결 API → MySQL
                     ↓
             Timetable.jsx → AttendanceDetail.jsx
```

시간표는 로그인 상태에 따라 개발용 학생 API 또는 토큰을 사용하는 정식 API를 호출합니다. 현재 날짜의 학기 시간표를 조회합니다. 로그인 토큰으로 해당 학생의 시간표와 출결을 조회합니다. 출석 체크 기능은 구현이 필요합니다.

로그인 구현 후에는 공통 API 함수에 토큰을 전달하고, 서버가 검증한 학생의 수강 강좌와 출결만 반환하도록 연결합니다. 개발용 API는 snake_case 행을, 정식 API 계약은 `ApiContracts.java`의 camelCase 구조를 사용하므로 연결 시 형식에 맞춰야 합니다.
