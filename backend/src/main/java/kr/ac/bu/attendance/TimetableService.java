package kr.ac.bu.attendance;

import java.util.List;
import org.springframework.stereotype.Service;
import java.util.Map;
import java.util.LinkedHashMap;
import java.util.ArrayList;
import java.sql.Timestamp;
import java.sql.Time;
import java.sql.Date;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import kr.ac.bu.attendance.auth.CurrentUser;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

@Service
class TimetableService {
    private final StudentDataRepository repository;
    private final CurrentUser currentUser;
    private static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");
    TimetableService(StudentDataRepository repository, CurrentUser currentUser) { this.repository = repository; this.currentUser = currentUser; }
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
    List<ApiContracts.Course> getMyTimetable(int year, String term) {
        long userId = currentUser.require().userId();
        var courses = new LinkedHashMap<Long, ApiContracts.Course>();
        for (Map<String, Object> row : repository.findTimetable(userId, year, term)) {
            long offeringId = ((Number) row.get("offering_id")).longValue();
            ApiContracts.Course course = courses.computeIfAbsent(offeringId, id -> new ApiContracts.Course(
                String.valueOf(id), (String) row.get("course_code"), (String) row.get("course_name"),
                ((Number) row.get("academic_year")).intValue(), (String) row.get("term_code"),
                (String) row.get("section_code"), (String) row.get("instructor_name"),
                (String) row.get("delivery_type"), new ArrayList<>()));
            if (row.get("slot_id") != null) {
                course.slots().add(new ApiContracts.TimeSlot(String.valueOf(row.get("slot_id")),
                    ((Number) row.get("weekday")).intValue(), toLocalTime(row.get("start_time")),
                    toLocalTime(row.get("end_time")), (String) row.get("room")));
            }
        }
        return List.copyOf(courses.values());
    }
    List<ApiContracts.Attendance> getMyAttendance(Long offeringId) {
        long userId = currentUser.require().userId();
        LocalDateTime now = LocalDateTime.now(SEOUL);
        return repository.findAttendance(userId, offeringId).stream().map(row -> {
            LocalDateTime start = toLocalDateTime(row.get("starts_at"));
            LocalDateTime end = toLocalDateTime(row.get("ends_at"));
            LocalDateTime checked = toLocalDateTime(row.get("checked_in_at"));
            return new ApiContracts.Attendance(String.valueOf(row.get("session_id")), String.valueOf(row.get("offering_id")),
                (String) row.get("course_name"), toLocalDate(row.get("session_date")), ((Number) row.get("week_no")).intValue(),
                atSeoul(start), atSeoul(end), atSeoul(toLocalDateTime(row.get("checkin_open_at"))),
                atSeoul(toLocalDateTime(row.get("checkin_close_at"))), atSeoul(checked), attendanceStatus(start, end, checked, now));
        }).toList();
    }
    private static LocalTime toLocalTime(Object value) {
        if (value instanceof LocalTime time) return time;
        if (value instanceof Time time) return time.toLocalTime();
        return LocalTime.parse(value.toString());
    }
    private static LocalDate toLocalDate(Object value) {
        if (value instanceof LocalDate date) return date;
        if (value instanceof Date date) return date.toLocalDate();
        return LocalDate.parse(value.toString());
    }
    private static OffsetDateTime atSeoul(LocalDateTime value) {
        return value == null ? null : value.atZone(SEOUL).toOffsetDateTime();
    }
    ApiContracts.CheckInResult checkIn(long sessionId) { throw PendingFeature.exception(); }
}
