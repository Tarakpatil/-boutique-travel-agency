package com.boutiquetravel.auth;

import com.boutiquetravel.security.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import static com.boutiquetravel.auth.AuthDtos.LoginRequest;
import static com.boutiquetravel.auth.AuthDtos.RegisterRequest;
import static com.boutiquetravel.auth.AuthDtos.TokenResponse;
import static com.boutiquetravel.auth.AuthDtos.UserResponse;

@Tag(name = "Authentication")
@RestController
@RequestMapping({"/api/v1/auth", "/api/auth"})
public class AuthController {

    private final AuthService authService;
    private final CurrentUser currentUser;
    private final RefreshTokenService refreshTokenService;

    public AuthController(AuthService authService, CurrentUser currentUser, RefreshTokenService refreshTokenService) {
        this.authService = authService;
        this.currentUser = currentUser;
        this.refreshTokenService = refreshTokenService;
    }

    @Operation(summary = "Register a customer and receive an access token")
    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public TokenResponse register(@Valid @RequestBody RegisterRequest request,
                                  HttpServletRequest httpRequest,
                                  HttpServletResponse response) {
        TokenResponse token = authService.register(request);
        setRefreshCookie(response, refreshTokenService.issueForLogin(token.user().id(), httpRequest));
        return token;
    }

    @Operation(summary = "Exchange email and password for a JWT")
    @PostMapping("/login")
    public TokenResponse login(@Valid @RequestBody LoginRequest request,
                               HttpServletRequest httpRequest,
                               HttpServletResponse response) {
        TokenResponse token = authService.login(request);
        setRefreshCookie(response, refreshTokenService.issueForLogin(token.user().id(), httpRequest));
        return token;
    }

    @Operation(summary = "Rotate refresh cookie and issue a new access token")
    @PostMapping("/refresh")
    public TokenResponse refresh(HttpServletRequest request, HttpServletResponse response) {
        RefreshTokenService.RotationResult rotated = refreshTokenService.rotate(request);
        TokenResponse token = authService.tokenForUser(rotated.userId());
        setRefreshCookie(response, rotated.cookie());
        return token;
    }

    @Operation(summary = "Log out and clear refresh cookie")
    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(HttpServletRequest request, HttpServletResponse response) {
        refreshTokenService.revokeFromRequest(request);
        clearRefreshCookie(response);
    }

    @Operation(summary = "Current authenticated user")
    @GetMapping("/me")
    public UserResponse me() {
        return authService.me(currentUser.id());
    }

    private void setRefreshCookie(HttpServletResponse response, ResponseCookie cookie) {
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private void clearRefreshCookie(HttpServletResponse response) {
        response.addHeader(HttpHeaders.SET_COOKIE, refreshTokenService.clearCookie().toString());
    }
}
