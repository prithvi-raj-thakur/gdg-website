package com.example.backend.repository;

import com.example.backend.domain.CommunityEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface CommunityEventRepository extends JpaRepository<CommunityEvent, UUID> {
    List<CommunityEvent> findAllByOrderByEventDateAsc();
}
