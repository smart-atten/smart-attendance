package kr.ac.bu.attendance;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.http.HttpStatus;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.server.ResponseStatusException;

class PostServiceTest {
    @TempDir
    Path tempDir;

    private PostRepository postRepository;
    private StudentDataRepository studentRepository;
    private PostAttachmentStorage attachmentStorage;
    private MockEnvironment environment;
    private PostService postService;

    @BeforeEach
    void setUp() {
        postRepository = mock(PostRepository.class);
        studentRepository = mock(StudentDataRepository.class);
        attachmentStorage = new PostAttachmentStorage(tempDir.toString());
        environment = new MockEnvironment();
        environment.setActiveProfiles("dev");
        postService = new PostService(postRepository, studentRepository, attachmentStorage, environment, noTokenUser());
    }

    @Test
    void getPostsMasksAnonymousAuthorAndMapsAttachmentsAndTimestamps() {
        LocalDateTime createdAt = LocalDateTime.of(2026, 11, 28, 14, 30, 0);
        LocalDateTime answeredAt = LocalDateTime.of(2026, 11, 28, 15, 0, 0);

        Map<String, Object> anonRow = new HashMap<>();
        anonRow.put("post_id", 10L);
        anonRow.put("author_id", 2L);
        anonRow.put("post_type", "QUESTION");
        anonRow.put("title", "비콘 연결 오류");
        anonRow.put("body", "강의실에서 비콘 인식이 안 됩니다.");
        anonRow.put("is_anonymous", true);
        anonRow.put("is_faq", false);
        anonRow.put("answer_body", "블루투스를 재시작해 주세요.");
        anonRow.put("answered_at", answeredAt);
        anonRow.put("created_at", createdAt);
        anonRow.put("author_display_name", null);

        Map<String, Object> namedRow = new HashMap<>();
        namedRow.put("post_id", 11L);
        namedRow.put("author_id", 3L);
        namedRow.put("post_type", "QUESTION");
        namedRow.put("title", "지난 학기 출결 조회");
        namedRow.put("body", "이전 학기 기록 확인 방법");
        namedRow.put("is_anonymous", false);
        namedRow.put("is_faq", true);
        namedRow.put("answer_body", null);
        namedRow.put("answered_at", null);
        namedRow.put("created_at", createdAt);
        namedRow.put("author_display_name", "김건우");

        Map<String, Object> attachmentRow = Map.of(
            "attachment_id", 5L,
            "post_id", 10L,
            "original_name", "screen.png",
            "storage_key", "abc.png",
            "mime_type", "image/png",
            "size_bytes", 128L
        );

        when(postRepository.findPosts("QUESTION", null, null)).thenReturn(List.of(anonRow, namedRow));
        when(postRepository.findAttachmentsByPostIds(List.of(10L, 11L))).thenReturn(List.of(attachmentRow));

        List<ApiContracts.Post> posts = postService.getPosts("QUESTION", null, null);

        assertEquals(2, posts.size());

        ApiContracts.Post first = posts.get(0);
        assertEquals("10", first.postId());
        assertEquals("익명", first.authorDisplayName());
        assertTrue(first.anonymous());
        assertFalse(first.faq());
        assertEquals(ZoneOffset.ofHours(9), first.createdAt().getOffset());
        assertEquals(ZoneOffset.ofHours(9), first.answeredAt().getOffset());
        assertEquals(1, first.attachments().size());
        assertEquals("/api/posts/10/attachments/5", first.attachments().get(0).downloadUrl());

        ApiContracts.Post second = posts.get(1);
        assertEquals("김건우", second.authorDisplayName());
        assertTrue(second.faq());
        assertTrue(second.attachments().isEmpty());
    }

