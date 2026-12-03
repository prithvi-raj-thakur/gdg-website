package com.example.backend.controller;

import com.example.backend.domain.AppUser;
import com.example.backend.domain.CoreTeamStatus;
import com.example.backend.domain.UserRole;
import com.example.backend.exception.ApiException;
import com.example.backend.repository.AppUserRepository;
import com.example.backend.service.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/core-team")
public class AdminCoreTeamController {

    public record CoreTeamMemberDto(
        UUID id,
        String fullName,
        String email,
        String domain,
        CoreTeamStatus status,
        Instant createdAt
    ) {
        static CoreTeamMemberDto from(AppUser user) {
            return new CoreTeamMemberDto(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getCoreTeamDomain(),
                user.getCoreTeamStatus() != null ? user.getCoreTeamStatus() : CoreTeamStatus.PENDING,
                user.getCreatedAt()
            );
        }
    }

    private final AppUserRepository userRepository;
    private final JdbcTemplate jdbcTemplate;

    public AdminCoreTeamController(AppUserRepository userRepository, JdbcTemplate jdbcTemplate) {
        this.userRepository = userRepository;
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping("/requests")
    public ResponseEntity<List<CoreTeamMemberDto>> listCoreTeamRequests(Authentication authentication) {
        requireAdmin(authentication);
        List<CoreTeamMemberDto> members = userRepository
            .findByRoleOrderByCreatedAtDesc(UserRole.CORE_TEAM)
            .stream()
            .map(CoreTeamMemberDto::from)
            .toList();
        return ResponseEntity.ok(members);
    }

    @PostMapping("/requests/{userId}/approve")
    @Transactional
    public ResponseEntity<CoreTeamMemberDto> approveCoreTeamMember(
        Authentication authentication,
        @PathVariable UUID userId
    ) {
        return updateStatus(authentication, userId, CoreTeamStatus.APPROVED);
    }

    @PostMapping("/requests/{userId}/reject")
    @Transactional
    public ResponseEntity<CoreTeamMemberDto> rejectCoreTeamMember(
        Authentication authentication,
        @PathVariable UUID userId
    ) {
        return updateStatus(authentication, userId, CoreTeamStatus.REJECTED);
    }

    @DeleteMapping("/requests/{userId}")
    @Transactional
    public ResponseEntity<Map<String, Object>> deleteCoreTeamMember(
        Authentication authentication,
        @PathVariable UUID userId
    ) {
        requireAdmin(authentication);
        AppUser member = userRepository.findById(userId)
            .orElseThrow(() -> new ApiException(
                HttpStatus.NOT_FOUND,
                "USER_NOT_FOUND",
                "Core Team member not found."
            ));

        if (member.getRole() != UserRole.CORE_TEAM) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "INVALID_ROLE",
                "Only Core Team members can be removed from here."
            );
        }

        // Remove any dependent child rows safely before deleting user
        jdbcTemplate.update("DELETE FROM email_verification_tokens WHERE user_id = ?", userId);
        jdbcTemplate.update("DELETE FROM xp_transactions WHERE user_id = ?", userId);
        jdbcTemplate.update("DELETE FROM event_registrations WHERE user_id = ?", userId);
        jdbcTemplate.update("DELETE FROM user_badge_awards WHERE user_id = ?", userId);
        userRepository.delete(member);

        return ResponseEntity.ok(Map.of("deleted", true, "id", userId));
    }

    private ResponseEntity<CoreTeamMemberDto> updateStatus(
        Authentication authentication,
        UUID userId,
        CoreTeamStatus nextStatus
    ) {
        requireAdmin(authentication);
        AppUser member = userRepository.findById(userId)
            .orElseThrow(() -> new ApiException(
                HttpStatus.NOT_FOUND,
                "USER_NOT_FOUND",
                "Core Team user not found."
            ));

        if (member.getRole() != UserRole.CORE_TEAM) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "INVALID_ROLE",
                "Only Core Team members can be approved or rejected."
            );
        }

        member.setCoreTeamStatus(nextStatus);
        AppUser saved = userRepository.save(member);
        return ResponseEntity.ok(CoreTeamMemberDto.from(saved));
    }

    private static void requireAdmin(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof JwtService.JwtUserClaims claims)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Please sign in to continue.");
        }
        if (claims.role() != UserRole.ADMIN) {
            throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Only Admin can verify Core Team requests.");
        }
    }
}
