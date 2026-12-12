package kr.ac.bu.attendance;

import java.util.List;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/posts")
class PostController {
    private static final String DEV_STUDENT_HEADER = "X-Dev-Student-No";

    private final PostService service;
    PostController(PostService service) { this.service = service; }

    @GetMapping
    List<ApiContracts.Post> getPosts(
        @RequestParam(required = false) String type,
        @RequestParam(required = false) Boolean faq,
        @RequestParam(required = false) String query,
        @RequestParam(required = false) Boolean mine,
        @RequestParam(required = false) Boolean answered,
        @RequestHeader(value = DEV_STUDENT_HEADER, required = false) String devStudentNo
    ) {
        if (Boolean.TRUE.equals(mine)) {
            return service.getMyPosts(devStudentNo, type, answered);
        }
        return service.getPosts(type, faq, query);
    }

    @GetMapping("/{postId}")
    ApiContracts.Post getPost(@PathVariable long postId) {
        return service.getPost(postId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    ApiContracts.Post createPost(
        @RequestBody ApiContracts.CreatePostRequest request,
        @RequestHeader(value = DEV_STUDENT_HEADER, required = false) String devStudentNo
    ) {
        return service.createPost(devStudentNo, request);
    }

    @PostMapping(value = "/{postId}/attachments", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    List<ApiContracts.PostAttachment> uploadAttachments(
        @PathVariable long postId,
        @RequestParam("files") List<MultipartFile> files,
        @RequestHeader(value = DEV_STUDENT_HEADER, required = false) String devStudentNo
    ) {
        return service.addAttachments(devStudentNo, postId, files);
    }

    @GetMapping("/{postId}/attachments/{attachmentId}")
    ResponseEntity<Resource> downloadAttachment(@PathVariable long postId, @PathVariable long attachmentId) {
        PostService.AttachmentDownload download = service.getAttachment(postId, attachmentId);
        return ResponseEntity.ok()
            .contentType(MediaType.parseMediaType(download.mimeType()))
            .header(HttpHeaders.CONTENT_DISPOSITION, "inline")
            .body(download.resource());
    }

    @DeleteMapping("/{postId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deletePost(
        @PathVariable long postId,
        @RequestHeader(value = DEV_STUDENT_HEADER, required = false) String devStudentNo
    ) {
        service.deletePost(devStudentNo, postId);
    }
}