    @Test
    void createPostValidatesInputAndAuthorization() {
        when(studentRepository.findStudentId("20221149")).thenReturn(Optional.of(2L));
        when(postRepository.insertPost(2L, "QUESTION", "출결 문의", "출석이 안 찍힙니다.", true)).thenReturn(99L);

        Map<String, Object> savedRow = new HashMap<>();
        savedRow.put("post_id", 99L);
        savedRow.put("author_id", 2L);
        savedRow.put("post_type", "QUESTION");
        savedRow.put("title", "출결 문의");
        savedRow.put("body", "출석이 안 찍힙니다.");
        savedRow.put("is_anonymous", true);
        savedRow.put("is_faq", false);
        savedRow.put("answer_body", null);
        savedRow.put("answered_at", null);
        savedRow.put("created_at", LocalDateTime.of(2026, 11, 29, 10, 0));
        savedRow.put("author_display_name", null);
        when(postRepository.findPost(99L)).thenReturn(Optional.of(savedRow));
        when(postRepository.findAttachmentsByPostIds(List.of(99L))).thenReturn(List.of());

        ApiContracts.Post created = postService.createPost(
            "20221149",
            new ApiContracts.CreatePostRequest("QUESTION", " 출결 문의 ", " 출석이 안 찍힙니다. ", true)
        );
        assertEquals("99", created.postId());
        assertEquals("익명", created.authorDisplayName());

        ResponseStatusException forbidden = assertThrows(
            ResponseStatusException.class,
            () -> postService.createPost("20221149", new ApiContracts.CreatePostRequest("NOTICE", "공지", "내용", false))
        );
        assertEquals(HttpStatus.FORBIDDEN, forbidden.getStatusCode());

        ResponseStatusException blankTitle = assertThrows(
            ResponseStatusException.class,
            () -> postService.createPost("20221149", new ApiContracts.CreatePostRequest("QUESTION", "   ", "내용", false))
        );
        assertEquals(HttpStatus.BAD_REQUEST, blankTitle.getStatusCode());

        ResponseStatusException longTitle = assertThrows(
            ResponseStatusException.class,
            () -> postService.createPost("20221149", new ApiContracts.CreatePostRequest("QUESTION", "a".repeat(201), "내용", false))
        );
        assertEquals(HttpStatus.BAD_REQUEST, longTitle.getStatusCode());

        ResponseStatusException blankBody = assertThrows(
            ResponseStatusException.class,
            () -> postService.createPost("20221149", new ApiContracts.CreatePostRequest("QUESTION", "제목", " ", false))
        );
        assertEquals(HttpStatus.BAD_REQUEST, blankBody.getStatusCode());

        MockEnvironment prodEnv = new MockEnvironment();
        prodEnv.setActiveProfiles("prod");
        PostService prodService = new PostService(postRepository, studentRepository, attachmentStorage, prodEnv, noTokenUser());
        ResponseStatusException unauthorized = assertThrows(
            ResponseStatusException.class,
            () -> prodService.createPost("20221149", new ApiContracts.CreatePostRequest("QUESTION", "제목", "내용", false))
        );
        assertEquals(HttpStatus.UNAUTHORIZED, unauthorized.getStatusCode());
    }

    @Test
    void getMyPostsForwardsAuthorAndAnsweredFilter() {
        when(studentRepository.findStudentId("20221149")).thenReturn(Optional.of(2L));
        when(postRepository.findPostsByAuthor(2L, "QUESTION", Boolean.FALSE)).thenReturn(List.of());

        List<ApiContracts.Post> result = postService.getMyPosts("20221149", "QUESTION", Boolean.FALSE);

        assertTrue(result.isEmpty());
        verify(postRepository).findPostsByAuthor(2L, "QUESTION", Boolean.FALSE);
    }

    @Test
    void addAttachmentsStoresValidImageAndRejectsInvalidRequests() throws Exception {
        when(studentRepository.findStudentId("20221149")).thenReturn(Optional.of(2L));
        Map<String, Object> ownPost = Map.of("post_id", 15L, "author_id", 2L);
        when(postRepository.findPost(15L)).thenReturn(Optional.of(ownPost));
        when(postRepository.countAttachments(15L)).thenReturn(0);
        when(postRepository.insertAttachment(eq(15L), eq("proof.png"), anyString(), eq("image/png"), eq(4L)))
            .thenReturn(77L);

        MockMultipartFile validPng = new MockMultipartFile("files", "proof.png", "image/png", new byte[]{1, 2, 3, 4});
        List<ApiContracts.PostAttachment> saved = postService.addAttachments("20221149", 15L, List.of(validPng));

        assertEquals(1, saved.size());
        assertEquals("77", saved.get(0).attachmentId());
        assertEquals("/api/posts/15/attachments/77", saved.get(0).downloadUrl());
        assertEquals(1L, Files.list(tempDir.resolve("posts")).count());

        MockMultipartFile textFile = new MockMultipartFile("files", "note.txt", "text/plain", "hello".getBytes());
        ResponseStatusException badMime = assertThrows(
            ResponseStatusException.class,
            () -> postService.addAttachments("20221149", 15L, List.of(textFile))
        );
        assertEquals(HttpStatus.BAD_REQUEST, badMime.getStatusCode());

        MockMultipartFile oversized = new MockMultipartFile("files", "big.jpg", "image/jpeg", new byte[(int) (5L * 1024 * 1024 + 1)]);
        ResponseStatusException tooBig = assertThrows(
            ResponseStatusException.class,
            () -> postService.addAttachments("20221149", 15L, List.of(oversized))
        );
        assertEquals(HttpStatus.BAD_REQUEST, tooBig.getStatusCode());

        when(postRepository.countAttachments(15L)).thenReturn(4);
        ResponseStatusException tooMany = assertThrows(
            ResponseStatusException.class,
            () -> postService.addAttachments("20221149", 15L, List.of(validPng))
        );
        assertEquals(HttpStatus.BAD_REQUEST, tooMany.getStatusCode());

        Map<String, Object> othersPost = Map.of("post_id", 20L, "author_id", 99L);
        when(postRepository.findPost(20L)).thenReturn(Optional.of(othersPost));
        ResponseStatusException forbidden = assertThrows(
            ResponseStatusException.class,
            () -> postService.addAttachments("20221149", 20L, List.of(validPng))
        );
        assertEquals(HttpStatus.FORBIDDEN, forbidden.getStatusCode());
    }


