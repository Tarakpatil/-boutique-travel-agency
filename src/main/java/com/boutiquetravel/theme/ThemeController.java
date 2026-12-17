package com.boutiquetravel.theme;

import com.boutiquetravel.common.ApiException;
import com.boutiquetravel.security.CurrentUser;
import com.boutiquetravel.user.AppUserRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;

@RestController
@RequestMapping({"/api/v1", "/api"})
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

    @GetMapping("/theme/tokens")
    public Map<String, Object> tokens() {
        // Semantic tokens consumed by the frontend to build MUI light/dark themes.
        // Values mirror the brand palette used by the product; frontend keeps a bundled fallback.
        Map<String, Object> meta = Map.of("version", "1.0.0", "brand", "Wayfarer Trails");
        Map<String, Object> radius = Map.of("sm", 6, "md", 12, "lg", 20);
        Map<String, Object> spacing = Map.of("unit", 8);

        Map<String, Object> light = new LinkedHashMap<>();
        light.put("color.surface.default", "#FAFAF7");
        light.put("color.surface.muted", "#F0EFEB");
        light.put("color.surface.elevated", "#FFFFFF");
        light.put("color.text.primary", "#1F2A2E");
        light.put("color.text.secondary", "#5B6B73");
        light.put("color.brand.primary", "#0F6A6A");
        light.put("color.brand.contrast", "#FFFFFF");
        light.put("color.border.default", "#D7DEDF");
        light.put("color.state.success", "#2E7D5B");
        light.put("color.state.warning", "#B26A00");
        light.put("color.state.error", "#B83A3A");
        light.put("color.state.info", "#2A6F97");
        light.put("color.focus.ring", "#1A8C8C");

        Map<String, Object> dark = new LinkedHashMap<>();
        dark.put("color.surface.default", "#141A1C");
        dark.put("color.surface.muted", "#1C2427");
        dark.put("color.surface.elevated", "#202A2D");
        dark.put("color.text.primary", "#EDF2F2");
        dark.put("color.text.secondary", "#B7C5C8");
        dark.put("color.brand.primary", "#4DB6AC");
        dark.put("color.brand.contrast", "#0F1A1A");
        dark.put("color.border.default", "#344247");
        dark.put("color.state.success", "#7BC7A3");
        dark.put("color.state.warning", "#F2C16D");
        dark.put("color.state.error", "#F08A8A");
        dark.put("color.state.info", "#7CC0E0");
        dark.put("color.focus.ring", "#7DD3CF");

        return Map.of("meta", meta, "radius", radius, "spacing", spacing, "light", light, "dark", dark);
    }

    @GetMapping({"/theme", "/me/preferences"})
    public PreferenceResponse get() {
        Long userId = currentUser.id();
        return preferences.findById(userId)
                .map(pref -> new PreferenceResponse(pref.getTheme().name(), pref.getAccent()))
                .orElse(new PreferenceResponse(Theme.SYSTEM.name(), "TEAL"));
    }

    @PutMapping({"/theme", "/me/preferences"})
    public PreferenceResponse update(@Valid @RequestBody UpdatePreferenceRequest request) {
        Long userId = currentUser.id();
        if (!users.existsById(userId)) {
            throw ApiException.unauthorized("Account no longer exists");
        }
        ThemePreference preference = preferences.findById(userId).orElseGet(() -> new ThemePreference(userId));
        preference.setTheme(request.theme());
        if (request.accent() != null && !request.accent().isBlank()) {
            preference.setAccent(request.accent().trim().toUpperCase(Locale.ROOT));
        }
        ThemePreference saved = preferences.save(preference);
        return new PreferenceResponse(saved.getTheme().name(), saved.getAccent());
    }

    public record PreferenceResponse(String theme, String accent) {}

    public record UpdatePreferenceRequest(@NotNull Theme theme, @Size(max = 20) String accent) {}
}
