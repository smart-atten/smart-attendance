package kr.ac.bu.attendance;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import kr.ac.bu.attendance.auth.CurrentUser;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/**
 * 홈 체크 패널 처리.
 * - 출석체크: 출석 가능 시간(checkin_open_at~checkin_close_at)에만. 시작 10분 이후면 지각.
 * - 중간체크: 출석한 뒤 수업 시간(시작~종료)에만.
 * - 퇴실체크: 출석한 뒤 시작~종료 10분 후까지.
 * - 인증출석: 지각·결석한 회차에 대한 요청 기록. 출결 상태는 바꾸지 않습니다(교수 승인은 별도).
 */
@Service
class AttendanceCheckService {
    static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");
    static final String CHECKIN = "CHECKIN_ATTEMPT";
    static final Map<String, String> CHECK_TYPES = Map.of("MID", "MID_CHECK", "EXIT", "EXIT_CHECK", "AUTH", "AUTH_REQUEST");

    record CheckResult(String sessionId, String type, OffsetDateTime checkedAt) {}

    private final AttendanceCheckRepository repository;
    private final CurrentUser currentUser;
    private final Clock clock;

    @Autowired
    AttendanceCheckService(AttendanceCheckRepository repository, CurrentUser currentUser) {
        this(repository, currentUser, Clock.system(SEOUL));
    }

    AttendanceCheckService(AttendanceCheckRepository repository, CurrentUser currentUser, Clock clock) {
        this.repository = repository;
        this.currentUser = currentUser;
        this.clock = clock;
    }

    @Transactional(noRollbackFor = ResponseStatusException.class)
    ApiContracts.CheckInResult checkIn(long sessionId) {
        long userId = currentUser.require().userId();
        var times = findSession(userId, sessionId);
        var record = repository.lockRecord(times.enrollmentId(), sessionId);
        LocalDateTime now = LocalDateTime.now(clock);

        if (repository.findSuccessfulChecks(record.attendanceId()).containsKey(CHECKIN)) {
            throw conflict("이미 출석 처리된 강의입니다.");
        }
        if (now.isBefore(times.startsAt()) || now.isBefore(times.checkinOpenAt())
                || !now.isBefore(times.endsAt()) || !now.isBefore(times.checkinCloseAt())) {
            repository.insertEvent(record.attendanceId(), userId, CHECKIN, false, record.status(), record.status(), "출석 가능 시간 아님", now);
            throw conflict("출석 가능 시간이 아닙니다.");
        }
        String status = TimetableService.attendanceStatus(times.startsAt(), times.endsAt(), now, now);
        repository.updateStatus(record.attendanceId(), status);
        repository.insertEvent(record.attendanceId(), userId, CHECKIN, true, record.status(), status, null, now);
        return new ApiContracts.CheckInResult(String.valueOf(sessionId), status, atSeoul(now));
    }

    @Transactional
    CheckResult recordCheck(long sessionId, String type) {
        String eventType = type == null ? null : CHECK_TYPES.get(type.trim().toUpperCase());
        if (eventType == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "체크 종류는 MID, EXIT, AUTH 중 하나여야 합니다.");
        long userId = currentUser.require().userId();
        var times = findSession(userId, sessionId);
        var record = repository.lockRecord(times.enrollmentId(), sessionId);
        LocalDateTime now = LocalDateTime.now(clock);
        var done = repository.findSuccessfulChecks(record.attendanceId());

        if (done.containsKey(eventType)) throw conflict(switch (eventType) {
            case "MID_CHECK" -> "이미 중간체크했습니다.";
            case "EXIT_CHECK" -> "이미 퇴실체크했습니다.";
            default -> "이미 인증출석을 요청했습니다.";
        });
        LocalDateTime checkedInAt = done.get(CHECKIN);
        switch (eventType) {
            case "MID_CHECK" -> {
                if (checkedInAt == null) throw conflict("출석체크를 먼저 해 주세요.");
                if (now.isBefore(times.startsAt()) || now.isAfter(times.endsAt())) throw conflict("수업 시간에만 중간체크할 수 있습니다.");
            }
            case "EXIT_CHECK" -> {
                if (checkedInAt == null) throw conflict("출석체크를 먼저 해 주세요.");
                if (now.isBefore(times.startsAt()) || now.isAfter(times.endsAt().plusMinutes(10))) {
                    throw conflict("퇴실체크는 수업 시작부터 종료 10분 후까지 할 수 있습니다.");
                }
            }
            default -> {
                String status = TimetableService.attendanceStatus(times.startsAt(), times.endsAt(), checkedInAt, now);
                if (!"LATE".equals(status) && !"ABSENT".equals(status)) {
                    throw conflict("지각·결석한 강의만 인증출석을 요청할 수 있습니다.");
                }
            }
        }
        repository.insertEvent(record.attendanceId(), userId, eventType, true, record.status(), record.status(), null, now);
        return new CheckResult(String.valueOf(sessionId), type.trim().toUpperCase(), atSeoul(now));
    }

    List<CheckResult> getMyChecks() {
        long userId = currentUser.require().userId();
        var typeByEvent = Map.of("MID_CHECK", "MID", "EXIT_CHECK", "EXIT", "AUTH_REQUEST", "AUTH");
        return repository.findStudentChecks(userId).stream().map(row -> new CheckResult(
            String.valueOf(row.get("session_id")), typeByEvent.get((String) row.get("event_type")),
            atSeoul(toLocal(row.get("checked_at"))))).toList();
    }

    private AttendanceCheckRepository.SessionTimes findSession(long userId, long sessionId) {
        return repository.findSessionForStudent(userId, sessionId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "수강 중인 강의의 회차가 아닙니다."));
    }

    private static ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }

    private static LocalDateTime toLocal(Object value) {
        if (value instanceof LocalDateTime dateTime) return dateTime;
        if (value instanceof Timestamp timestamp) return timestamp.toLocalDateTime();
        return null;
    }

    private static OffsetDateTime atSeoul(LocalDateTime value) {
        return value == null ? null : value.atZone(SEOUL).toOffsetDateTime();
    }
}
