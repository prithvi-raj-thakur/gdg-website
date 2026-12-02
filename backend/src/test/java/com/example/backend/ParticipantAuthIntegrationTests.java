package com.example.backend;

import com.example.backend.domain.AppUser;
import com.example.backend.domain.AuthProvider;
import com.example.backend.domain.UserRole;
import com.example.backend.repository.AppUserRepository;
import com.example.backend.repository.EmailVerificationTokenRepository;
import com.example.backend.service.GoogleOAuthService;
import com.example.backend.service.JwtService;
import com.example.backend.service.ResendEmailService;
import com.example.backend.service.TokenHashUtil;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.ObjectMapper;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class ParticipantAuthIntegrationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private AppUserRepository userRepository;

    @Autowired
    private EmailVerificationTokenRepository tokenRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private ResendEmailService resendEmailService;

    @MockitoBean
    private GoogleOAuthService googleOAuthService;

    @BeforeEach
    void setUp() {
        tokenRepository.deleteAll();
        userRepository.deleteAll();
        reset(resendEmailService, googleOAuthService);
    }

    @Test
    void participantRegisterVerifyOtpAndLoginWithoutOtpWorksEndToEnd() throws Exception {
        String registerJson = objectMapper.writeValueAsString(Map.of(
            "fullName", "Priyanshu Sharma",
            "email", "Priyanshu@nsec.ac.in",
            "department", "CSE",
            "collegeYear", "2nd Year",
            "password", "SecurePass123",
            "agreedCodeOfConduct", true
        ));

        mockMvc.perform(post("/api/auth/participant/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(registerJson))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.requiresVerification").value(true))
            .andExpect(jsonPath("$.user.email").value("priyanshu@nsec.ac.in"))
            .andExpect(jsonPath("$.user.role").value("PARTICIPANT"))
            .andExpect(jsonPath("$.user.emailVerified").value(false));

        ArgumentCaptor<String> otpCaptor = ArgumentCaptor.forClass(String.class);
        verify(resendEmailService).sendParticipantOtpEmail(
            eq("priyanshu@nsec.ac.in"),
            eq("Priyanshu Sharma"),
            otpCaptor.capture()
        );
        String otp = otpCaptor.getValue();
        assertThat(otp).matches("\\d{6}");

        // Login before OTP verification is blocked
        String loginJson = objectMapper.writeValueAsString(Map.of(
            "email", "priyanshu@nsec.ac.in",
            "password", "SecurePass123",
            "keepSignedIn", true
        ));

        mockMvc.perform(post("/api/auth/participant/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(loginJson))
            .andExpect(status().isForbidden())
            .andExpect(jsonPath("$.code").value("EMAIL_NOT_VERIFIED"));

        // Wrong OTP returns 400 and decrements remaining attempts
        String wrongOtp = otp.equals("000000") ? "111111" : "000000";
        mockMvc.perform(post("/api/auth/participant/verify-otp")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "email", "priyanshu@nsec.ac.in",
                    "otp", wrongOtp
                ))))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.code").value("INVALID_OTP"));

        // Verify email with 6-digit Resend OTP
        mockMvc.perform(post("/api/auth/participant/verify-otp")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "email", "priyanshu@nsec.ac.in",
                    "otp", otp
                ))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.user.emailVerified").value(true))
            .andExpect(cookie().exists("gdg_token"));

        // Login with email & password succeeds directly (no OTP)
        MvcResult loginResult = mockMvc.perform(post("/api/auth/participant/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(loginJson))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.requiresVerification").value(false))
            .andExpect(jsonPath("$.user.fullName").value("Priyanshu Sharma"))
            .andExpect(cookie().exists("gdg_token"))
            .andReturn();

        Cookie authCookie = loginResult.getResponse().getCookie("gdg_token");
        assertThat(authCookie).isNotNull();

        // /api/auth/me returns the logged-in participant
        mockMvc.perform(get("/api/auth/me").cookie(authCookie))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.email").value("priyanshu@nsec.ac.in"))
            .andExpect(jsonPath("$.department").value("CSE"))
            .andExpect(jsonPath("$.collegeYear").value("2nd Year"));
    }

    @Test
    void resendOtpInvalidatesOldOtpAndIssuesNewOne() throws Exception {
        String registerJson = objectMapper.writeValueAsString(Map.of(
            "fullName", "Aarav Roy",
            "email", "aarav@nsec.ac.in",
            "department", "IT",
            "collegeYear", "3rd Year",
            "password", "Password123",
            "agreedCodeOfConduct", true
        ));

        mockMvc.perform(post("/api/auth/participant/register")
                .contentType(MediaType.APPLICATION_JSON)
                .content(registerJson))
            .andExpect(status().isCreated());

        mockMvc.perform(post("/api/auth/participant/resend-verification")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("email", "aarav@nsec.ac.in"))))
            .andExpect(status().isOk());

        ArgumentCaptor<String> captor = ArgumentCaptor.forClass(String.class);
        verify(resendEmailService, times(2)).sendParticipantOtpEmail(
            eq("aarav@nsec.ac.in"),
            eq("Aarav Roy"),
            captor.capture()
        );

        String firstOtp = captor.getAllValues().get(0);
        String secondOtp = captor.getAllValues().get(1);

        if (!firstOtp.equals(secondOtp)) {
            mockMvc.perform(post("/api/auth/participant/verify-otp")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of(
                        "email", "aarav@nsec.ac.in",
                        "otp", firstOtp
                    ))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_OTP"));
        }

        mockMvc.perform(post("/api/auth/participant/verify-otp")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "email", "aarav@nsec.ac.in",
                    "otp", secondOtp
                ))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.user.emailVerified").value(true));
    }

    @Test
    void adminCannotLoginThroughParticipantEndpoint() throws Exception {
        AppUser admin = new AppUser();
        admin.setFullName("Lead Admin");
        admin.setEmail("lead@nsec.ac.in");
        admin.setPasswordHash(passwordEncoder.encode("AdminPass123"));
        admin.setRole(UserRole.ADMIN);
        admin.setAuthProvider(AuthProvider.LOCAL);
        admin.setEmailVerified(true);
        admin.setAgreedCodeOfConduct(true);
        userRepository.save(admin);

        mockMvc.perform(post("/api/auth/participant/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "email", "lead@nsec.ac.in",
                    "password", "AdminPass123",
                    "keepSignedIn", false
                ))))
            .andExpect(status().isForbidden())
            .andExpect(jsonPath("$.code").value("FORBIDDEN_ROLE"));
    }

    @Test
    void googleOAuthCallbackSetsSessionCookieAndRedirectsToUserDashboard() throws Exception {
        AppUser googleUser = new AppUser();
        googleUser.setFullName("Google Student");
        googleUser.setEmail("google.student@gmail.com");
        googleUser.setRole(UserRole.PARTICIPANT);
        googleUser.setAuthProvider(AuthProvider.GOOGLE);
        googleUser.setGoogleId("google-sub-123");
        googleUser.setEmailVerified(true);
        googleUser.setAgreedCodeOfConduct(true);
        googleUser = userRepository.save(googleUser);

        when(googleOAuthService.authenticateWithCode("valid-code")).thenReturn(googleUser);

        String nonce = TokenHashUtil.generateUrlSafeToken(16);
        String state = jwtService.generateStateToken(nonce);

        mockMvc.perform(get("/api/auth/participant/google/callback")
                .param("code", "valid-code")
                .param("state", state)
                .cookie(new Cookie("gdg_oauth_state", nonce)))
            .andExpect(status().is3xxRedirection())
            .andExpect(redirectedUrl("http://localhost:3000/user"))
            .andExpect(cookie().exists("gdg_token"));
    }

    @Test
    void unauthenticatedMeReturns401Json() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
            .andExpect(status().isUnauthorized())
            .andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
    }

    @Test
    void authenticatedParticipantCanUpdateProfileAndNullFieldsPersist() throws Exception {
        AppUser googleUser = new AppUser();
        googleUser.setFullName("Algo Rhythm");
        googleUser.setEmail("algorhythm@gmail.com");
        googleUser.setRole(UserRole.PARTICIPANT);
        googleUser.setAuthProvider(AuthProvider.GOOGLE);
        googleUser.setGoogleId("google-sub-profile-test");
        googleUser.setEmailVerified(true);
        googleUser.setAgreedCodeOfConduct(true);
        googleUser = userRepository.save(googleUser);

        String jwt = jwtService.generateUserToken(googleUser, true);
        Cookie cookie = new Cookie("gdg_token", jwt);

        // Initially department & collegeYear are null
        mockMvc.perform(get("/api/auth/me").cookie(cookie))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.department").doesNotExist())
            .andExpect(jsonPath("$.collegeYear").doesNotExist());

        String updateJson = objectMapper.writeValueAsString(Map.of(
            "fullName", "Algo Rhythm",
            "department", "IT",
            "collegeYear", "2nd Year",
            "headline", "Full Stack Developer",
            "bio", "Building web apps at NSEC.",
            "githubUrl", "github.com/algorhythm",
            "techStack", "React, Next.js, Spring Boot",
            "avatarUrl", "https://example.com/avatar.png"
        ));

        mockMvc.perform(put("/api/profile")
                .cookie(cookie)
                .contentType(MediaType.APPLICATION_JSON)
                .content(updateJson))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.department").value("IT"))
            .andExpect(jsonPath("$.collegeYear").value("2nd Year"))
            .andExpect(jsonPath("$.headline").value("Full Stack Developer"))
            .andExpect(jsonPath("$.githubUrl").value("https://github.com/algorhythm"))
            .andExpect(jsonPath("$.techStack").value("React, Next.js, Spring Boot"))
            .andExpect(jsonPath("$.avatarUrl").value("https://example.com/avatar.png"));

        mockMvc.perform(put("/api/profile")
                .cookie(cookie)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "fullName", "Algo Rhythm",
                    "removeAvatar", true
                ))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.avatarUrl").doesNotExist());
    }
}
