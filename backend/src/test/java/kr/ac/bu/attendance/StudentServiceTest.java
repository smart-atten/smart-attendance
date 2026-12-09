package kr.ac.bu.attendance;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.util.List;
import java.util.Map;
import kr.ac.bu.attendance.auth.CurrentUser;
import kr.ac.bu.attendance.auth.JwtTokenService;
import org.junit.jupiter.api.Test;

class StudentServiceTest {
    @Test
    void termsComeFromLoggedInStudentEnrollments() {
        StudentDataRepository repository = mock(StudentDataRepository.class);
        CurrentUser current = mock(CurrentUser.class);
        when(current.require()).thenReturn(new JwtTokenService.AuthUser(3L, "20222267"));
        when(repository.findTerms(3L)).thenReturn(List.of(
            Map.of("academic_year", 2026, "term_code", "2"), Map.of("academic_year", (short) 2025, "term_code", "1")));

        var terms = new StudentService(current, repository).getMyTerms();

        assertEquals(List.of(new StudentService.Term(2026, "2"), new StudentService.Term(2025, "1")), terms);
    }
}
