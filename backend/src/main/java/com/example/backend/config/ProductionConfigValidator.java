package com.example.backend.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;

/**
 * Fails fast on startup in the {@code prod} profile if critical secrets
 * are missing or left on insecure development defaults.
 */
@Component
@Profile("prod")
@Order(Ordered.HIGHEST_PRECEDENCE)
public class ProductionConfigValidator implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(ProductionConfigValidator.class);

    private final AppProperties appProperties;
    private final Environment environment;

    public ProductionConfigValidator(AppProperties appProperties, Environment environment) {
        this.appProperties = appProperties;
        this.environment = environment;
    }

    @Override
    public void run(ApplicationArguments args) {
        String jwtSecret = appProperties.getJwt().getSecret();
        if (jwtSecret == null
            || jwtSecret.isBlank()
            || jwtSecret.getBytes(StandardCharsets.UTF_8).length < 32
            || jwtSecret.startsWith("dev-only")
            || jwtSecret.startsWith("change-me")) {
            throw new IllegalStateException(
                "JWT_SECRET must be set to a strong random secret (>= 32 bytes) in production."
            );
        }

        String dbUrl = environment.getProperty("spring.datasource.url");
        if (dbUrl == null || dbUrl.isBlank() || dbUrl.contains("localhost")) {
            throw new IllegalStateException(
                "DATABASE_URL (or NEON_DATABASE_URL) must be configured for production (non-localhost)."
            );
        }

        String frontendUrl = appProperties.getFrontendUrl();
        if (frontendUrl == null || frontendUrl.isBlank()) {
            throw new IllegalStateException(
                "FRONTEND_URL must be configured in production."
            );
        }
        if (frontendUrl.contains("localhost") || frontendUrl.contains("127.0.0.1")) {
            log.warn("FRONTEND_URL ({}) points to localhost. Update FRONTEND_URL to your deployed HTTPS frontend URL before public launch.", frontendUrl);
        }
    }
}