    @Test
    void sessionInquiryRequiresEnrolledSessionAndRejectsInvalidId() {
        var current = mock(kr.ac.bu.attendance.auth.CurrentUser.class);
        var user = new kr.ac.bu.attendance.auth.JwtTokenService.AuthUser(2L, "20221149");
        when(current.find()).thenReturn(Optional.of(user));
        when(current.require()).thenReturn(user);
        var service = new PostService(postRepository, studentRepository, attachmentStorage, environment, current);

        var invalid = assertThrows(ResponseStatusException.class, () -> service.createPost(null,
            new ApiContracts.CreatePostRequest("QUESTION", "이의신청", "사유", false, "invalid")));
        assertEquals(HttpStatus.BAD_REQUEST, invalid.getStatusCode());

        when(postRepository.lockEnrolledSession(2L, 42L)).thenReturn(false);
        var forbidden = assertThrows(ResponseStatusException.class, () -> service.createPost(null,
            new ApiContracts.CreatePostRequest("QUESTION", "이의신청", "사유", false, "42")));
        assertEquals(HttpStatus.NOT_FOUND, forbidden.getStatusCode());
        verify(postRepository, never()).insertPost(anyLong(), anyString(), anyString(), anyString(), anyBoolean(), any());
    }

    @Test
    void sessionInquiryRetryReturnsExistingPost() {
        var current = mock(kr.ac.bu.attendance.auth.CurrentUser.class);
        var user = new kr.ac.bu.attendance.auth.JwtTokenService.AuthUser(2L, "20221149");
        when(current.find()).thenReturn(Optional.of(user));
        when(current.require()).thenReturn(user);
        var service = new PostService(postRepository, studentRepository, attachmentStorage, environment, current);
        when(postRepository.lockEnrolledSession(2L, 42L)).thenReturn(true);
        when(postRepository.findSessionInquiry(2L, 42L)).thenReturn(Optional.of(99L));
        var row = new HashMap<String, Object>();
        row.put("post_id", 99L);
        row.put("related_session_id", 42L);
        when(postRepository.findPost(99L)).thenReturn(Optional.of(row));
        when(postRepository.findAttachmentsByPostIds(List.of(99L))).thenReturn(List.of());

        var result = service.createPost(null,
            new ApiContracts.CreatePostRequest("QUESTION", "이의신청", "사유", false, "42"));

        assertEquals("99", result.postId());
        assertEquals("42", result.relatedSessionId());
        verify(postRepository, never()).insertPost(anyLong(), anyString(), anyString(), anyString(), anyBoolean(), any());
    }

    @Test
    void newSessionInquirySavesValidatedSessionId() {
        var current = mock(kr.ac.bu.attendance.auth.CurrentUser.class);
        var user = new kr.ac.bu.attendance.auth.JwtTokenService.AuthUser(2L, "20221149");
        when(current.find()).thenReturn(Optional.of(user));
        when(current.require()).thenReturn(user);
        var service = new PostService(postRepository, studentRepository, attachmentStorage, environment, current);
        when(postRepository.lockEnrolledSession(2L, 42L)).thenReturn(true);
        when(postRepository.findSessionInquiry(2L, 42L)).thenReturn(Optional.empty());
        when(postRepository.insertPost(2L, "QUESTION", "이의신청", "사유", false, 42L)).thenReturn(99L);
        var row = new HashMap<String, Object>();
        row.put("post_id", 99L);
        row.put("related_session_id", 42L);
        when(postRepository.findPost(99L)).thenReturn(Optional.of(row));
        when(postRepository.findAttachmentsByPostIds(List.of(99L))).thenReturn(List.of());

        assertEquals("42", service.createPost(null,
            new ApiContracts.CreatePostRequest("QUESTION", "이의신청", "사유", false, "42")).relatedSessionId());
        verify(postRepository).insertPost(2L, "QUESTION", "이의신청", "사유", false, 42L);
    }

    private static kr.ac.bu.attendance.auth.CurrentUser noTokenUser() {
        return new kr.ac.bu.attendance.auth.CurrentUser(
            new kr.ac.bu.attendance.auth.JwtTokenService("test-secret-test-secret-test-secret", 3600));
    }
}
