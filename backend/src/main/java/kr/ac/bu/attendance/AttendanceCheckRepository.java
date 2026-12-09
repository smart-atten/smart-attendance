package kr.ac.bu.attendance;

import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/** 홈 체크 패널(출석·중간·퇴실·인증출석)의 저장과 조회. */
@Repository
class AttendanceCheckRepository {
    private final JdbcTemplate db;
    AttendanceCheckRepository(JdbcTemplate db) { this.db = db; }

    record SessionTimes(long enrollmentId, LocalDateTime startsAt, LocalDateTime endsAt,
                        LocalDateTime checkinOpenAt, LocalDateTime checkinCloseAt) {}
    record Record(long attendanceId, String status) {}

    /** 로그인한 학생이 수강 중인 과목의 회차만 찾습니다. */
    Optional<SessionTimes> findSessionForStudent(long userId, long sessionId) {
        return db.query("""
            SELECT e.enrollment_id, s.starts_at, s.ends_at, s.checkin_open_at, s.checkin_close_at
              FROM class_sessions s JOIN enrollments e ON e.offering_id = s.offering_id
             WHERE s.session_id = ? AND e.user_id = ?
            """, (rs, row) -> new SessionTimes(rs.getLong("enrollment_id"), toLocal(rs.getTimestamp("starts_at")),
                toLocal(rs.getTimestamp("ends_at")), toLocal(rs.getTimestamp("checkin_open_at")),
                toLocal(rs.getTimestamp("checkin_close_at"))), sessionId, userId).stream().findFirst();
    }

    /** 출결 기록이 없으면 만들고, 동시에 두 번 눌러도 한 번만 처리되도록 행을 잠급니다. */
    Record lockRecord(long enrollmentId, long sessionId) {
        db.update("INSERT IGNORE INTO attendance_records (enrollment_id, session_id) VALUES (?, ?)", enrollmentId, sessionId);
        return db.queryForObject("SELECT attendance_id, status FROM attendance_records WHERE enrollment_id = ? AND session_id = ? FOR UPDATE",
            (rs, row) -> new Record(rs.getLong("attendance_id"), rs.getString("status")), enrollmentId, sessionId);
    }

    /** 성공한 체크 종류별 첫 시각. */
    Map<String, LocalDateTime> findSuccessfulChecks(long attendanceId) {
        var result = new java.util.HashMap<String, LocalDateTime>();
        db.query("SELECT event_type, MIN(occurred_at) AS at FROM attendance_events WHERE attendance_id = ? AND outcome = 'SUCCESS' GROUP BY event_type",
            rs -> { result.put(rs.getString("event_type"), toLocal(rs.getTimestamp("at"))); }, attendanceId);
        return result;
    }

    void insertEvent(long attendanceId, long userId, String type, boolean success, String previousStatus,
                     String newStatus, String reason, LocalDateTime occurredAt) {
        db.update("""
            INSERT INTO attendance_events (attendance_id, actor_user_id, event_type, outcome, previous_status, new_status, reason, occurred_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """, attendanceId, userId, type, success ? "SUCCESS" : "FAILED", previousStatus, newStatus, reason, Timestamp.valueOf(occurredAt));
    }

    void updateStatus(long attendanceId, String status) {
        db.update("UPDATE attendance_records SET status = ? WHERE attendance_id = ?", status, attendanceId);
    }

    /** 내 회차별 중간·퇴실·인증출석 기록 (화면을 다시 열어도 버튼 색 유지용). */
    List<Map<String, Object>> findStudentChecks(long userId) {
        return db.queryForList("""
            SELECT a.session_id, ev.event_type, MIN(ev.occurred_at) AS checked_at
              FROM enrollments e JOIN attendance_records a ON a.enrollment_id = e.enrollment_id
              JOIN attendance_events ev ON ev.attendance_id = a.attendance_id
             WHERE e.user_id = ? AND ev.outcome = 'SUCCESS' AND ev.event_type IN ('MID_CHECK','EXIT_CHECK','AUTH_REQUEST')
             GROUP BY a.session_id, ev.event_type
             ORDER BY a.session_id
            """, userId);
    }

    private static LocalDateTime toLocal(Timestamp value) { return value == null ? null : value.toLocalDateTime(); }
}
