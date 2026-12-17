package com.boutiquetravel.auth;

import com.boutiquetravel.common.ApiException;
import com.boutiquetravel.config.RefreshCookieProperties;
import com.boutiquetravel.user.AppUser;
import com.boutiquetravel.user.AppUserRepository;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;

@Service
public class RefreshTokenService {

    public static final String COOKIE_NAME = "refresh_token";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final RefreshTokenRepository tokens;
    private final AppUserRepository users;
    private final RefreshCookieProperties properties;
    private final Clock clock;

    public RefreshTokenService(RefreshTokenRepository tokens, AppUserRepository users,
                               RefreshCookieProperties properties, Clock clock) {
        this.tokens = tokens;
        this.users = users;
        this.properties = properties;
        this.clock = clock;
    }

    @Transactional
    public ResponseCookie issueForLogin(Long userId, HttpServletRequest request) {
        AppUser user = users.findById(userId)
                .orElseThrow(() -> ApiException.unauthorized("Account no longer exists"));
        if (!user.isEnabled()) {
            throw ApiException.unauthorized("Account is disabled");
        }
        String raw = newToken();
        RefreshToken entity = new RefreshToken();
        entity.setUserId(user.getId());
        entity.setTokenHash(hash(raw));
        entity.setFamilyId(UUID.randomUUID());
        entity.setCreatedAt(Instant.now(clock));
        entity.setExpiresAt(Instant.now(clock).plus(properties.ttl()));
        entity.setUserAgent(userAgent(request));
        entity.setIpAddress(ip(request));
        tokens.save(entity);
        return buildCookie(raw, properties.ttl());
    }

    @Transactional
    public RotationResult rotate(HttpServletRequest request) {
        String raw = readCookie(request);
        if (raw == null || raw.isBlank()) {
            throw ApiException.unauthorized("Refresh token is missing");
        }
        Instant now = Instant.now(clock);
        RefreshToken existing = tokens.findByTokenHash(hash(raw))
                .orElseThrow(() -> ApiException.unauthorized("Refresh token is invalid"));

        if (existing.getRevokedAt() != null) {
            // Reuse of a rotated/revoked token: revoke the whole family.
            tokens.revokeFamily(existing.getFamilyId(), now);
            throw ApiException.unauthorized("Session is no longer valid. Please sign in again.");
        }
        if (!existing.getExpiresAt().isAfter(now)) {
            throw ApiException.unauthorized("Session expired. Please sign in again.");
        }

        AppUser user = users.findById(existing.getUserId())
                .orElseThrow(() -> ApiException.unauthorized("Account no longer exists"));
        if (!user.isEnabled()) {
            tokens.revokeAllForUser(user.getId(), now);
            throw ApiException.unauthorized("Account is disabled");
        }

        String nextRaw = newToken();
        String nextHash = hash(nextRaw);
        existing.setRevokedAt(now);
        existing.setReplacedByHash(nextHash);
        tokens.save(existing);

        RefreshToken next = new RefreshToken();
        next.setUserId(user.getId());
        next.setTokenHash(nextHash);
        next.setFamilyId(existing.getFamilyId());
        next.setCreatedAt(now);
        next.setExpiresAt(now.plus(properties.ttl()));
        next.setUserAgent(userAgent(request));
        next.setIpAddress(ip(request));
        tokens.save(next);

        return new RotationResult(user.getId(), buildCookie(nextRaw, properties.ttl()));
    }

    @Transactional
    public void revokeFromRequest(HttpServletRequest request) {
        String raw = readCookie(request);
        if (raw == null || raw.isBlank()) {
            return;
        }
        tokens.findByTokenHash(hash(raw)).ifPresent(token -> {
            if (token.getRevokedAt() == null) {
                token.setRevokedAt(Instant.now(clock));
                tokens.save(token);
            }
        });
    }

    public ResponseCookie clearCookie() {
        return buildCookie("", java.time.Duration.ZERO);
    }

    public String readCookie(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) return null;
        for (Cookie cookie : cookies) {
            if (COOKIE_NAME.equals(cookie.getName())) {
                return cookie.getValue();
            }
        }
        return null;
    }

    private ResponseCookie buildCookie(String value, java.time.Duration maxAge) {
        ResponseCookie.ResponseCookieBuilder builder = ResponseCookie.from(COOKIE_NAME, value)
                .httpOnly(true)
                .secure(properties.secure())
                .sameSite(properties.sameSite())
                .path(properties.path())
                .maxAge(maxAge);
        if (properties.domain() != null && !properties.domain().isBlank()) {
            builder.domain(properties.domain());
        }
        return builder.build();
    }

    private static String newToken() {
        byte[] bytes = new byte[64];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    static String hash(String raw) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(raw.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 unavailable", e);
        }
    }

    private static String userAgent(HttpServletRequest request) {
        String ua = request.getHeader("User-Agent");
        return ua == null ? null : ua.substring(0, Math.min(255, ua.length()));
    }

    private static String ip(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return request.getRemoteAddr();
    }

    public record RotationResult(Long userId, ResponseCookie cookie) {}
}
