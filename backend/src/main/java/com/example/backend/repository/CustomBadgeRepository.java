package com.example.backend.repository;

import com.example.backend.domain.CustomBadge;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CustomBadgeRepository extends JpaRepository<CustomBadge, UUID> {
    List<CustomBadge> findAllByOrderByCreatedAtAsc();
    List<CustomBadge> findAllByCoreTeamDomainIgnoreCaseOrderByCreatedAtDesc(String coreTeamDomain);
    Optional<CustomBadge> findByNameIgnoreCase(String name);
}
