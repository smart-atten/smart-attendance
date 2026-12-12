package kr.ac.bu.attendance;

import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import kr.ac.bu.attendance.auth.CurrentUser;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Service
class PostService {
    private static final ZoneId KST = ZoneId.of("Asia/Seoul");
    private static final String TYPE_QUESTION = "QUESTION";
    private static final String TYPE_NOTICE = "NOTICE";
    private static final int MAX_TITLE_LENGTH = 200;

    private final PostRepository postRepository;
    private final StudentDataRepository studentRepository;
    private final PostAttachmentStorage attachmentStorage;
    private final Environment environment;
    private final CurrentUser currentUser;

    PostService(
        PostRepository postRepository,
        StudentDataRepository studentRepository,
        PostAttachmentStorage attachmentStorage,
        Environment environment,
        CurrentUser currentUser
    ) {
        this.postRepository = postRepository;
        this.studentRepository = studentRepository;
        this.attachmentStorage = attachmentStorage;
        this.environment = environment;
        this.currentUser = currentUser;
    }

    record AttachmentDownload(String originalName, String mimeType, Resource resource) {}

    List<ApiContracts.Post> getPosts(String type, Boolean faq, String query) {
        String normalizedType = normalizeFilterType(type);
        String normalizedQuery = normalizeQuery(query);
        List<Map<String, Object>> rows = postRepository.findPosts(normalizedType, faq, normalizedQuery);
        return toContracts(rows);
    }

    List<ApiContracts.Post> getMyPosts(String devStudentNo, String type, Boolean answered) {
        long userId = resolveAuthorId(devStudentNo);
        String normalizedType = normalizeFilterType(type);
        List<Map<String, Object>> rows = postRepository.findPostsByAuthor(userId, normalizedType, answered);
        return toContracts(rows);
    }

