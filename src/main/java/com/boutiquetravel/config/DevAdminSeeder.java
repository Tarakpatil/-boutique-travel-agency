package com.boutiquetravel.config;

import com.boutiquetravel.user.AppUser;
import com.boutiquetravel.user.AppUserRepository;
import com.boutiquetravel.user.Role;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

/**
 * Creates the demo administrator for local/dev environments only. Credentials are
 * configurable through SEED_ADMIN_EMAIL / SEED_ADMIN_PASSWORD and must never be
 * enabled in production.
 */
@Slf4j
@Component
@Profile({"local", "dev"})
public class DevAdminSeeder implements ApplicationRunner {

    private final AppUserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final SeedProperties properties;

    public DevAdminSeeder(AppUserRepository users, PasswordEncoder passwordEncoder,
                          SeedProperties properties) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.properties = properties;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        String email = properties.adminEmail().trim().toLowerCase(Locale.ROOT);
        if (users.existsByEmail(email)) {
            return;
        }
        users.save(new AppUser(email, passwordEncoder.encode(properties.adminPassword()), Role.ADMIN));
        log.warn("Created demo admin account '{}' - local/dev only", email);
    }
}
