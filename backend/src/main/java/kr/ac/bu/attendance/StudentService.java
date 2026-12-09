package kr.ac.bu.attendance;

import java.util.List;
import java.util.Map;
import kr.ac.bu.attendance.auth.CurrentUser;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
class StudentService {
    private final CurrentUser currentUser;
    private final StudentDataRepository studentRepository;

    StudentService(CurrentUser currentUser, StudentDataRepository studentRepository) {
        this.currentUser = currentUser;
        this.studentRepository = studentRepository;
    }

    ApiContracts.Student getCurrentStudent() {
        long userId = currentUser.require().userId();
        Map<String, Object> row = studentRepository.findStudent(userId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다."));
        return new ApiContracts.Student(String.valueOf(row.get("user_id")), (String) row.get("student_no"),
            (String) row.get("display_name"), (String) row.get("role"), Boolean.TRUE.equals(toBoolean(row.get("push_enabled"))));
    }

    record Term(int academicYear, String termCode) {}

    List<Term> getMyTerms() {
        long userId = currentUser.require().userId();
        return studentRepository.findTerms(userId).stream()
            .map(row -> new Term(((Number) row.get("academic_year")).intValue(), (String) row.get("term_code")))
            .toList();
    }

    ApiContracts.Settings updateSettings(ApiContracts.SettingsRequest request) { throw PendingFeature.exception(); }

    private static Boolean toBoolean(Object value) {
        if (value instanceof Boolean b) return b;
        if (value instanceof Number n) return n.intValue() != 0;
        return false;
    }
}
