package kr.ac.bu.attendance;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.time.LocalDateTime;
import org.junit.jupiter.api.Test;

class AttendanceStatusTest {
    @Test
    void classifiesCheckInAndMissingRecords() {
        LocalDateTime start = LocalDateTime.of(2026, 9, 7, 9, 0);
        LocalDateTime end = start.plusHours(2);
        assertEquals("PRESENT", TimetableService.attendanceStatus(start, end, start, end));
        assertEquals("PRESENT", TimetableService.attendanceStatus(start, end, start.plusMinutes(10), end));
        assertEquals("LATE", TimetableService.attendanceStatus(start, end, start.plusMinutes(10).plusSeconds(1), end));
        assertEquals("PENDING", TimetableService.attendanceStatus(start, end, null, end.minusSeconds(1)));
        assertEquals("ABSENT", TimetableService.attendanceStatus(start, end, null, end));
    }
}
