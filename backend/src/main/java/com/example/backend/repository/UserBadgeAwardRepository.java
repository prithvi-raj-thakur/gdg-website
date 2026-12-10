package com.example.backend.repository;

import com.example.backend.domain.UserBadgeAward;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserBadgeAwardRepository extends JpaRepository<UserBadgeAward, UUID> {
    boolean existsByUserIdAndBadgeId(UUID userId, UUID badgeId);
    Optional<UserBadgeAward> findByUserIdAndBadgeId(UUID userId, UUID badgeId);
    List<UserBadgeAward> findAllByUserIdOrderByAwardedAtDesc(UUID userId);
    List<UserBadgeAward> findAllByBadgeId(UUID badgeId);
    void deleteAllByBadgeId(UUID badgeId);
    long countByUserId(UUID userId);
}
