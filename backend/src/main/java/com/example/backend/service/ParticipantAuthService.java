package com.example.backend.service;

import com.example.backend.config.AppProperties;
import com.example.backend.domain.AppUser;
import com.example.backend.domain.AuthProvider;
import com.example.backend.domain.EmailVerificationToken;
import com.example.backend.domain.UserRole;
import com.example.backend.dto.ParticipantLoginRequest;
import com.example.backend.dto.ParticipantRegisterRequest;
import com.example.backend.exception.ApiException;
import com.example.backend.repository.AppUserRepository;
import com.example.backend.repository.EmailVerificationTokenRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Service
public class ParticipantAuthService {

    private final AppUserRepository userRepository;
    private final EmailVerificationTokenRepository tokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final ResendEmailService emailService;
    private final AppProperties appProperties;

    public ParticipantAuthService(
        AppUserRepository userRepository,
        EmailVerificationTokenRepository tokenRepository,
        PasswordEncoder passwordEncoder,
        ResendEmailService emailService,
        AppProperties appProperties
    ) {
        this.userRepository = userRepository;
        this.tokenRepository = tokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
        this.appProperties = appProperties;
    }

    @Transactional
    public AppUser register(ParticipantRegisterRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();

        AppUser user = userRepository.findByEmailIgnoreCase(normalizedEmail).orElse(null);
        if (user != null) {
            if (user.getRole() != UserRole.PARTICIPANT) {
                throw new ApiException(
                    HttpStatus.CONFLICT,
                    "ROLE_CONFLICT",
                    "This email belongs to an Admin / Core Team account."
                );
            }
            if (user.isEmailVerified()) {
                throw new ApiException(
                    HttpStatus.CONFLICT,
                    "EMAIL_ALREADY_EXISTS",
                    "An account with this email already exists. Please sign in."
                );
            }
        } else {
            user = new AppUser();
            user.setRole(UserRole.PARTICIPANT);
            user.setAuthProvider(AuthProvider.LOCAL);
            user.setEmailVerified(false);
        }

        user.setFullName(request.fullName().trim());
        user.setEmail(normalizedEmail);
        user.setDepartment(request.department().trim());
        user.setCollegeYear(request.collegeYear().trim());
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setAgreedCodeOfConduct(request.agreedCodeOfConduct());

        AppUser savedUser = userRepository.save(user);
        issueAndSendOtp(savedUser);
        return savedUser;
    }

