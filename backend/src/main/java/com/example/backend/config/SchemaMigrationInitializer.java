package com.example.backend.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Ensures schema constraint updates (such as multi-certificate support per event)
 * apply cleanly on existing PostgreSQL databases without manual SQL intervention.
 */
@Component
@Order(1)
public class SchemaMigrationInitializer implements CommandLineRunner {

    private final JdbcTemplate jdbcTemplate;

    public SchemaMigrationInitializer(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(String... args) {
        try {
            jdbcTemplate.execute(
                "ALTER TABLE event_certificates DROP CONSTRAINT IF EXISTS uk_event_cert_event_user"
            );
            jdbcTemplate.execute(
                "UPDATE event_certificates SET certificate_type = 'Participation' " +
                "WHERE certificate_type IS NULL OR TRIM(certificate_type) = ''"
            );
            jdbcTemplate.execute("ALTER TABLE custom_badges ADD COLUMN IF NOT EXISTS image_url TEXT");
            jdbcTemplate.execute("ALTER TABLE custom_badges ADD COLUMN IF NOT EXISTS core_team_domain VARCHAR(80)");
            jdbcTemplate.execute("ALTER TABLE custom_badges ADD COLUMN IF NOT EXISTS created_by_user_id UUID");
        } catch (Exception ignored) {
            // Safe fallback if table is being initialized for the first time
        }
    }
}
