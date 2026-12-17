package com.boutiquetravel.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

@ConfigurationProperties(prefix = "app.auth.refresh-cookie")
public record RefreshCookieProperties(
        Duration ttl,
        boolean secure,
        String sameSite,
        String path,
        String domain
) {
    public RefreshCookieProperties {
        if (ttl == null) ttl = Duration.ofDays(7);
        if (sameSite == null || sameSite.isBlank()) sameSite = "Strict";
        if (path == null || path.isBlank()) path = "/api/v1/auth";
    }
}
