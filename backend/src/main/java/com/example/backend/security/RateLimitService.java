package com.example.backend.security;

import com.example.backend.config.RateLimitConfig;
import com.example.backend.config.RateLimitConfig.PolicyProperties;
import com.example.backend.config.RateLimitConfig.RateLimitPolicy;
import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;
import io.github.bucket4j.ConsumptionProbe;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Thread-safe in-memory Token Bucket rate limiter backed by Bucket4j and {@link ConcurrentHashMap}.
 *
 * <p>Buckets are local to this single JVM instance and reset on restart.
 * No external store or Redis cluster is used, so this does not provide
 * distributed rate limiting across multiple instances.
 */
@Service
public class RateLimitService {

    public record RateLimitDecision(
        boolean allowed,
        long limit,
        long remaining,
        long retryAfterSeconds
    ) {}

    static final class BucketEntry {
        final Bucket bucket;
        final long capacity;
        final long refillWindowMillis;
        volatile long lastAccessedMillis;

        BucketEntry(Bucket bucket, long capacity, long refillWindowMillis, long nowMillis) {
            this.bucket = bucket;
            this.capacity = capacity;
            this.refillWindowMillis = refillWindowMillis;
            this.lastAccessedMillis = nowMillis;
        }
    }

    private final RateLimitConfig config;
    private final ConcurrentHashMap<String, BucketEntry> buckets = new ConcurrentHashMap<>();

    public RateLimitService(RateLimitConfig config) {
        this.config = config;
    }

    public RateLimitDecision tryConsume(RateLimitPolicy policy, String clientKey) {
        PolicyProperties props = config.resolvePolicyProperties(policy);
        if (!config.isEnabled()) {
            return new RateLimitDecision(true, props.getCapacity(), props.getCapacity(), 0L);
        }

        long nowMillis = System.currentTimeMillis();
        String compositeKey = policy.getKey() + ":" + clientKey;

        BucketEntry entry = buckets.get(compositeKey);
        if (entry == null) {
            if (buckets.size() >= config.getMaxBuckets()) {
                evictInactiveOrOldest(nowMillis);
            }
            entry = buckets.computeIfAbsent(compositeKey, k -> createEntry(props, nowMillis));
        }

        entry.lastAccessedMillis = nowMillis;
        ConsumptionProbe probe = entry.bucket.tryConsumeAndReturnRemaining(1);
        if (probe.isConsumed()) {
            return new RateLimitDecision(true, props.getCapacity(), probe.getRemainingTokens(), 0L);
        }

        long waitNanos = Math.max(1_000_000L, probe.getNanosToWaitForRefill());
        long retryAfterSeconds = Math.max(1L, (waitNanos + 999_999_999L) / 1_000_000_000L);
        return new RateLimitDecision(false, props.getCapacity(), 0L, retryAfterSeconds);
    }

    /**
     * Periodically sweeps idle buckets whose tokens have already refilled to capacity,
     * preventing unbounded memory growth without evicting active or throttled clients.
     */
    @Scheduled(fixedDelayString = "${rate-limit.cleanup-interval-ms:300000}")
    public void cleanupInactiveBuckets() {
        long nowMillis = System.currentTimeMillis();
        long configuredTtlMillis = config.getBucketIdleTtl().toMillis();

        buckets.entrySet().removeIf(mapEntry -> {
            BucketEntry entry = mapEntry.getValue();
            long requiredIdleMillis = Math.max(configuredTtlMillis, entry.refillWindowMillis * 2L);
            long idleMillis = nowMillis - entry.lastAccessedMillis;
            if (idleMillis < requiredIdleMillis) {
                return false;
            }
            // Only remove once the bucket has refilled back to full capacity
            return entry.bucket.getAvailableTokens() >= entry.capacity;
        });
    }

    public int getActiveBucketCount() {
        return buckets.size();
    }

    public void clearBuckets() {
        buckets.clear();
    }

    private void evictInactiveOrOldest(long nowMillis) {
        cleanupInactiveBuckets();
        if (buckets.size() < config.getMaxBuckets()) {
            return;
        }
        // Fallback cap enforcement: remove oldest entries that have not been touched recently
        int toRemove = Math.max(1, config.getMaxBuckets() / 10);
        buckets.entrySet().stream()
            .filter(e -> (nowMillis - e.getValue().lastAccessedMillis) >= e.getValue().refillWindowMillis)
            .sorted(Comparator.comparingLong(e -> e.getValue().lastAccessedMillis))
            .limit(toRemove)
            .map(Map.Entry::getKey)
            .forEach(buckets::remove);
    }

    private static BucketEntry createEntry(PolicyProperties props, long nowMillis) {
        Bandwidth limit = Bandwidth.builder()
            .capacity(props.getCapacity())
            .refillGreedy(props.getRefillTokens(), props.getRefillDuration())
            .build();
        Bucket bucket = Bucket.builder().addLimit(limit).build();
        return new BucketEntry(bucket, props.getCapacity(), props.getRefillDuration().toMillis(), nowMillis);
    }
}
