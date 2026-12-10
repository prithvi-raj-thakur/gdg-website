package com.example.backend.security;

import com.example.backend.config.RateLimitConfig;
import com.example.backend.config.RateLimitConfig.RateLimitPolicy;
import com.example.backend.security.RateLimitService.RateLimitDecision;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;

/**
 * Security filter enforcing per-policy Bucket4j Token Bucket rate limits
 * after {@link JwtAuthenticationFilter} has populated authentication context
 * and before controller execution.
 */
@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(RateLimitFilter.class);

    private final RateLimitConfig config;
    private final RateLimitKeyResolver keyResolver;
    private final RateLimitService rateLimitService;
    private final ObjectMapper objectMapper;

    public RateLimitFilter(
        RateLimitConfig config,
        RateLimitKeyResolver keyResolver,
        RateLimitService rateLimitService,
        ObjectMapper objectMapper
    ) {
        this.config = config;
        this.keyResolver = keyResolver;
        this.rateLimitService = rateLimitService;
        this.objectMapper = objectMapper;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return "OPTIONS".equalsIgnoreCase(request.getMethod());
    }

    @Override
    protected void doFilterInternal(
        HttpServletRequest request,
        HttpServletResponse response,
        FilterChain filterChain
    ) throws ServletException, IOException {
        if (!config.isEnabled()) {
            filterChain.doFilter(request, response);
            return;
        }

        Optional<RateLimitPolicy> policyOpt = keyResolver.resolvePolicy(request);
        if (policyOpt.isEmpty()) {
            filterChain.doFilter(request, response);
            return;
        }

        RateLimitPolicy policy = policyOpt.get();
        RateLimitDecision decision;
        String clientKey;
        try {
            clientKey = keyResolver.resolveKey(request, policy);
            decision = rateLimitService.tryConsume(policy, clientKey);
        } catch (Exception ex) {
            // Fail open on unexpected internal limiter failures so valid traffic is not blocked
            log.error("Rate limiter error on policy={}: {}", policy.getKey(), ex.getMessage());
            filterChain.doFilter(request, response);
            return;
        }

        response.setHeader("X-RateLimit-Limit", String.valueOf(decision.limit()));
        response.setHeader("X-RateLimit-Remaining", String.valueOf(decision.remaining()));

        if (!decision.allowed()) {
            log.warn(
                "Rate limit exceeded: policy={}, client={}, retryAfter={}s",
                policy.getKey(),
                clientKey,
                decision.retryAfterSeconds()
            );
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.setHeader("Retry-After", String.valueOf(decision.retryAfterSeconds()));

            Map<String, Object> body = new LinkedHashMap<>();
            body.put("success", false);
            body.put("status", 429);
            body.put("code", "RATE_LIMIT_EXCEEDED");
            body.put("message", "Too many requests. Please try again later.");
            body.put("retryAfter", decision.retryAfterSeconds());
            objectMapper.writeValue(response.getOutputStream(), body);
            return;
        }

        filterChain.doFilter(request, response);
    }
}
