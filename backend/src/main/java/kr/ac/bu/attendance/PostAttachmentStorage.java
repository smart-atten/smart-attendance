package kr.ac.bu.attendance;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Component
class PostAttachmentStorage {
    static final long MAX_FILE_BYTES = 5L * 1024 * 1024;
    static final int MAX_FILES_PER_POST = 4;

    private static final Map<String, String> ALLOWED_MIME_EXT = Map.of(
        "image/jpeg", ".jpg",
        "image/png", ".png",
        "image/webp", ".webp",
        "image/gif", ".gif"
    );

    private final Path baseDir;

    PostAttachmentStorage(@Value("${app.upload-dir:./uploads}") String uploadDir) {
        this.baseDir = Path.of(uploadDir, "posts").toAbsolutePath().normalize();
    }

    record StoredFile(String originalName, String storageKey, String mimeType, long sizeBytes) {}

    StoredFile store(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "첨부파일이 비어 있습니다.");
        }
        String mimeType = file.getContentType();
        if (mimeType == null || !ALLOWED_MIME_EXT.containsKey(mimeType)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "JPG, PNG, WEBP, GIF 이미지만 첨부할 수 있습니다.");
        }
        if (file.getSize() > MAX_FILE_BYTES) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "첨부파일 크기는 5MB 이하여야 합니다.");
        }

        String originalName = sanitizeName(file.getOriginalFilename());
        String storageKey = UUID.randomUUID() + ALLOWED_MIME_EXT.get(mimeType);
        Path target = resolveSafe(storageKey);

        try {
            Files.createDirectories(baseDir);
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, target, StandardCopyOption.REPLACE_EXISTING);
            }
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "첨부파일 저장에 실패했습니다.");
        }

        return new StoredFile(originalName, storageKey, mimeType, file.getSize());
    }

    Resource load(String storageKey) {
        Path path = resolveSafe(storageKey);
        if (!Files.exists(path) || !Files.isReadable(path)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "첨부파일을 찾을 수 없습니다.");
        }
        try {
            return new UrlResource(path.toUri());
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "첨부파일을 불러오지 못했습니다.");
        }
    }

    private Path resolveSafe(String storageKey) {
        Path resolved = baseDir.resolve(storageKey).normalize();
        if (!resolved.startsWith(baseDir)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "잘못된 파일 경로입니다.");
        }
        return resolved;
    }

    private static String sanitizeName(String name) {
        if (name == null || name.isBlank()) return "attachment";
        String base = Path.of(name.replace('\\', '/')).getFileName().toString().trim();
        if (base.isEmpty()) return "attachment";
        return base.length() > 255 ? base.substring(0, 255) : base;
    }
}
