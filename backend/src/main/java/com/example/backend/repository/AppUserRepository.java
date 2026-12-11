package com.example.backend.repository;

import com.example.backend.domain.AppUser;
import com.example.backend.domain.UserRole;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AppUserRepository extends JpaRepository<AppUser, UUID> {
    Optional<AppUser> findByEmailIgnoreCase(String email);
    Optional<AppUser> findByGoogleId(String googleId);
    List<AppUser> findByRoleOrderByTotalXpDescCreatedAtAsc(UserRole role);
    List<AppUser> findByRoleOrderByCreatedAtDesc(UserRole role);

    @Query("""
        SELECT u FROM AppUser u
        WHERE u.githubAccessToken IS NOT NULL
          AND TRIM(u.githubAccessToken) <> ''
          AND (u.githubSyncedAt IS NULL OR u.githubSyncedAt <= :staleBefore)
        """)
    List<AppUser> findUsersNeedingGithubSync(@Param("staleBefore") Instant staleBefore);
}

