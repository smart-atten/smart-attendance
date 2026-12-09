package kr.ac.bu.attendance;

import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/me")
class StudentController {
    private final StudentService service;
    StudentController(StudentService service) { this.service = service; }
    @GetMapping ApiContracts.Student getCurrentStudent() { return service.getCurrentStudent(); }
    @GetMapping("/terms") java.util.List<StudentService.Term> getMyTerms() { return service.getMyTerms(); }
    @PatchMapping("/settings") ApiContracts.Settings updateSettings(@RequestBody ApiContracts.SettingsRequest request) { return service.updateSettings(request); }
}
