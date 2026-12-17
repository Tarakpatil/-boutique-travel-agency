package com.boutiquetravel.auth;

import com.boutiquetravel.common.ApiException;
import com.boutiquetravel.security.JwtService;
import com.boutiquetravel.user.AppUser;
import com.boutiquetravel.user.AppUserRepository;
import com.boutiquetravel.user.CustomerProfile;
import com.boutiquetravel.user.CustomerProfileRepository;
import com.boutiquetravel.user.Role;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

import static com.boutiquetravel.auth.AuthDtos.LoginRequest;
import static com.boutiquetravel.auth.AuthDtos.RegisterRequest;
import static com.boutiquetravel.auth.AuthDtos.TokenResponse;
import static com.boutiquetravel.auth.AuthDtos.UserResponse;

@Service
public class AuthService {

    /** Valid BCrypt hash used only to equalise timing when the email is unknown. */
    private static final String DUMMY_HASH = "$2a$12$R9h/cIPz0gi.URNNX3kh2OPST9/PgBkqquzi.Ss7KIUgO2t0jWMUW";

    private final AppUserRepository users;
    private final CustomerProfileRepository profiles;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(AppUserRepository users, CustomerProfileRepository profiles,
                       PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.users = users;
        this.profiles = profiles;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public TokenResponse register(RegisterRequest request) {
        String email = normalizeEmail(request.email());
        if (users.existsByEmail(email)) {
            throw ApiException.conflict("EMAIL_TAKEN", "An account with this email already exists");
        }

        AppUser user = users.save(new AppUser(email, passwordEncoder.encode(request.password()), Role.CUSTOMER));
        CustomerProfile profile = profiles.save(new CustomerProfile(
                user,
                request.fullName().trim(),
                blankToNull(request.phone()),
                normalizeGstin(request.gstin()),
                request.addressLine1().trim(),
                blankToNull(request.addressLine2()),
                request.city().trim(),
                request.stateCode().trim(),
                request.postalCode().trim()));
        return token(user, profile);
    }

    @Transactional(readOnly = true)
    public TokenResponse login(LoginRequest request) {
        AppUser user = users.findByEmail(normalizeEmail(request.email())).orElse(null);
        if (user == null) {
            passwordEncoder.matches(request.password(), DUMMY_HASH);
            throw ApiException.unauthorized("Invalid email or password");
        }
        if (!user.isEnabled() || !passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw ApiException.unauthorized("Invalid email or password");
        }
        CustomerProfile profile = profiles.findByUserId(user.getId()).orElse(null);
        return token(user, profile);
    }

    @Transactional(readOnly = true)
    public TokenResponse tokenForUser(Long userId) {
        AppUser user = users.findById(userId)
                .orElseThrow(() -> ApiException.unauthorized("Account no longer exists"));
        if (!user.isEnabled()) {
            throw ApiException.unauthorized("Account is disabled");
        }
        CustomerProfile profile = profiles.findByUserId(userId).orElse(null);
        return token(user, profile);
    }

    @Transactional(readOnly = true)
    public UserResponse me(Long userId) {
        AppUser user = users.findById(userId)
                .orElseThrow(() -> ApiException.unauthorized("Account no longer exists"));
        CustomerProfile profile = profiles.findByUserId(userId).orElse(null);
        if (profile == null && user.getRole() == Role.CUSTOMER) {
            throw new IllegalStateException("Customer profile missing for user " + userId);
        }
        return toUserResponse(user, profile);
    }

    private TokenResponse token(AppUser user, CustomerProfile profile) {
        return new TokenResponse(
                jwtService.issue(user),
                "Bearer",
                jwtService.expiresInSeconds(),
                toUserResponse(user, profile));
    }

    private static UserResponse toUserResponse(AppUser user, CustomerProfile profile) {
        return new UserResponse(
                user.getId(),
                user.getEmail(),
                user.getRole().name(),
                profile == null ? "Administrator" : profile.getFullName(),
                profile == null ? null : profile.getGstin(),
                profile == null ? null : profile.getStateCode());
    }

    private static String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private static String normalizeGstin(String gstin) {
        return gstin == null || gstin.isBlank() ? null : gstin.trim().toUpperCase(Locale.ROOT);
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
