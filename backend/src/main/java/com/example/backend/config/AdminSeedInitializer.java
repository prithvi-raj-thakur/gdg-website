package com.example.backend.config;

import com.example.backend.domain.AppUser;
import com.example.backend.domain.AuthProvider;
import com.example.backend.domain.CoreTeamStatus;
import com.example.backend.domain.UserRole;
import com.example.backend.repository.AppUserRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import javax.sql.DataSource;
import java.sql.Connection;

@Component
public class AdminSeedInitializer implements ApplicationRunner {

    private final AppUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AppProperties appProperties;
    private final DataSource dataSource;
    private final JdbcTemplate jdbcTemplate;

    public AdminSeedInitializer(
            AppUserRepository userRepository,
            PasswordEncoder passwordEncoder,
            AppProperties appProperties,
            DataSource dataSource,
            JdbcTemplate jdbcTemplate) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.appProperties = appProperties;
        this.dataSource = dataSource;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        syncPostgresEnumConstraints();

        String rawEmail = appProperties.getAdmin().getEmail();
        String rawPassword = appProperties.getAdmin().getPassword();
        String rawName = appProperties.getAdmin().getName();

        if (rawEmail == null || rawEmail.isBlank() || rawPassword == null || rawPassword.isBlank()) {
            return;
        }

        String adminEmail = rawEmail.trim().toLowerCase();
        String adminName = (rawName != null && !rawName.isBlank()) ? rawName.trim() : "Chapter Admin";

        AppUser admin = userRepository.findByEmailIgnoreCase(adminEmail).orElseGet(AppUser::new);
        boolean dirty = false;

        if (admin.getId() == null) {
            admin.setFullName(adminName);
            admin.setEmail(adminEmail);
            admin.setAuthProvider(AuthProvider.LOCAL);
            dirty = true;
        }
        if (admin.getRole() != UserRole.ADMIN) {
            admin.setRole(UserRole.ADMIN);
            dirty = true;
        }
        if (!admin.isEmailVerified()) {
            admin.setEmailVerified(true);
            dirty = true;
        }
        if (!admin.isAgreedCodeOfConduct()) {
            admin.setAgreedCodeOfConduct(true);
            dirty = true;
        }
        if (admin.getCoreTeamStatus() != CoreTeamStatus.APPROVED) {
            admin.setCoreTeamStatus(CoreTeamStatus.APPROVED);
            dirty = true;
        }
        if (admin.getPasswordHash() == null || !passwordEncoder.matches(rawPassword, admin.getPasswordHash())) {
            admin.setPasswordHash(passwordEncoder.encode(rawPassword));
            dirty = true;
        }

        if (dirty) {
            userRepository.save(admin);
        }
    }

    private void syncPostgresEnumConstraints() {
        try (Connection conn = dataSource.getConnection()) {
            String product = conn.getMetaData().getDatabaseProductName();
            if (product == null || !product.toLowerCase().contains("postgresql")) {
                return;
            }
        } catch (Exception ex) {
            return;
        }

        String sql = "DO $$ "
                + "DECLARE c_name text; "
                + "BEGIN "
                + "FOR c_name IN "
                + "SELECT con.conname "
                + "FROM pg_constraint con "
                + "JOIN pg_class rel ON rel.oid = con.conrelid "
                + "JOIN pg_attribute att ON att.attrelid = rel.oid AND att.attnum = ANY(con.conkey) "
                + "WHERE rel.relname = 'app_users' AND con.contype = 'c' AND att.attname = 'role' "
                + "LOOP "
                + "EXECUTE format('ALTER TABLE app_users DROP CONSTRAINT IF EXISTS %I', c_name); "
                + "END LOOP; "
                + "END $$; "
                + "ALTER TABLE app_users ADD CONSTRAINT app_users_role_check "
                + "CHECK (role IN ('PARTICIPANT', 'CORE_TEAM', 'ADMIN')); "
                + "DO $$ BEGIN "
                + "IF to_regclass('public.community_events') IS NOT NULL THEN "
                + "ALTER TABLE community_events ALTER COLUMN description TYPE TEXT; "
                + "END IF; "
                + "END $$;";
        jdbcTemplate.execute(sql);
    }
}
// good morning