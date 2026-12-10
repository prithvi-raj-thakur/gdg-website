package com.example.backend.security;

import com.example.backend.config.RateLimitConfig;
import com.example.backend.config.RateLimitConfig.RateLimitPolicy;
import com.example.backend.service.JwtService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.net.InetAddress;
import java.net.UnknownHostException;
import java.util.List;
import java.util.Optional;
import java.util.regex.Pattern;

/**
 * Resolves the applicable {@link RateLimitPolicy} for a request and computes
 * the bucket key (authenticated database user ID or trusted client IP).
 */
@Component
public class RateLimitKeyResolver {

    private static final Pattern IPV4_PATTERN = Pattern.compile("^(?:\\d{1,3}\\.){3}\\d{1,3}$");
    private static final Pattern IPV6_PATTERN = Pattern.compile("^[0-9a-fA-F:]+$");

    private final RateLimitConfig config;

    public RateLimitKeyResolver(RateLimitConfig config) {
        this.config = config;
    }

    public Optional<RateLimitPolicy> resolvePolicy(HttpServletRequest request) {
        String method = request.getMethod();
        if ("OPTIONS".equalsIgnoreCase(method)) {
            return Optional.empty();
        }

        String path = extractPath(request);
        if (!path.startsWith("/api/")) {
            return Optional.empty();
        }

        if ("POST".equalsIgnoreCase(method)) {
            if ("/api/auth/participant/login".equals(path)
                || "/api/auth/core-team/login".equals(path)
                || "/api/auth/admin/login".equals(path)
                || "/api/auth/participant/verify-otp".equals(path)) {
                return Optional.of(RateLimitPolicy.LOGIN);
            }
            if ("/api/auth/participant/register".equals(path)
                || "/api/auth/core-team/register".equals(path)) {
                return Optional.of(RateLimitPolicy.SIGNUP);
            }
            if ("/api/auth/participant/resend-verification".equals(path)) {
                return Optional.of(RateLimitPolicy.OTP);
            }
            if (isEventRegistrationPath(path)) {
                return Optional.of(RateLimitPolicy.EVENT_REGISTRATION);
            }
        }

        if ("DELETE".equalsIgnoreCase(method) && isEventRegistrationPath(path)) {
            return Optional.of(RateLimitPolicy.EVENT_REGISTRATION);
        }

        if ("GET".equalsIgnoreCase(method)) {
            if ("/api/events/domain-insights".equals(path)
                || "/api/admin/overview-stats".equals(path)
                || "/api/admin/certificates-overview".equals(path)
                || "/api/achievements".equals(path)) {
                return Optional.of(RateLimitPolicy.STATISTICS);
            }
            if ("/api/events".equals(path) || isEventParticipantsPath(path)) {
                return Optional.of(RateLimitPolicy.EVENT_LISTING);
            }
            if ("/api/certificates/my".equals(path)
                || path.startsWith("/api/certificates/verify/")
                || path.startsWith("/api/certificates/event/")) {
                return Optional.of(RateLimitPolicy.CERTIFICATE_DOWNLOAD);
            }
            if ("/api/leaderboard".equals(path)) {
                return Optional.of(RateLimitPolicy.LEADERBOARD);
            }
        }

        return Optional.empty();
    }

    public String resolveKey(HttpServletRequest request, RateLimitPolicy policy) {
        if (!policy.isIpOnly()) {
            String userKey = resolveAuthenticatedUserKey();
            if (userKey != null) {
                return userKey;
            }
        }
        return "ip:" + resolveClientIp(request);
    }

    public String resolveClientIp(HttpServletRequest request) {
        String remoteAddr = normalizeIpLiteral(request.getRemoteAddr());
        if (config.getProxy().isTrustForwardedHeaders() && remoteAddr != null && isTrustedProxy(remoteAddr)) {
            String forwardedFor = request.getHeader("X-Forwarded-For");
            if (forwardedFor != null && !forwardedFor.isBlank()) {
                String[] hops = forwardedFor.split(",");
                for (int i = hops.length - 1; i >= 0; i--) {
                    String candidate = normalizeIpLiteral(hops[i]);
                    if (candidate != null && !isTrustedProxy(candidate)) {
                        return candidate;
                    }
                }
                for (String hop : hops) {
                    String candidate = normalizeIpLiteral(hop);
                    if (candidate != null) {
                        return candidate;
                    }
                }
            }
            String realIp = normalizeIpLiteral(request.getHeader("X-Real-IP"));
            if (realIp != null) {
                return realIp;
            }
        }
        return remoteAddr != null ? remoteAddr : "unknown";
    }