    ApiContracts.Post getPost(long postId) {
        Map<String, Object> row = postRepository.findPost(postId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "게시글을 찾을 수 없습니다."));
        return toContracts(List.of(row)).get(0);
    }

    @Transactional
    ApiContracts.Post createPost(String devStudentNo, ApiContracts.CreatePostRequest request) {
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "요청 본문이 비어 있습니다.");
        }
        String postType = request.postType() == null || request.postType().isBlank()
            ? TYPE_QUESTION
            : request.postType().trim().toUpperCase();
        if (TYPE_NOTICE.equals(postType)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "공지사항은 관리자만 등록할 수 있습니다.");
        }
        if (!TYPE_QUESTION.equals(postType)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "지원하지 않는 게시글 유형입니다.");
        }

        String title = request.title() == null ? "" : request.title().trim();
        String body = request.body() == null ? "" : request.body().trim();
        if (title.isEmpty() || title.length() > MAX_TITLE_LENGTH) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "제목은 1자 이상 200자 이하로 입력해 주세요.");
        }
        if (body.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "문의 내용을 입력해 주세요.");
        }

        long authorId = resolveAuthorId(devStudentNo);
        if (request.relatedSessionId() == null) {
            return getPost(postRepository.insertPost(authorId, postType, title, body, request.anonymous()));
        }
        // 회차가 연결된 문의는 JWT로 인증한 본인 수강 회차만 접수합니다.
        authorId = currentUser.require().userId();
        long sessionId;
        try {
            sessionId = Long.parseLong(request.relatedSessionId());
            if (sessionId <= 0) throw new NumberFormatException();
        } catch (NumberFormatException error) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "수업 회차 ID가 올바르지 않습니다.");
        }
        if (!postRepository.lockEnrolledSession(authorId, sessionId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "수강 중인 수업 회차가 아닙니다.");
        }
        var existing = postRepository.findSessionInquiry(authorId, sessionId);
        if (existing.isPresent()) return getPost(existing.get());
        long postId = postRepository.insertPost(authorId, postType, title, body, request.anonymous(), sessionId);
        return getPost(postId);
    }

    @Transactional
    List<ApiContracts.PostAttachment> addAttachments(String devStudentNo, long postId, List<MultipartFile> files) {
        if (files == null || files.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "업로드할 파일이 없습니다.");
        }
        long userId = resolveAuthorId(devStudentNo);
        Map<String, Object> post = postRepository.findPost(postId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "게시글을 찾을 수 없습니다."));
        long authorId = toLong(post.get("author_id"));
        if (authorId != userId) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "본인이 작성한 게시글에만 첨부할 수 있습니다.");
        }

        int existingCount = postRepository.countAttachments(postId);
        if (existingCount + files.size() > PostAttachmentStorage.MAX_FILES_PER_POST) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "사진은 게시글당 최대 " + PostAttachmentStorage.MAX_FILES_PER_POST + "장까지 첨부할 수 있습니다.");
        }

        List<ApiContracts.PostAttachment> created = new ArrayList<>();
        for (MultipartFile file : files) {
            PostAttachmentStorage.StoredFile stored = attachmentStorage.store(file);
            long attachmentId = postRepository.insertAttachment(
                postId, stored.originalName(), stored.storageKey(), stored.mimeType(), stored.sizeBytes());
            created.add(new ApiContracts.PostAttachment(
                String.valueOf(attachmentId),
                stored.originalName(),
                stored.mimeType(),
                downloadUrl(postId, attachmentId)));
        }
        return created;
    }

    AttachmentDownload getAttachment(long postId, long attachmentId) {
        Map<String, Object> row = postRepository.findAttachment(postId, attachmentId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "첨부파일을 찾을 수 없습니다."));
        Resource resource = attachmentStorage.load(String.valueOf(row.get("storage_key")));
        return new AttachmentDownload(
            String.valueOf(row.get("original_name")),
            String.valueOf(row.get("mime_type")),
            resource);
    }

    @Transactional
    void deletePost(String devStudentNo, long postId) {
        long userId = resolveAuthorId(devStudentNo);
        int updated = postRepository.softDeletePost(postId, userId);
        if (updated == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "삭제할 게시글을 찾을 수 없거나 권한이 없습니다.");
        }
    }

    private long resolveAuthorId(String devStudentNo) {
        // 로그인 토큰이 있으면 토큰의 사용자를 쓰고, 없을 때만 개발 모드 학번 헤더를 봅니다.
        var tokenUser = currentUser.find();
        if (tokenUser.isPresent()) return tokenUser.get().userId();
        if (!environment.acceptsProfiles(Profiles.of("dev"))) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다.");
        }
        if (devStudentNo == null || devStudentNo.isBlank()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "개발 모드 학번 헤더(X-Dev-Student-No)가 필요합니다.");
        }
        return studentRepository.findStudentId(devStudentNo.trim())
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "등록되지 않은 학생입니다."));
    }

    private List<ApiContracts.Post> toContracts(List<Map<String, Object>> rows) {
        if (rows.isEmpty()) return Collections.emptyList();
        List<Long> postIds = rows.stream().map(r -> toLong(r.get("post_id"))).toList();
        Map<Long, List<ApiContracts.PostAttachment>> attachmentsByPost = new HashMap<>();
        for (Map<String, Object> att : postRepository.findAttachmentsByPostIds(postIds)) {
            long postId = toLong(att.get("post_id"));
            long attachmentId = toLong(att.get("attachment_id"));
            attachmentsByPost.computeIfAbsent(postId, k -> new ArrayList<>()).add(
                new ApiContracts.PostAttachment(
                    String.valueOf(attachmentId),
                    String.valueOf(att.get("original_name")),
                    String.valueOf(att.get("mime_type")),
                    downloadUrl(postId, attachmentId)));
        }

        return rows.stream().map(row -> {
            long postId = toLong(row.get("post_id"));
            boolean anonymous = toBoolean(row.get("is_anonymous"));
            String authorDisplayName = anonymous ? "익명" : asString(row.get("author_display_name"));
            return new ApiContracts.Post(
                String.valueOf(postId),
                asString(row.get("post_type")),
                asString(row.get("title")),
                asString(row.get("body")),
                authorDisplayName,
                anonymous,
                toBoolean(row.get("is_faq")),
                asString(row.get("answer_body")),
                toOffsetDateTime(row.get("answered_at")),
                toOffsetDateTime(row.get("created_at")),
                attachmentsByPost.getOrDefault(postId, Collections.emptyList()),
                asString(row.get("related_session_id")));
        }).toList();
    }

    private static String normalizeFilterType(String type) {
        if (type == null || type.isBlank()) return null;
        String upper = type.trim().toUpperCase();
        if (!TYPE_QUESTION.equals(upper) && !TYPE_NOTICE.equals(upper)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "지원하지 않는 게시글 유형입니다.");
        }
        return upper;
    }

    private static String normalizeQuery(String query) {
        return query == null || query.isBlank() ? null : query.trim();
    }

    private static String downloadUrl(long postId, long attachmentId) {
        return "/api/posts/" + postId + "/attachments/" + attachmentId;
    }

    private static long toLong(Object value) {
        if (value instanceof Number number) return number.longValue();
        return Long.parseLong(String.valueOf(value));
    }

    private static boolean toBoolean(Object value) {
        if (value instanceof Boolean b) return b;
        if (value instanceof Number n) return n.intValue() != 0;
        return Boolean.parseBoolean(String.valueOf(value));
    }

    private static String asString(Object value) {
        return value == null ? null : String.valueOf(value);
    }

    private static OffsetDateTime toOffsetDateTime(Object value) {
        if (value == null) return null;
        if (value instanceof OffsetDateTime odt) return odt;
        if (value instanceof LocalDateTime ldt) return ldt.atZone(KST).toOffsetDateTime();
        if (value instanceof Timestamp ts) return ts.toLocalDateTime().atZone(KST).toOffsetDateTime();
        return OffsetDateTime.parse(String.valueOf(value));
    }
}
