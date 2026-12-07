package com.example.backend.service;

import com.example.backend.domain.*;
import com.example.backend.exception.ApiException;
import com.example.backend.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;

@Service
public class XpService {

    public static final int GITHUB_OAUTH_XP = 20;
    public static final int SOCIAL_LINK_XP = 5;

    private record SocialLinkRule(
        String keySuffix,
        String description,
        Function<AppUser, String> extractor
    ) {}

    private static final List<SocialLinkRule> SOCIAL_RULES = List.of(
        new SocialLinkRule("SOCIAL_GITHUB", "Added GitHub social link", AppUser::getGithubUrl),
        new SocialLinkRule("SOCIAL_LINKEDIN", "Added LinkedIn social link", AppUser::getLinkedinUrl),
        new SocialLinkRule("SOCIAL_INSTAGRAM", "Added Instagram social link", AppUser::getInstagramUrl),
        new SocialLinkRule("SOCIAL_YOUTUBE", "Added YouTube social link", AppUser::getYoutubeUrl),
        new SocialLinkRule("SOCIAL_WEBSITE", "Added Website / Portfolio link", AppUser::getWebsiteUrl)
    );

    private final AppUserRepository userRepository;
    private final XpTransactionRepository xpTransactionRepository;
    private final CommunityEventRepository eventRepository;
    private final EventRegistrationRepository registrationRepository;
    private final CustomBadgeRepository badgeRepository;
    private final UserBadgeAwardRepository badgeAwardRepository;

    public XpService(
        AppUserRepository userRepository,
        XpTransactionRepository xpTransactionRepository,
        CommunityEventRepository eventRepository,
        EventRegistrationRepository registrationRepository,
        CustomBadgeRepository badgeRepository,
        UserBadgeAwardRepository badgeAwardRepository
    ) {
        this.userRepository = userRepository;
        this.xpTransactionRepository = xpTransactionRepository;
        this.eventRepository = eventRepository;
        this.registrationRepository = registrationRepository;
        this.badgeRepository = badgeRepository;
        this.badgeAwardRepository = badgeAwardRepository;
    }

    /**
     * Awards idempotent profile XP for GitHub OAuth (+20) and each social link (+5).
     * Never grants repeat XP when editing links or disconnecting/reconnecting GitHub.
     */
    @Transactional
    public AppUser reconcileProfileXp(AppUser user) {
        boolean changed = false;

        boolean hasGitHubConnected =
            hasText(user.getGithubId()) || hasText(user.getGithubUsername());
        if (hasGitHubConnected) {
            changed |= awardIfAbsent(
                user,
                "GITHUB_OAUTH",
                XpSourceType.GITHUB_OAUTH,
                "Connected GitHub account via OAuth",
                GITHUB_OAUTH_XP
            );
        }

        for (SocialLinkRule rule : SOCIAL_RULES) {
            if (hasText(rule.extractor().apply(user))) {
                changed |= awardIfAbsent(
                    user,
                    rule.keySuffix(),
                    XpSourceType.SOCIAL_LINK,
                    rule.description(),
                    SOCIAL_LINK_XP
                );
            }
        }

        return changed ? userRepository.save(user) : user;
    }

    /**
     * Marks a participant as having attended an event and awards its custom XP once.
     */
    @Transactional
    public AppUser awardEventAttendance(UUID eventId, UUID userId) {
        CommunityEvent event = eventRepository.findById(eventId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "EVENT_NOT_FOUND", "Event not found."));
        AppUser user = userRepository.findById(userId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found."));

        EventRegistration registration = registrationRepository
            .findByUserIdAndEventId(userId, eventId)
            .orElseGet(() -> {
                EventRegistration created = new EventRegistration();
                created.setUser(user);
                created.setEvent(event);
                return created;
            });

        if (!registration.isAttended()) {
            registration.setAttended(true);
            registration.setAttendedAt(Instant.now());
            registrationRepository.save(registration);
        }

        boolean awarded = false;
        if (event.getXpReward() > 0) {
            awarded = awardIfAbsent(
                user,
                "EVENT:" + event.getId(),
                XpSourceType.EVENT_ATTENDANCE,
                "Attended event: " + event.getTitle(),
                event.getXpReward()
            );
        }

        return awarded ? userRepository.save(user) : user;
    }

    /**
     * Unmarks a participant's event attendance and revokes the previously awarded event XP.
     */
    @Transactional
    public AppUser revokeEventAttendance(UUID eventId, UUID userId) {
        AppUser user = userRepository.findById(userId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found."));

        registrationRepository.findByUserIdAndEventId(userId, eventId).ifPresent(registration -> {
            if (registration.isAttended()) {
                registration.setAttended(false);
                registration.setAttendedAt(null);
                registrationRepository.save(registration);
            }
        });

        String awardKey = user.getId() + ":EVENT:" + eventId;
        xpTransactionRepository.findByAwardKey(awardKey).ifPresent(tx -> {
            user.setTotalXp(Math.max(0, user.getTotalXp() - Math.max(0, tx.getAmount())));
            userRepository.save(user);
            xpTransactionRepository.delete(tx);
            xpTransactionRepository.flush();
        });

        return user;
    }

    /**
     * Synchronizes attendance for all registered participants of an event.
     * Awards XP idempotently for marked participants and revokes XP for unmarked ones.
     */
    @Transactional
    public void syncEventAttendance(UUID eventId, Set<UUID> attendedUserIds) {
        List<EventRegistration> regs = registrationRepository.findAllByEventIdWithUserOrderByRegisteredAtAsc(eventId);
        for (EventRegistration reg : regs) {
            UUID uid = reg.getUser().getId();
            if (attendedUserIds.contains(uid)) {
                awardEventAttendance(eventId, uid);
            } else {
                revokeEventAttendance(eventId, uid);
            }
        }
    }

    /**
     * Awards a custom badge to a participant and grants the badge's custom XP once.
     */
    @Transactional
    public AppUser awardBadge(UUID badgeId, UUID userId) {
        CustomBadge badge = badgeRepository.findById(badgeId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "BADGE_NOT_FOUND", "Badge not found."));
        AppUser user = userRepository.findById(userId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "USER_NOT_FOUND", "User not found."));

        if (!badgeAwardRepository.existsByUserIdAndBadgeId(userId, badgeId)) {
            UserBadgeAward award = new UserBadgeAward();
            award.setUser(user);
            award.setBadge(badge);
            badgeAwardRepository.save(award);
        }

        boolean awarded = false;
        if (badge.getXpReward() > 0) {
            awarded = awardIfAbsent(
                user,
                "BADGE:" + badge.getId(),
                XpSourceType.BADGE,
                "Earned badge: " + badge.getName(),
                badge.getXpReward()
            );
        }

        return awarded ? userRepository.save(user) : user;
    }

    private boolean awardIfAbsent(
        AppUser user,
        String suffixKey,
        XpSourceType sourceType,
        String description,
        int amount
    ) {
        if (amount <= 0) {
            return false;
        }
        String awardKey = user.getId() + ":" + suffixKey;
        if (xpTransactionRepository.existsByAwardKey(awardKey)) {
            return false;
        }

        XpTransaction tx = new XpTransaction();
        tx.setUser(user);
        tx.setAwardKey(awardKey);
        tx.setSourceType(sourceType);
        tx.setDescription(description);
        tx.setAmount(amount);
        xpTransactionRepository.save(tx);

        user.setTotalXp(Math.max(0, user.getTotalXp()) + amount);
        return true;
    }

    private static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }
}