    private String resolveAuthenticatedUserKey() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || auth instanceof AnonymousAuthenticationToken) {
            return null;
        }
        Object principal = auth.getPrincipal();
        if (principal instanceof JwtService.JwtUserClaims claims && claims.userId() != null) {
            return "user:" + claims.userId();
        }
        String name = auth.getName();
        if (name != null && !name.isBlank() && !"anonymousUser".equalsIgnoreCase(name)) {
            return "user:" + name.trim();
        }
        return null;
    }

    private static String extractPath(HttpServletRequest request) {
        String uri = request.getRequestURI();
        if (uri == null) return "";
        String contextPath = request.getContextPath();
        if (contextPath != null && !contextPath.isEmpty() && uri.startsWith(contextPath)) {
            uri = uri.substring(contextPath.length());
        }
        return uri;
    }

    private static boolean isEventRegistrationPath(String path) {
        // Matches /api/events/{id}/register
        if (!path.startsWith("/api/events/") || !path.endsWith("/register")) {
            return false;
        }
        String middle = path.substring("/api/events/".length(), path.length() - "/register".length());
        return !middle.isEmpty() && !middle.contains("/");
    }

    private static boolean isEventParticipantsPath(String path) {
        if (!path.startsWith("/api/events/") || !path.endsWith("/participants")) {
            return false;
        }
        String middle = path.substring("/api/events/".length(), path.length() - "/participants".length());
        return !middle.isEmpty() && !middle.contains("/");
    }

    private boolean isTrustedProxy(String ipLiteral) {
        List<String> trusted = config.getProxy().getTrustedProxies();
        if (trusted == null || trusted.isEmpty()) {
            return false;
        }
        InetAddress target = parseIpLiteral(ipLiteral);
        if (target == null) {
            return false;
        }
        for (String rule : trusted) {
            if (rule != null && matchesCidrOrIp(target, rule.trim())) {
                return true;
            }
        }
        return false;
    }

    private static boolean matchesCidrOrIp(InetAddress target, String rule) {
        if (rule.isEmpty()) return false;
        int slash = rule.indexOf('/');
        if (slash < 0) {
            InetAddress exact = parseIpLiteral(rule);
            return exact != null && exact.equals(target);
        }
        String networkPart = rule.substring(0, slash).trim();
        int prefixLength;
        try {
            prefixLength = Integer.parseInt(rule.substring(slash + 1).trim());
        } catch (NumberFormatException ex) {
            return false;
        }
        InetAddress network = parseIpLiteral(networkPart);
        if (network == null) return false;
        byte[] netBytes = network.getAddress();
        byte[] targetBytes = target.getAddress();
        if (netBytes.length != targetBytes.length) {
            return false;
        }
        int maxBits = netBytes.length * 8;
        if (prefixLength < 0 || prefixLength > maxBits) {
            return false;
        }
        int fullBytes = prefixLength / 8;
        for (int i = 0; i < fullBytes; i++) {
            if (netBytes[i] != targetBytes[i]) {
                return false;
            }
        }
        int remainingBits = prefixLength % 8;
        if (remainingBits > 0) {
            int mask = (0xFF << (8 - remainingBits)) & 0xFF;
            return (netBytes[fullBytes] & mask) == (targetBytes[fullBytes] & mask);
        }
        return true;
    }

    private static String normalizeIpLiteral(String raw) {
        if (raw == null) return null;
        String trimmed = raw.trim();
        if (trimmed.isEmpty()) return null;
        // Strip IPv6 zone index (e.g., %eth0) or brackets if present
        if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
            trimmed = trimmed.substring(1, trimmed.length() - 1);
        }
        int zoneIdx = trimmed.indexOf('%');
        if (zoneIdx > 0) {
            trimmed = trimmed.substring(0, zoneIdx);
        }
        // Strip IPv4 port if present (e.g., 203.0.113.1:54321)
        int colonCount = 0;
        for (int i = 0; i < trimmed.length(); i++) {
            if (trimmed.charAt(i) == ':') colonCount++;
        }
        if (colonCount == 1 && trimmed.contains(".")) {
            trimmed = trimmed.substring(0, trimmed.indexOf(':'));
        }
        return parseIpLiteral(trimmed) != null ? trimmed : null;
    }

    private static InetAddress parseIpLiteral(String candidate) {
        if (candidate == null || candidate.isEmpty()) return null;
        if (!IPV4_PATTERN.matcher(candidate).matches() && !IPV6_PATTERN.matcher(candidate).matches()) {
            return null;
        }
        try {
            return InetAddress.getByName(candidate);
        } catch (UnknownHostException ex) {
            return null;
        }
    }
}
