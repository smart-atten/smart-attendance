package kr.ac.bu.attendance;

import java.util.List;
import org.springframework.stereotype.Service;
import java.util.Map;
import java.util.LinkedHashMap;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.time.ZoneId;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@Service
class TimetableService {
    private final StudentDataRepository repository;
    TimetableService(StudentDataRepository repository) { this.repository = repository; }
    List<Map<String, Object>> getDevelopmentAttendance(String studentNo, Long offeringId) {
        long userId = repository.findStudentId(studentNo)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Student not found"));
        LocalDateTime now = LocalDateTime.now(ZoneId.of("Asia/Seoul"));
        return repository.findAttendance(userId, offeringId).stream().map(row -> {
            Map<String, Object> result = new LinkedHashMap<>(row);
            LocalDateTime startsAt = toLocalDateTime(row.get("starts_at"));
            LocalDateTime endsAt = toLocalDateTime(row.get("ends_at"));
            LocalDateTime checked = toLocalDateTime(row.get("checked_in_at"));
            result.put("status", attendanceStatus(startsAt, endsAt, checked, now));
            return result;
        }).toList();
    }
    private static LocalDateTime toLocalDateTime(Object value) {
        if (value == null) return null;
        if (value instanceof LocalDateTime dateTime) return dateTime;
        if (value instanceof Timestamp timestamp) return timestamp.toLocalDateTime();
        throw new IllegalArgumentException("Unsupported date-time value");
    }
    static String attendanceStatus(LocalDateTime startsAt, LocalDateTime endsAt, LocalDateTime checkedAt, LocalDateTime now) {
        if (checkedAt != null) return checkedAt.isAfter(startsAt.plusMinutes(10)) ? "LATE" : "PRESENT";
        return now.isBefore(endsAt) ? "PENDING" : "ABSENT";
    }
    List<ApiContracts.Course> getMyTimetable(int year, String term) { throw PendingFeature.exception(); }
    List<ApiContracts.Attendance> getMyAttendance(Long offeringId) { throw PendingFeature.exception(); }
    ApiContracts.CheckInResult checkIn(long sessionId) { throw PendingFeature.exception(); }
}