    @Transactional(noRollbackFor = ApiException.class)
    public AppUser verifyOtp(String rawEmail, String rawOtp) {
        String normalizedEmail = rawEmail.trim().toLowerCase();
        AppUser user = userRepository.findByEmailIgnoreCase(normalizedEmail)
            .orElseThrow(() -> new ApiException(
                HttpStatus.NOT_FOUND,
                "USER_NOT_FOUND",
                "No participant account was found for that email address."
            ));

        if (user.getRole() != UserRole.PARTICIPANT) {
            throw new ApiException(
                HttpStatus.FORBIDDEN,
                "FORBIDDEN_ROLE",
                "OTP verification is only supported for participant accounts."
            );
        }

        if (user.isEmailVerified()) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "ALREADY_VERIFIED",
                "This email is already verified. Please sign in."
            );
        }

        EmailVerificationToken token = tokenRepository.findFirstByUserIdOrderByCreatedAtDesc(user.getId())
            .orElseThrow(() -> new ApiException(
                HttpStatus.BAD_REQUEST,
                "OTP_NOT_FOUND",
                "No active OTP found. Please request a new verification code."
            ));

        if (token.isUsed()) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "OTP_ALREADY_USED",
                "This OTP has already been used. Please request a new code if needed."
            );
        }

        Instant now = Instant.now();
        if (token.isExpired(now)) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "OTP_EXPIRED",
                "This OTP has expired. Please request a new 6-digit code."
            );
        }

        int maxAttempts = appProperties.getVerification().getMaxOtpAttempts();
        if (token.getAttemptCount() >= maxAttempts) {
            throw new ApiException(
                HttpStatus.TOO_MANY_REQUESTS,
                "OTP_TOO_MANY_ATTEMPTS",
                "Too many incorrect attempts. Please click Resend OTP for a new code."
            );
        }

        String candidateHash = otpHash(user, rawOtp.trim());
        boolean matches = MessageDigest.isEqual(
            candidateHash.getBytes(StandardCharsets.UTF_8),
            token.getTokenHash().getBytes(StandardCharsets.UTF_8)
        );

        if (!matches) {
            int nextAttempts = token.getAttemptCount() + 1;
            token.setAttemptCount(nextAttempts);
            tokenRepository.save(token);
            int remaining = Math.max(0, maxAttempts - nextAttempts);
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "INVALID_OTP",
                remaining > 0
                    ? "Incorrect OTP code. " + remaining + " attempt" + (remaining == 1 ? "" : "s") + " left."
                    : "Too many incorrect attempts. Please click Resend OTP for a new code."
            );
        }

        user.setEmailVerified(true);
        token.setUsedAt(now);
        userRepository.save(user);
        tokenRepository.save(token);
        return user;
    }

    @Transactional
    public AppUser verifyEmail(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "INVALID_TOKEN",
                "Verification token is missing."
            );
        }

        String tokenHash = TokenHashUtil.sha256Hex(rawToken.trim());
        EmailVerificationToken token = tokenRepository.findByTokenHash(tokenHash)
            .orElseThrow(() -> new ApiException(
                HttpStatus.BAD_REQUEST,
                "INVALID_TOKEN",
                "This verification link is invalid or no longer exists."
            ));

        if (token.isUsed()) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "TOKEN_ALREADY_USED",
                "This verification link has already been used. Please sign in."
            );
        }

        Instant now = Instant.now();
        if (token.isExpired(now)) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "TOKEN_EXPIRED",
                "This verification link has expired. Please request a new verification email."
            );
        }

        AppUser user = token.getUser();
        user.setEmailVerified(true);
        token.setUsedAt(now);
        userRepository.save(user);
        tokenRepository.save(token);
        return user;
    }

    @Transactional
    public void resendVerification(String rawEmail) {
        String normalizedEmail = rawEmail.trim().toLowerCase();
        AppUser user = userRepository.findByEmailIgnoreCase(normalizedEmail)
            .orElseThrow(() -> new ApiException(
                HttpStatus.NOT_FOUND,
                "USER_NOT_FOUND",
                "No participant account was found for that email address."
            ));

        if (user.getRole() != UserRole.PARTICIPANT) {
            throw new ApiException(
                HttpStatus.FORBIDDEN,
                "FORBIDDEN_ROLE",
                "Email verification is only supported for participant accounts right now."
            );
        }

        if (user.isEmailVerified()) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "ALREADY_VERIFIED",
                "Your email is already verified. You can sign in directly."
            );
        }

        issueAndSendOtp(user);
    }

    @Transactional(readOnly = true)
    public AppUser login(ParticipantLoginRequest request) {
        String normalizedEmail = request.email().trim().toLowerCase();
        AppUser user = userRepository.findByEmailIgnoreCase(normalizedEmail)
            .orElseThrow(() -> new ApiException(
                HttpStatus.UNAUTHORIZED,
                "INVALID_CREDENTIALS",
                "Invalid email or password."
            ));

        if (user.getRole() != UserRole.PARTICIPANT) {
            throw new ApiException(
                HttpStatus.FORBIDDEN,
                "FORBIDDEN_ROLE",
                "This account is not a participant account. Admin / Core Team login is coming soon."
            );
        }

        if (user.getPasswordHash() == null || user.getPasswordHash().isBlank()) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "GOOGLE_ONLY_ACCOUNT",
                "This account uses Google Sign-In. Please click 'Continue with Google' to sign in."
            );
        }

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new ApiException(
                HttpStatus.UNAUTHORIZED,
                "INVALID_CREDENTIALS",
                "Invalid email or password."
            );
        }

        if (!user.isEmailVerified()) {
            throw new ApiException(
                HttpStatus.FORBIDDEN,
                "EMAIL_NOT_VERIFIED",
                "Please verify your email address before signing in."
            );
        }

        return user;
    }

    private void issueAndSendOtp(AppUser user) {
        tokenRepository.deleteAllByUserId(user.getId());
        tokenRepository.flush();

        String otpCode = TokenHashUtil.generateNumericOtp(6);
        EmailVerificationToken token = new EmailVerificationToken();
        token.setUser(user);
        token.setTokenHash(otpHash(user, otpCode));
        token.setAttemptCount(0);
        token.setExpiresAt(Instant.now().plus(
            appProperties.getVerification().getOtpExpirationMinutes(),
            ChronoUnit.MINUTES
        ));
        tokenRepository.save(token);

        emailService.sendParticipantOtpEmail(user.getEmail(), user.getFullName(), otpCode);
    }

    private String otpHash(AppUser user, String otp) {
        return TokenHashUtil.sha256Hex(user.getId() + ":" + otp);
    }
}

