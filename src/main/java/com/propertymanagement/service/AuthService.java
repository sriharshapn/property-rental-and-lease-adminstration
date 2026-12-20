package com.propertymanagement.service;

import com.propertymanagement.dto.AuthResponseDto;
import com.propertymanagement.dto.LoginRequestDto;
import com.propertymanagement.exception.UnauthorizedException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;

/**
 * Handles administrator authentication and HMAC-SHA256 token generation/validation.
 */
@Service
public class AuthService {

    private static final long TOKEN_TTL_SECONDS = 24 * 60 * 60;

    private final String adminEmail;
    private final String adminPassword;
    private final String adminName;
    private final byte[] secretKeyBytes;

    public AuthService(
            @Value("${app.auth.admin-email:admin@proplease.com}") String adminEmail,
            @Value("${app.auth.admin-password:admin123}") String adminPassword,
            @Value("${app.auth.admin-name:PropLease Admin}") String adminName,
            @Value("${app.auth.token-secret:proplease-dev-secret-key-change-in-prod}") String tokenSecret) {
        this.adminEmail = adminEmail.trim();
        this.adminPassword = adminPassword;
        this.adminName = adminName;
        this.secretKeyBytes = tokenSecret.getBytes(StandardCharsets.UTF_8);
    }

    public AuthResponseDto login(LoginRequestDto request) {
        String email = request.getEmail().trim();
        if (!adminEmail.equalsIgnoreCase(email) || !adminPassword.equals(request.getPassword())) {
            throw new UnauthorizedException("Invalid email or password.");
        }
        String token = generateToken(adminEmail);
        return new AuthResponseDto(token, adminEmail, adminName, "ADMIN");
    }

    public AuthResponseDto validateTokenAndGetUser(String token) {
        if (token == null || token.isBlank()) {
            throw new UnauthorizedException("Authentication token is required.");
        }
        String[] parts = token.split("\\.");
        if (parts.length != 2) {
            throw new UnauthorizedException("Invalid authentication token.");
        }

        String payloadB64 = parts[0];
        String signatureB64 = parts[1];
        String expectedSig = sign(payloadB64);

        if (!MessageDigest.isEqual(
                signatureB64.getBytes(StandardCharsets.UTF_8),
                expectedSig.getBytes(StandardCharsets.UTF_8))) {
            throw new UnauthorizedException("Invalid authentication token.");
        }

        String payload = new String(Base64.getUrlDecoder().decode(payloadB64), StandardCharsets.UTF_8);
        String[] fields = payload.split("\\|", 2);
        if (fields.length != 2) {
            throw new UnauthorizedException("Invalid authentication token.");
        }

        String subjectEmail = fields[0];
        long expiresAt;
        try {
            expiresAt = Long.parseLong(fields[1]);
        } catch (NumberFormatException ex) {
            throw new UnauthorizedException("Invalid authentication token.");
        }

        if (Instant.now().getEpochSecond() > expiresAt) {
            throw new UnauthorizedException("Authentication token has expired. Please sign in again.");
        }

        return new AuthResponseDto(token, subjectEmail, adminName, "ADMIN");
    }

    private String generateToken(String email) {
        long expiresAt = Instant.now().getEpochSecond() + TOKEN_TTL_SECONDS;
        String payload = email + "|" + expiresAt;
        String payloadB64 = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(payload.getBytes(StandardCharsets.UTF_8));
        return payloadB64 + "." + sign(payloadB64);
    }

    private String sign(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secretKeyBytes, "HmacSHA256"));
            byte[] raw = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to sign authentication token.", ex);
        }
    }
}
