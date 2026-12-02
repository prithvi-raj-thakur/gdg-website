package com.example.backend.service;

import com.example.backend.config.AppProperties;
import com.example.backend.domain.AppUser;
import com.example.backend.domain.UserRole;
import org.springframework.stereotype.Service;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
public class JwtService {

    private static final String HMAC_ALGORITHM = "HmacSHA256";
    private static final String HEADER_B64 = Base64.getUrlEncoder()
        .withoutPadding()
        .encodeToString("{\"alg\":\"HS256\",\"typ\":\"JWT\"}".getBytes(StandardCharsets.UTF_8));

    private final AppProperties appProperties;
    private final ObjectMapper objectMapper;

    public JwtService(AppProperties appProperties, ObjectMapper objectMapper) {
        this.appProperties = appProperties;
        this.objectMapper = objectMapper;
    }

    public String generateUserToken(AppUser user, boolean keepSignedIn) {
        long ttlMs = keepSignedIn
            ? appProperties.getJwt().getRememberMeExpirationMs()
            : appProperties.getJwt().getExpirationMs();

        Instant now = Instant.now();
        Instant exp = now.plusMillis(ttlMs);

        Map<String, Object> claims = new LinkedHashMap<>();
        claims.put("sub", user.getId().toString());
        claims.put("email", user.getEmail());
        claims.put("role", user.getRole().name());
        claims.put("iat", now.getEpochSecond());
        claims.put("exp", exp.getEpochSecond());

        return signClaims(claims);
    }

    public String generateStateToken(String nonce) {
        return generateStateToken(nonce, "google_oauth_state");
    }

    public String generateStateToken(String nonce, String purpose) {
        Instant now = Instant.now();
        Map<String, Object> claims = new LinkedHashMap<>();
        claims.put("nonce", nonce);
        claims.put("purpose", purpose);
        claims.put("iat", now.getEpochSecond());
        claims.put("exp", now.plusSeconds(600).getEpochSecond());
        return signClaims(claims);
    }

    public Optional<JwtUserClaims> parseAndValidateUserToken(String token) {
        return parseClaims(token).flatMap(claims -> {
            Object subObj = claims.get("sub");
            Object emailObj = claims.get("email");
            Object roleObj = claims.get("role");
            if (subObj == null || emailObj == null || roleObj == null) {
                return Optional.empty();
            }
            try {
                UUID userId = UUID.fromString(subObj.toString());
                UserRole role = UserRole.valueOf(roleObj.toString());
                return Optional.of(new JwtUserClaims(userId, emailObj.toString(), role));
            } catch (IllegalArgumentException ex) {
                return Optional.empty();
            }
        });
    }

    public boolean validateStateToken(String token, String expectedNonce) {
        return validateStateToken(token, expectedNonce, "google_oauth_state");
    }

    public boolean validateStateToken(String token, String expectedNonce, String expectedPurpose) {
        return parseClaims(token)
            .filter(claims -> expectedPurpose.equals(claims.get("purpose")))
            .filter(claims -> expectedNonce != null && expectedNonce.equals(claims.get("nonce")))
            .isPresent();
    }

    private String signClaims(Map<String, Object> claims) {
        byte[] payloadBytes = objectMapper.writeValueAsBytes(claims);
        String payloadB64 = Base64.getUrlEncoder().withoutPadding().encodeToString(payloadBytes);
        String signingInput = HEADER_B64 + "." + payloadB64;
        String signatureB64 = hmacSha256(signingInput);
        return signingInput + "." + signatureB64;
    }

    private Optional<Map<String, Object>> parseClaims(String token) {
        if (token == null || token.isBlank()) {
            return Optional.empty();
        }
        String[] parts = token.split("\\.");
        if (parts.length != 3) {
            return Optional.empty();
        }

        String signingInput = parts[0] + "." + parts[1];
        String expectedSig = hmacSha256(signingInput);
        if (!MessageDigest.isEqual(
            expectedSig.getBytes(StandardCharsets.UTF_8),
            parts[2].getBytes(StandardCharsets.UTF_8)
        )) {
            return Optional.empty();
        }

        try {
            byte[] payloadBytes = Base64.getUrlDecoder().decode(parts[1]);
            Map<String, Object> claims = objectMapper.readValue(payloadBytes, new TypeReference<>() {});
            Object expObj = claims.get("exp");
            if (!(expObj instanceof Number expNum)) {
                return Optional.empty();
            }
            if (Instant.now().getEpochSecond() >= expNum.longValue()) {
                return Optional.empty();
            }
            return Optional.of(claims);
        } catch (Exception ex) {
            return Optional.empty();
        }
    }

    private String hmacSha256(String data) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALGORITHM);
            byte[] secretBytes = appProperties.getJwt().getSecret().getBytes(StandardCharsets.UTF_8);
            mac.init(new SecretKeySpec(secretBytes, HMAC_ALGORITHM));
            byte[] sig = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(sig);
        } catch (Exception e) {
            throw new IllegalStateException("Failed to compute JWT HMAC", e);
        }
    }

    public record JwtUserClaims(UUID userId, String email, UserRole role) {}
}

