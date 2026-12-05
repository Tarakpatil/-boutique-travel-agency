package com.boutiquetravel.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.seed")
public record SeedProperties(String adminEmail, String adminPassword) {

    public SeedProperties {
        adminEmail = adminEmail == null || adminEmail.isBlank()
                ? "admin@wayfarertrails.test" : adminEmail;
        adminPassword = adminPassword == null || adminPassword.isBlank()
                ? "Admin@12345" : adminPassword;
    }
}
