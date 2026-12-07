package com.example.backend.repository;

import com.example.backend.domain.XpTransaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface XpTransactionRepository extends JpaRepository<XpTransaction, UUID> {

    boolean existsByAwardKey(String awardKey);

    Optional<XpTransaction> findByAwardKey(String awardKey);

    List<XpTransaction> findAllByUserIdOrderByCreatedAtDesc(UUID userId);

    @Query("SELECT t.user.id, COALESCE(SUM(t.amount), 0) FROM XpTransaction t WHERE t.createdAt >= :since GROUP BY t.user.id")
    List<Object[]> sumXpByUserSince(@Param("since") Instant since);
}
