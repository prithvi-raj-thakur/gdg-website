package com.example.backend.repository;

import com.example.backend.domain.AppUser;
import com.example.backend.domain.UserRole;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AppUserRepository extends JpaRepository<AppUser, UUID> {
    Optional<AppUser> findByEmailIgnoreCase(String email);
    Optional<AppUser> findByGoogleId(String googleId);
    List<AppUser> findByRoleOrderByTotalXpDescCreatedAtAsc(UserRole role);
    List<AppUser> findByRoleOrderByCreatedAtDesc(UserRole role);
}

