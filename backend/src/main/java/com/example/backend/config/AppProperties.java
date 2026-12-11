package com.example.backend.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

@Getter
@Setter
@ConfigurationProperties(prefix = "app")
public class AppProperties {

    private String frontendUrl = "http://localhost:3000";
    private Jwt jwt = new Jwt();
    private Resend resend = new Resend();
    private Google google = new Google();
    private Github github = new Github();
    private Verification verification = new Verification();
    private Cloudinary cloudinary = new Cloudinary();
    private Admin admin = new Admin();

    @Getter
    @Setter
    public static class Admin {
        private String email = "";
        private String password = "";
        private String name = "Chapter Admin";
    }

    @Getter
    @Setter
    public static class Jwt {
        private String secret = "change-me-in-production-use-at-least-32-chars-secret-key";
        private long expirationMs = 86_400_000L; // 24 hours
        private long rememberMeExpirationMs = 2_592_000_000L; // 30 days
        private String cookieName = "gdg_token";
        private boolean cookieSecure = false;
    }

    @Getter
    @Setter
    public static class Resend {
        private String apiKey = "";
        private String fromEmail = "GDG on Campus NSEC <onboarding@resend.dev>";
        private String apiUrl = "https://api.resend.com/emails";
    }

    @Getter
    @Setter
    public static class Google {
        private String clientId = "";
        private String clientSecret = "";
        private String redirectUri = "http://localhost:3000/api/auth/participant/google/callback";
    }

    @Getter
    @Setter
    public static class Verification {
        private long expirationHours = 24L;
        private long otpExpirationMinutes = 10L;
        private int maxOtpAttempts = 5;
    }

    @Getter
    @Setter
    public static class Cloudinary {
        private String cloudName = "";
        private String apiKey = "";
        private String apiSecret = "";
        private String folder = "gdg-nsec/avatars";
    }

    @Getter
    @Setter
    public static class Github {
        private String clientId = "";
        private String clientSecret = "";
        private String redirectUri = "http://localhost:3000/api/profile/github/callback";
        private boolean autoSyncEnabled = true;
        private Duration statsSyncInterval = Duration.ofDays(2);
    }
}

