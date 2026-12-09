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

    @Test
    void updateSettingsSavesPushEnabledForLoggedInStudent() {
        StudentDataRepository repository = mock(StudentDataRepository.class);
        CurrentUser current = mock(CurrentUser.class);
        when(current.require()).thenReturn(new JwtTokenService.AuthUser(3L, "20222267"));
        when(repository.updatePushEnabled(3L, true)).thenReturn(1);

        var saved = new StudentService(current, repository).updateSettings(new ApiContracts.SettingsRequest(true));

        assertTrue(saved.pushEnabled());
        verify(repository).updatePushEnabled(3L, true);
    }

    @Test
    void updateSettingsRejectsMissingStudent() {
        StudentDataRepository repository = mock(StudentDataRepository.class);
        CurrentUser current = mock(CurrentUser.class);
        when(current.require()).thenReturn(new JwtTokenService.AuthUser(99L, "x"));
        when(repository.updatePushEnabled(99L, false)).thenReturn(0);

        var error = assertThrows(org.springframework.web.server.ResponseStatusException.class,
            () -> new StudentService(current, repository).updateSettings(new ApiContracts.SettingsRequest(false)));
        assertEquals(401, error.getStatusCode().value());
    }
}
