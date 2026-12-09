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

    /** 전체 푸시 알림 여부(users.push_enabled)를 저장합니다. 세부 알림 항목은 기기(브라우저)에 저장합니다. */
    ApiContracts.Settings updateSettings(ApiContracts.SettingsRequest request) {
        if (request == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "설정 값을 보내 주세요.");
        long userId = currentUser.require().userId();
        if (studentRepository.updatePushEnabled(userId, request.pushEnabled()) == 0) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다.");
        }
        return new ApiContracts.Settings(request.pushEnabled());
    }

    private static Boolean toBoolean(Object value) {
        if (value instanceof Boolean b) return b;
        if (value instanceof Number n) return n.intValue() != 0;
        return false;
    }
}
