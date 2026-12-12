package kr.ac.bu.attendance;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Repository;

@Repository
class PostRepository {
    private static final String POST_SELECT = """
        SELECT p.post_id, p.author_id, p.post_type, p.title, p.body, p.is_anonymous, p.is_faq,
               p.answer_body, p.answered_at, p.created_at, p.related_session_id,
               CASE WHEN p.is_anonymous THEN NULL ELSE u.display_name END AS author_display_name
          FROM posts p JOIN users u ON u.user_id = p.author_id
        """;

    private final JdbcTemplate db;
    PostRepository(JdbcTemplate db) { this.db = db; }

    List<Map<String, Object>> findPosts(String type, Boolean faq, String query) {
        return db.queryForList(POST_SELECT + """
             WHERE p.deleted_at IS NULL AND (? IS NULL OR p.post_type = ?)
               AND (? IS NULL OR p.is_faq = ?)
               AND (? IS NULL OR LOCATE(?, p.title) > 0 OR LOCATE(?, p.body) > 0)
             ORDER BY p.created_at DESC, p.post_id DESC
            """, type, type, faq, faq, query, query, query);
    }

    List<Map<String, Object>> findPostsByAuthor(long authorId, String type, Boolean answered) {
        return db.queryForList(POST_SELECT + """
             WHERE p.deleted_at IS NULL AND p.author_id = ?
               AND (? IS NULL OR p.post_type = ?)
               AND (? IS NULL OR (? = TRUE AND p.answer_body IS NOT NULL) OR (? = FALSE AND p.answer_body IS NULL))
             ORDER BY p.created_at DESC, p.post_id DESC
            """, authorId, type, type, answered, answered, answered);
    }

    Optional<Map<String, Object>> findPost(long postId) {
        return db.queryForList(POST_SELECT + """
             WHERE p.post_id = ? AND p.deleted_at IS NULL
            """, postId).stream().findFirst();
    }

    int createPost(long authorId, ApiContracts.CreatePostRequest post) {
        return db.update("INSERT INTO posts (author_id, post_type, title, body, is_anonymous) VALUES (?, ?, ?, ?, ?)",
                authorId, post.postType(), post.title(), post.body(), post.anonymous());
    }

    long insertPost(long authorId, String postType, String title, String body, boolean anonymous) {
        return insertPost(authorId, postType, title, body, anonymous, null);
    }

    long insertPost(long authorId, String postType, String title, String body, boolean anonymous, Long sessionId) {
        KeyHolder keyHolder = new GeneratedKeyHolder();
        db.update(connection -> {
            PreparedStatement ps = connection.prepareStatement(
                "INSERT INTO posts (author_id, post_type, title, body, is_anonymous, related_session_id) VALUES (?, ?, ?, ?, ?, ?)",
                Statement.RETURN_GENERATED_KEYS);
            ps.setLong(1, authorId);
            ps.setString(2, postType);
            ps.setString(3, title);
            ps.setString(4, body);
            ps.setBoolean(5, anonymous);
            ps.setObject(6, sessionId, java.sql.Types.BIGINT);
            return ps;
        }, keyHolder);
        Number key = keyHolder.getKey();
        if (key == null) throw new IllegalStateException("Failed to retrieve generated post_id");
        return key.longValue();
    }

    // 수강 행을 잠가 같은 학생·회차에 대한 동시 접수를 직렬화합니다.
    boolean lockEnrolledSession(long userId, long sessionId) {
        return !db.queryForList("""
            SELECT e.enrollment_id FROM enrollments e
            JOIN class_sessions s ON s.offering_id = e.offering_id
            WHERE e.user_id = ? AND s.session_id = ? FOR UPDATE
            """, userId, sessionId).isEmpty();
    }

    Optional<Long> findSessionInquiry(long userId, long sessionId) {
        return db.queryForList("""
            SELECT post_id FROM posts WHERE author_id = ? AND related_session_id = ?
            AND deleted_at IS NULL ORDER BY post_id DESC LIMIT 1 FOR UPDATE
            """, Long.class, userId, sessionId).stream().findFirst();
    }

    int softDeletePost(long postId, long authorId) {
        return db.update(
            "UPDATE posts SET deleted_at = CURRENT_TIMESTAMP(3) WHERE post_id = ? AND author_id = ? AND deleted_at IS NULL",
            postId, authorId);
    }

    List<Map<String, Object>> findAttachmentsByPostIds(List<Long> postIds) {
        if (postIds == null || postIds.isEmpty()) return Collections.emptyList();
        String placeholders = postIds.stream().map(id -> "?").collect(Collectors.joining(","));
        String sql = "SELECT attachment_id, post_id, original_name, storage_key, mime_type, size_bytes, uploaded_at "
            + "FROM post_attachments WHERE post_id IN (" + placeholders + ") ORDER BY attachment_id ASC";
        return db.queryForList(sql, postIds.toArray());
    }

    int countAttachments(long postId) {
        Integer count = db.queryForObject("SELECT COUNT(*) FROM post_attachments WHERE post_id = ?", Integer.class, postId);
        return count == null ? 0 : count;
    }

    long insertAttachment(long postId, String originalName, String storageKey, String mimeType, long sizeBytes) {
        KeyHolder keyHolder = new GeneratedKeyHolder();
        db.update(connection -> {
            PreparedStatement ps = connection.prepareStatement(
                "INSERT INTO post_attachments (post_id, original_name, storage_key, mime_type, size_bytes) VALUES (?, ?, ?, ?, ?)",
                Statement.RETURN_GENERATED_KEYS);
            ps.setLong(1, postId);
            ps.setString(2, originalName);
            ps.setString(3, storageKey);
            ps.setString(4, mimeType);
            ps.setLong(5, sizeBytes);
            return ps;
        }, keyHolder);
        Number key = keyHolder.getKey();
        if (key == null) throw new IllegalStateException("Failed to retrieve generated attachment_id");
        return key.longValue();
    }

    Optional<Map<String, Object>> findAttachment(long postId, long attachmentId) {
        return db.queryForList("""
            SELECT a.attachment_id, a.post_id, a.original_name, a.storage_key, a.mime_type, a.size_bytes
              FROM post_attachments a JOIN posts p ON p.post_id = a.post_id
             WHERE a.post_id = ? AND a.attachment_id = ? AND p.deleted_at IS NULL
            """, postId, attachmentId).stream().findFirst();
    }
}
