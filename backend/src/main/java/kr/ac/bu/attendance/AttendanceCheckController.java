package kr.ac.bu.attendance;

import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
class AttendanceCheckController {
    private final AttendanceCheckService service;
    AttendanceCheckController(AttendanceCheckService service) { this.service = service; }

    record CheckRequest(String type) {}

    @PostMapping("/attendance/{sessionId}/check-in")
    ApiContracts.CheckInResult checkIn(@PathVariable long sessionId) { return service.checkIn(sessionId); }

    /** type: MID(중간체크) | EXIT(퇴실체크) | AUTH(인증출석 요청) */
    @PostMapping("/attendance/{sessionId}/checks")
    AttendanceCheckService.CheckResult recordCheck(@PathVariable long sessionId, @RequestBody CheckRequest request) {
        return service.recordCheck(sessionId, request == null ? null : request.type());
    }

    @GetMapping("/me/attendance-checks")
    List<AttendanceCheckService.CheckResult> getMyChecks() { return service.getMyChecks(); }
}
