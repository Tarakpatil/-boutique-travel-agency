package com.boutiquetravel.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class AuthDtos {

    public static final String GSTIN_REGEX =
            "^$|^[0-9]{2}[A-Za-z]{5}[0-9]{4}[A-Za-z][1-9A-Za-z]Z[0-9A-Za-z]$";
    public static final String STATE_CODE_REGEX = "^[0-9]{2}$";
    public static final String POSTAL_CODE_REGEX = "^[0-9]{6}$";

    private AuthDtos() {
    }

    public record RegisterRequest(
            @NotBlank @Email @Size(max = 320) String email,
            @NotBlank @Size(min = 10, max = 72, message = "Password must be 10-72 characters") String password,
            @NotBlank @Size(max = 150) String fullName,
            @Pattern(regexp = "^$|^[0-9+()\\-\\s]{7,30}$", message = "Phone number is invalid") String phone,
            @Pattern(regexp = GSTIN_REGEX, message = "GSTIN format is invalid") String gstin,
            @NotBlank @Size(max = 200) String addressLine1,
            @Size(max = 200) String addressLine2,
            @NotBlank @Size(max = 100) String city,
            @NotBlank @Pattern(regexp = STATE_CODE_REGEX, message = "State code must be two digits") String stateCode,
            @NotBlank @Pattern(regexp = POSTAL_CODE_REGEX, message = "Postal code must be six digits") String postalCode
    ) {
    }

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {
    }

    public record TokenResponse(
            String accessToken,
            String tokenType,
            long expiresIn,
            UserResponse user
    ) {
    }

    public record UserResponse(
            Long id,
            String email,
            String role,
            String fullName,
            String gstin,
            String stateCode
    ) {
    }
}
