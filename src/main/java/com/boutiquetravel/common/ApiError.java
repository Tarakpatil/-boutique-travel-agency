package com.boutiquetravel.common;

import org.springframework.http.HttpStatus;

import java.time.Instant;
import java.util.Map;

/**
 * RFC 7807-ish problem+json payload (with stable `code`/`fieldErrors` extensions).
 */
public record ApiError(
        String type,
        String title,
        int status,
        String detail,
        String instance,
        String code,
        Instant timestamp,
        Map<String, String> fieldErrors
) {

    public static ApiError of(HttpStatus status, String code, String message, String path) {
        return new ApiError("about:blank", code, status.value(), message, path, code, Instant.now(), null);
    }

    public static ApiError validation(String message, String path, Map<String, String> fieldErrors) {
        return new ApiError("about:blank", "VALIDATION_FAILED", HttpStatus.BAD_REQUEST.value(), message, path,
                "VALIDATION_FAILED", Instant.now(), fieldErrors);
    }
}
