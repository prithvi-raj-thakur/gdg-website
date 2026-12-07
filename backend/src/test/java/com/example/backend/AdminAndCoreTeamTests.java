package com.example.backend;

import com.example.backend.config.AdminSeedInitializer;
import com.example.backend.config.AppProperties;
import com.example.backend.controller.AdminCoreTeamAuthController;
import com.example.backend.controller.AdminCoreTeamController;
import com.example.backend.controller.CertificateController;
import com.example.backend.controller.EventController;
import com.example.backend.domain.AppUser;
import com.example.backend.domain.CoreTeamStatus;
import com.example.backend.domain.UserRole;
import com.example.backend.dto.CoreTeamRegisterRequest;
import com.example.backend.dto.ParticipantLoginRequest;
import com.example.backend.exception.ApiException;
import com.example.backend.repository.AppUserRepository;
import com.example.backend.service.JwtService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class AdminAndCoreTeamTests {

    @Autowired private AppUserRepository userRepository;
    @Autowired private AdminCoreTeamAuthController authController;
    @Autowired private AdminCoreTeamController adminController;
    @Autowired private AdminSeedInitializer adminSeedInitializer;
    @Autowired private AppProperties appProperties;
    @Autowired private EventController eventController;
    @Autowired private CertificateController certificateController;

    @Test
    void adminSeedLoginAndCoreTeamDashboardApprovalFlow() throws Exception {
        adminSeedInitializer.run(null);

        String adminEmail = appProperties.getAdmin().getEmail();
        String adminPassword = appProperties.getAdmin().getPassword();

        // 1. Seeded admin can sign in with configured credentials
        MockHttpServletResponse adminHttpRes = new MockHttpServletResponse();
        var adminLoginRes = authController.loginAdmin(
            new ParticipantLoginRequest(adminEmail, adminPassword, true),
            adminHttpRes
        );
        assertEquals(HttpStatus.OK, adminLoginRes.getStatusCode());
        assertNotNull(adminLoginRes.getBody());
        assertEquals(UserRole.ADMIN, adminLoginRes.getBody().user().role());
        assertNotNull(adminHttpRes.getHeader("Set-Cookie"));

        // 2. Register Core Team member -> issues session cookie so /core-team can show "You are not verified yet"
        userRepository.findByEmailIgnoreCase("core.dev@nsec.ac.in").ifPresent(userRepository::delete);
        userRepository.findByEmailIgnoreCase("core.design@nsec.ac.in").ifPresent(userRepository::delete);

        MockHttpServletResponse regHttpRes = new MockHttpServletResponse();
        var regRes = authController.registerCoreTeam(
            new CoreTeamRegisterRequest(
                "Ananya Roy",
                "Web Development",
                "core.dev@nsec.ac.in",
                "Password@123"
            ),
            regHttpRes
        );
        assertEquals(HttpStatus.CREATED, regRes.getStatusCode());
        assertNotNull(regRes.getBody());
        assertEquals(UserRole.CORE_TEAM, regRes.getBody().user().role());
        assertEquals(CoreTeamStatus.PENDING, regRes.getBody().user().coreTeamStatus());
        assertEquals("Web Development", regRes.getBody().user().coreTeamDomain());
        assertNotNull(regHttpRes.getHeader("Set-Cookie"));

        // 3. Logging in while PENDING succeeds with PENDING status so /core-team displays the wait screen
        MockHttpServletResponse pendingLoginRes = new MockHttpServletResponse();
        var coreLoginPending = authController.loginCoreTeam(
            new ParticipantLoginRequest("core.dev@nsec.ac.in", "Password@123", false),
            pendingLoginRes
        );
        assertEquals(HttpStatus.OK, coreLoginPending.getStatusCode());
        assertEquals(CoreTeamStatus.PENDING, coreLoginPending.getBody().user().coreTeamStatus());
        assertNotNull(pendingLoginRes.getHeader("Set-Cookie"));

        // 4. Only Admin can approve (Core Team cannot approve)
        AppUser admin = userRepository.findByEmailIgnoreCase(adminEmail).orElseThrow();
        var adminAuth = new UsernamePasswordAuthenticationToken(
            new JwtService.JwtUserClaims(admin.getId(), admin.getEmail(), UserRole.ADMIN),
            null,
            List.of()
        );
        var coreAuth = new UsernamePasswordAuthenticationToken(
            new JwtService.JwtUserClaims(regRes.getBody().user().id(), "core.dev@nsec.ac.in", UserRole.CORE_TEAM),
            null,
            List.of()
        );

        assertThrows(ApiException.class, () ->
            adminController.approveCoreTeamMember(coreAuth, regRes.getBody().user().id())
        );

        var approved = adminController.approveCoreTeamMember(adminAuth, regRes.getBody().user().id());
        assertEquals(CoreTeamStatus.APPROVED, approved.getBody().status());

        // 5. After Admin approval, Core Team sees APPROVED status
        MockHttpServletResponse coreHttpRes = new MockHttpServletResponse();
        var coreLogin = authController.loginCoreTeam(
            new ParticipantLoginRequest("core.dev@nsec.ac.in", "Password@123", false),
            coreHttpRes
        );
        assertEquals(HttpStatus.OK, coreLogin.getStatusCode());
        assertEquals(CoreTeamStatus.APPROVED, coreLogin.getBody().user().coreTeamStatus());

        // 6. Admin reject updates status to REJECTED
        var reg2 = authController.registerCoreTeam(
            new CoreTeamRegisterRequest(
                "Riya Sen",
                "Social and Creative Media",
                "core.design@nsec.ac.in",
                "Password@123"
            ),
            new MockHttpServletResponse()
        );
        var rejected = adminController.rejectCoreTeamMember(adminAuth, reg2.getBody().user().id());
        assertEquals(CoreTeamStatus.REJECTED, rejected.getBody().status());

        // 7. Approved Core Team can publish events visible to participants & unverified cannot
        var createdEv = eventController.createEvent(
            coreAuth,
            new EventController.CreateCommunityEventRequest(
                "AI Hackathon 2026",
                "Build AI projects across campus with Gemini and cloud tools.",
                "Hackathon",
                java.time.Instant.now().plusSeconds(86400),
                "10:00",
                "4 hours",
                "Offline",
                "NSEC Auditorium",
                null,
                "https://forms.gle/test123",
                java.time.Instant.now().plusSeconds(43200),
                1,
                List.of("Free swag", "Mentorship"),
                List.of(),
                50,
                "UPCOMING"
            )
        );
        assertEquals(HttpStatus.CREATED, createdEv.getStatusCode());
        assertNotNull(createdEv.getBody());
        assertEquals("Hackathon", createdEv.getBody().category());
        assertEquals("Web Development", createdEv.getBody().coreTeamDomain());
        assertEquals("https://forms.gle/test123", createdEv.getBody().googleFormUrl());
        assertEquals(50, createdEv.getBody().xpReward());

        // Another domain Core Team member creates an event; Web Development should only see Web Development events
        var androidReg = authController.registerCoreTeam(
            new CoreTeamRegisterRequest(
                "Aarav Android",
                "Android Development",
                "core.android@nsec.ac.in",
                "Password@123"
            ),
            new MockHttpServletResponse()
        );
        adminController.approveCoreTeamMember(adminAuth, androidReg.getBody().user().id());
        Authentication androidAuth = new UsernamePasswordAuthenticationToken(
            new JwtService.JwtUserClaims(androidReg.getBody().user().id(), androidReg.getBody().user().email(), UserRole.CORE_TEAM),
            null,
            List.of(new SimpleGrantedAuthority("ROLE_CORE_TEAM"))
        );
        var androidEv = eventController.createEvent(
            androidAuth,
            new EventController.CreateCommunityEventRequest(
                "Kotlin Compose Jam",
                "Build Android apps with Jetpack Compose.",
                "Workshop",
                java.time.Instant.now().plusSeconds(172800),
                "14:00",
                "2 hours",
                "Offline",
                "Lab 2",
                null,
                null,
                null,
                null,
                List.of(),
                List.of(),
                40,
                "UPCOMING"
            )
        );

        var webOnlyList = eventController.listEvents(coreAuth).getBody();
        assertNotNull(webOnlyList);
        assertTrue(webOnlyList.events().stream().anyMatch(e -> e.title().equals("AI Hackathon 2026")));
        assertTrue(webOnlyList.events().stream().noneMatch(e -> e.title().equals("Kotlin Compose Jam")));

        var listed = eventController.listEvents(adminAuth).getBody();
        assertNotNull(listed);
        assertTrue(listed.events().stream().anyMatch(e -> e.title().equals("AI Hackathon 2026")));
        assertTrue(listed.events().stream().anyMatch(e -> e.title().equals("Kotlin Compose Jam")));

        // Approved Core Team can update date/time, location, speakers, post/delete announcements, and list participants
        var updatedEv = eventController.updateEvent(
            coreAuth,
            createdEv.getBody().id(),
            new EventController.UpdateCommunityEventRequest(
                java.time.Instant.now().plusSeconds(259200),
                "16:30",
                null,
                "Hybrid",
                "Main Seminar Hall",
                null,
                null,
                1,
                null,
                null,
                List.of(new EventController.SpeakerDto("Dr. Ananya Roy", "GDE AI"))
            )
        ).getBody();
        assertNotNull(updatedEv);
        assertEquals(1, updatedEv.participantLimit());
        assertEquals("16:30", updatedEv.eventTime());
        assertEquals("Main Seminar Hall", updatedEv.location());
        assertEquals(1, updatedEv.speakers().size());
        assertEquals("Dr. Ananya Roy", updatedEv.speakers().get(0).name());

        var announcedEv = eventController.createAnnouncement(
            coreAuth,
            createdEv.getBody().id(),
            new EventController.CreateAnnouncementRequest("Bring your laptops fully charged!")
        ).getBody();
        assertNotNull(announcedEv);
        assertEquals(1, announcedEv.announcements().size());
        assertEquals("Bring your laptops fully charged!", announcedEv.announcements().get(0).message());

        AppUser participant = new AppUser();
        participant.setFullName("Sayan Ghosh");
        participant.setEmail("sayan.ghosh@nsec.ac.in");
        participant.setRole(UserRole.PARTICIPANT);
        participant.setEmailVerified(true);
        participant.setAgreedCodeOfConduct(true);
        participant.setDepartment("CSE");
        participant.setCollegeYear("3rd Year");
        participant.setGithubUsername("sayanghosh");
        participant.setLinkedinUrl("https://linkedin.com/in/sayanghosh");
        participant = userRepository.save(participant);

        Authentication participantAuth = new UsernamePasswordAuthenticationToken(
            new JwtService.JwtUserClaims(participant.getId(), participant.getEmail(), UserRole.PARTICIPANT),
            null,
            List.of(new SimpleGrantedAuthority("ROLE_PARTICIPANT"))
        );
        eventController.register(participantAuth, createdEv.getBody().id());

        var participants = eventController.listEventParticipants(coreAuth, createdEv.getBody().id()).getBody();
        assertNotNull(participants);
        assertEquals(1, participants.size());
        assertEquals(1, participants.get(0).serialNo());
        assertEquals("Sayan Ghosh", participants.get(0).fullName());
        assertEquals("CSE", participants.get(0).department());
        assertEquals("3rd Year", participants.get(0).collegeYear());
        assertEquals("sayanghosh", participants.get(0).githubUsername());
        assertEquals("https://linkedin.com/in/sayanghosh", participants.get(0).linkedinUrl());

        // Second participant blocked when participantLimit is reached
        AppUser p2 = new AppUser();
        p2.setFullName("Rohan Das");
        p2.setEmail("rohan.das@nsec.ac.in");
        p2.setRole(UserRole.PARTICIPANT);
        p2.setEmailVerified(true);
        p2.setAgreedCodeOfConduct(true);
        p2 = userRepository.save(p2);
        Authentication p2Auth = new UsernamePasswordAuthenticationToken(
            new JwtService.JwtUserClaims(p2.getId(), p2.getEmail(), UserRole.PARTICIPANT),
            null,
            List.of(new SimpleGrantedAuthority("ROLE_PARTICIPANT"))
        );
        UUID fullEventId = createdEv.getBody().id();
        ApiException fullEx = assertThrows(
            ApiException.class,
            () -> eventController.register(p2Auth, fullEventId)
        );
        assertEquals("EVENT_FULL", fullEx.getCode());

        // Core Team can close registration while keeping event visible
        var closedEv = eventController.updateEvent(
            coreAuth,
            fullEventId,
            new EventController.UpdateCommunityEventRequest(null, null, null, null, null, null, null, null, true, true, null)
        ).getBody();
        assertNotNull(closedEv);
        assertTrue(closedEv.registrationClosed());

        ApiException closedEx = assertThrows(
            ApiException.class,
            () -> eventController.register(p2Auth, fullEventId)
        );
        assertEquals("REGISTRATION_CLOSED", closedEx.getCode());

        // Attendance marking: award XP once, prevent double XP on repeat save, revoke on unmark, re-award on re-mark
        UUID p1Id = participant.getId();
        eventController.updateAttendance(coreAuth, fullEventId, new EventController.UpdateAttendanceRequest(List.of(p1Id)));
        assertEquals(50, userRepository.findById(p1Id).orElseThrow().getTotalXp());

        // Save a second time: no double XP
        eventController.updateAttendance(coreAuth, fullEventId, new EventController.UpdateAttendanceRequest(List.of(p1Id)));
        assertEquals(50, userRepository.findById(p1Id).orElseThrow().getTotalXp());

        // Unmark attendance: XP removed
        eventController.updateAttendance(coreAuth, fullEventId, new EventController.UpdateAttendanceRequest(List.of()));
        assertEquals(0, userRepository.findById(p1Id).orElseThrow().getTotalXp());

        // Re-mark attendance: XP assigned again
        eventController.updateAttendance(coreAuth, fullEventId, new EventController.UpdateAttendanceRequest(List.of(p1Id)));
        assertEquals(50, userRepository.findById(p1Id).orElseThrow().getTotalXp());

        // Certificate issuance to verified attended participant + public QR verification
        var issuedRes = certificateController.issueEventCertificates(
            coreAuth,
            fullEventId,
            new CertificateController.IssueCertificatesRequest(null, 50, 52, "#0f172a", 100, "bottom-right", null)
        ).getBody();
        assertNotNull(issuedRes);
        assertEquals(1, issuedRes.issuedCount());
        assertEquals(1, issuedRes.attendedCount());
        String certCode = issuedRes.certificates().get(0).certificateCode();
        assertNotNull(certCode);

        // Re-issuing updates cleanly without duplicating or changing certificateCode
        var reIssuedRes = certificateController.issueEventCertificates(
            coreAuth,
            fullEventId,
            new CertificateController.IssueCertificatesRequest(
                "data:image/png;base64,iVBORw0KGgo=",
                48,
                55,
                "#1a73e8",
                110,
                "bottom-left",
                null
            )
        ).getBody();
        assertNotNull(reIssuedRes);
        assertEquals(1, reIssuedRes.certificates().size());
        assertEquals(certCode, reIssuedRes.certificates().get(0).certificateCode());

        var myCerts = certificateController.myCertificates(participantAuth).getBody();
        assertNotNull(myCerts);
        assertEquals(1, myCerts.size());
        assertEquals(certCode, myCerts.get(0).certificateCode());
        assertEquals("#1a73e8", myCerts.get(0).nameColor());

        var verified = certificateController.verifyCertificate(certCode).getBody();
        assertNotNull(verified);
        assertTrue(verified.valid());
        assertEquals("Sayan Ghosh", verified.recipientName());
        assertEquals("GDG on Campus NSEC", verified.issuer());

        var afterDelAnn = eventController.deleteAnnouncement(
            coreAuth,
            createdEv.getBody().id(),
            announcedEv.announcements().get(0).id()
        ).getBody();
        assertNotNull(afterDelAnn);
        assertTrue(afterDelAnn.announcements().isEmpty());

        eventController.deleteEvent(coreAuth, createdEv.getBody().id());
        eventController.deleteEvent(androidAuth, androidEv.getBody().id());

        // 8. Admin can delete a Core Team member
        var deletedRes = adminController.deleteCoreTeamMember(adminAuth, reg2.getBody().user().id());
        assertEquals(HttpStatus.OK, deletedRes.getStatusCode());
        assertTrue(userRepository.findById(reg2.getBody().user().id()).isEmpty());
    }
}
