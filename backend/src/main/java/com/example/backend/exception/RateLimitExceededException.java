package com.example.backend.exception;

/**
 * Thrown when an incoming client or authenticated user exceeds a configured
 * token-bucket rate limit policy.
 */
public class RateLimitExceededException extends RuntimeException {

    private final String policyName;
    private final long limit;
    private final long retryAfterSeconds;

    public RateLimitExceededException(String policyName, long limit, long retryAfterSeconds) {
        super("Too many requests. Please try again later.");
        this.policyName = policyName;
        this.limit = limit;
        this.retryAfterSeconds = Math.max(1L, retryAfterSeconds);
    }

    public String getPolicyName() {
        return policyName;
    }

    public long getLimit() {
        return limit;
    }

    public long getRetryAfterSeconds() {
        return retryAfterSeconds;
    }
}
