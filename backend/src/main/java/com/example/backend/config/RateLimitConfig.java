package com.example.backend.config;

import com.example.backend.security.RateLimitFilter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;

import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Centralized configuration for Bucket4j in-memory token-bucket rate limiting.
 *
 * <p>Note: Rate-limit buckets are stored in memory inside this single backend
 * instance and reset when the application restarts. This does not provide
 * distributed rate limiting across multiple instances.
 */
@Configuration
@EnableScheduling
@ConfigurationProperties(prefix = "rate-limit")
public class RateLimitConfig {

    public enum RateLimitPolicy {
        LOGIN("login", true),
        SIGNUP("signup", true),
        OTP("otp", true),
        EVENT_LISTING("event-listing", false),
        EVENT_REGISTRATION("event-registration", false),
        CERTIFICATE_DOWNLOAD("certificate-download", false),
        LEADERBOARD("leaderboard", false),
        STATISTICS("statistics", false);

        private final String key;
        private final boolean ipOnly;

        RateLimitPolicy(String key, boolean ipOnly) {
            this.key = key;
            this.ipOnly = ipOnly;
        }

        public String getKey() {
            return key;
        }

        public boolean isIpOnly() {
            return ipOnly;
        }
    }

    public static class PolicyProperties {
        private long capacity;
        private long refillTokens;
        private Duration refillDuration;

        public PolicyProperties() {}

        public PolicyProperties(long capacity, long refillTokens, Duration refillDuration) {
            this.capacity = capacity;
            this.refillTokens = refillTokens;
            this.refillDuration = refillDuration;
        }

        public long getCapacity() {
            return capacity;
        }

        public void setCapacity(long capacity) {
            this.capacity = capacity;
        }

        public long getRefillTokens() {
            return refillTokens;
        }

        public void setRefillTokens(long refillTokens) {
            this.refillTokens = refillTokens;
        }

        public Duration getRefillDuration() {
            return refillDuration;
        }

        public void setRefillDuration(Duration refillDuration) {
            this.refillDuration = refillDuration;
        }
    }

    public static class ProxyProperties {
        private boolean trustForwardedHeaders = false;
        private List<String> trustedProxies = new ArrayList<>(List.of(
            "127.0.0.1",
            "::1",
            "0:0:0:0:0:0:0:1",
            "10.0.0.0/8",
            "172.16.0.0/12",
            "192.168.0.0/16"
        ));

        public boolean isTrustForwardedHeaders() {
            return trustForwardedHeaders;
        }

        public void setTrustForwardedHeaders(boolean trustForwardedHeaders) {
            this.trustForwardedHeaders = trustForwardedHeaders;
        }

        public List<String> getTrustedProxies() {
            return trustedProxies;
        }

        public void setTrustedProxies(List<String> trustedProxies) {
            this.trustedProxies = trustedProxies != null ? new ArrayList<>(trustedProxies) : new ArrayList<>();
        }
    }

    private static final Map<String, PolicyProperties> DEFAULTS = Map.of(
        RateLimitPolicy.LOGIN.getKey(), new PolicyProperties(5, 5, Duration.ofSeconds(60)),
        RateLimitPolicy.SIGNUP.getKey(), new PolicyProperties(3, 3, Duration.ofSeconds(60)),
        RateLimitPolicy.OTP.getKey(), new PolicyProperties(3, 3, Duration.ofSeconds(600)),
        RateLimitPolicy.EVENT_LISTING.getKey(), new PolicyProperties(60, 60, Duration.ofSeconds(60)),
        RateLimitPolicy.EVENT_REGISTRATION.getKey(), new PolicyProperties(5, 5, Duration.ofSeconds(60)),
        RateLimitPolicy.CERTIFICATE_DOWNLOAD.getKey(), new PolicyProperties(10, 10, Duration.ofSeconds(60)),
        RateLimitPolicy.LEADERBOARD.getKey(), new PolicyProperties(30, 30, Duration.ofSeconds(60)),
        RateLimitPolicy.STATISTICS.getKey(), new PolicyProperties(20, 20, Duration.ofSeconds(60))
    );

    private boolean enabled = true;
    private int maxBuckets = 10_000;
    private Duration bucketIdleTtl = Duration.ofMinutes(15);
    private ProxyProperties proxy = new ProxyProperties();
    private Map<String, PolicyProperties> policies = createDefaultPolicies();

    private static Map<String, PolicyProperties> createDefaultPolicies() {
        Map<String, PolicyProperties> map = new LinkedHashMap<>();
        DEFAULTS.forEach((k, v) ->
            map.put(k, new PolicyProperties(v.getCapacity(), v.getRefillTokens(), v.getRefillDuration()))
        );
        return map;
    }

    public boolean isEnabled() {
        return enabled;
    }

    public void setEnabled(boolean enabled) {
        this.enabled = enabled;
    }

    public int getMaxBuckets() {
        return maxBuckets;
    }

    public void setMaxBuckets(int maxBuckets) {
        this.maxBuckets = Math.max(100, maxBuckets);
    }

    public Duration getBucketIdleTtl() {
        return bucketIdleTtl;
    }

    public void setBucketIdleTtl(Duration bucketIdleTtl) {
        if (bucketIdleTtl != null && !bucketIdleTtl.isNegative() && !bucketIdleTtl.isZero()) {
            this.bucketIdleTtl = bucketIdleTtl;
        }
    }

    public ProxyProperties getProxy() {
        return proxy;
    }

    public void setProxy(ProxyProperties proxy) {
        this.proxy = proxy != null ? proxy : new ProxyProperties();
    }

    public Map<String, PolicyProperties> getPolicies() {
        return policies;
    }

    public void setPolicies(Map<String, PolicyProperties> policies) {
        if (policies == null) return;
        policies.forEach((key, value) -> {
            if (value != null) {
                this.policies.put(key, value);
            }
        });
    }

    public PolicyProperties resolvePolicyProperties(RateLimitPolicy policy) {
        PolicyProperties configured = policies.get(policy.getKey());
        PolicyProperties fallback = DEFAULTS.get(policy.getKey());
        if (configured == null) {
            return fallback;
        }
        long capacity = configured.getCapacity() > 0 ? configured.getCapacity() : fallback.getCapacity();
        long refillTokens = configured.getRefillTokens() > 0 ? configured.getRefillTokens() : capacity;
        Duration refillDuration = (configured.getRefillDuration() != null
            && !configured.getRefillDuration().isNegative()
            && !configured.getRefillDuration().isZero())
            ? configured.getRefillDuration()
            : fallback.getRefillDuration();
        return new PolicyProperties(capacity, refillTokens, refillDuration);
    }

    /**
     * Prevents Spring Boot from registering {@link RateLimitFilter} twice
     * (once in the Servlet container chain and once inside Spring Security).
     */
    @Bean
    public FilterRegistrationBean<RateLimitFilter> rateLimitFilterRegistration(RateLimitFilter filter) {
        FilterRegistrationBean<RateLimitFilter> registration = new FilterRegistrationBean<>(filter);
        registration.setEnabled(false);
        return registration;
    }
}
