package com.example.backend.repository;

import com.example.backend.domain.EventRegistration;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface EventRegistrationRepository extends JpaRepository<EventRegistration, UUID> {
    Optional<EventRegistration> findByUserIdAndEventId(UUID userId, UUID eventId);
    List<EventRegistration> findAllByUserId(UUID userId);

    @Query("select r from EventRegistration r join fetch r.user where r.event.id = :eventId order by r.registeredAt asc")
    List<EventRegistration> findAllByEventIdWithUserOrderByRegisteredAtAsc(@Param("eventId") UUID eventId);

    @Query("select r from EventRegistration r join fetch r.event e join fetch r.user u order by r.registeredAt asc")
    List<EventRegistration> findAllWithEventAndUserOrderByRegisteredAtAsc();

    @Query("select r from EventRegistration r join fetch r.event e join fetch r.user u where lower(trim(e.coreTeamDomain)) = lower(trim(:domain)) order by r.registeredAt asc")
    List<EventRegistration> findAllByDomainWithEventAndUserOrderByRegisteredAtAsc(@Param("domain") String domain);

    @Query("select r.event.id, count(r) from EventRegistration r group by r.event.id")
    List<Object[]> countGroupedByEvent();

    @Query("select r.event.id, count(r) from EventRegistration r where r.attended = true group by r.event.id")
    List<Object[]> countAttendedGroupedByEvent();

    long countByEventId(UUID eventId);

    long countByEventIdAndAttendedTrue(UUID eventId);

    long countByUserIdAndAttendedTrue(UUID userId);
}
