package com.boutiquetravel.theme;

import com.boutiquetravel.common.ApiException;
import com.boutiquetravel.security.CurrentUser;
import com.boutiquetravel.user.AppUserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Locale;

@RestController
@RequestMapping("/api/theme")
public class ThemeController {

    private final ThemePreferenceRepository preferences;
    private final AppUserRepository users;
    private final CurrentUser currentUser;

    public ThemeController(ThemePreferenceRepository preferences, AppUserRepository users,
                           CurrentUser currentUser) {
        this.preferences = preferences;
        this.users = users;
        this.currentUser = currentUser;
    }

    @GetMapping
    public ThemeResponse get() {
        Long userId = currentUser.id();
        return preferences.findById(userId)
                .map(preference -> new ThemeResponse(preference.getTheme().name(), preference.getAccent()))
                .orElse(new ThemeResponse(Theme.SYSTEM.name(), "TEAL"));
    }

    @PutMapping
    public ThemeResponse update(@Valid @RequestBody UpdateThemeRequest request) {
        Long userId = currentUser.id();
        if (!users.existsById(userId)) {
            throw ApiException.unauthorized("Account no longer exists");
        }
        ThemePreference preference = preferences.findById(userId)
                .orElseGet(() -> new ThemePreference(userId));
        preference.setTheme(request.theme());
        if (request.accent() != null && !request.accent().isBlank()) {
            preference.setAccent(request.accent().trim().toUpperCase(Locale.ROOT));
        }
        ThemePreference saved = preferences.save(preference);
        return new ThemeResponse(saved.getTheme().name(), saved.getAccent());
    }

    public record ThemeResponse(String theme, String accent) {
    }

    public record UpdateThemeRequest(
            @NotNull Theme theme,
            @Size(max = 20) String accent
    ) {
    }
}
