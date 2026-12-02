package com.example.backend.service;

import com.example.backend.config.AppProperties;
import com.example.backend.exception.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.util.HtmlUtils;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;

@Service
public class ResendEmailService {

    private static final Logger log = LoggerFactory.getLogger(ResendEmailService.class);

    private final AppProperties appProperties;
    private final RestClient restClient;

    public ResendEmailService(AppProperties appProperties) {
        this.appProperties = appProperties;
        this.restClient = RestClient.create();
    }

    public void sendParticipantOtpEmail(String recipientEmail, String fullName, String otpCode) {
        long ttlMinutes = appProperties.getVerification().getOtpExpirationMinutes();
        String safeName = HtmlUtils.htmlEscape(fullName);
        String safeOtp = HtmlUtils.htmlEscape(otpCode);

        String htmlBody = """
            <!DOCTYPE html>
            <html>
              <body style="margin:0;padding:24px;background:#f5f6fa;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#100f26;">
                <div style="max-width:540px;margin:0 auto;background:#ffffff;border-radius:16px;padding:32px;border:1px solid #e6e7f0;">
                  <div style="font-size:13px;font-weight:700;color:#4285F4;letter-spacing:0.04em;text-transform:uppercase;margin-bottom:8px;">
                    GDG on Campus NSEC
                  </div>
                  <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;color:#100f26;">
                    Your verification code
                  </h1>
                  <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#44465a;">
                    Hi %s,<br/><br/>
                    Thanks for registering for GDG on Campus NSEC! Enter the 6-digit OTP below to verify your email and activate your participant account:
                  </p>
                  <div style="margin:24px 0;padding:18px 24px;background:#f5f6fc;border:1.5px dashed #c8c6ea;border-radius:14px;text-align:center;">
                    <span style="font-family:'Courier New',Courier,monospace;font-size:34px;font-weight:700;letter-spacing:10px;color:#100f26;">%s</span>
                  </div>
                  <p style="margin:0;font-size:13px;color:#6c6f85;">
                    This OTP expires in %d minutes. If you did not request this code, you can safely ignore this email.
                  </p>
                </div>
              </body>
            </html>
            """.formatted(safeName, safeOtp, ttlMinutes);

        String textBody = """
            Hi %s,

            Thanks for registering for GDG on Campus NSEC!
            Your 6-digit verification OTP is: %s

            This code expires in %d minutes.
            """.formatted(fullName, otpCode, ttlMinutes);

        sendEmail(
            recipientEmail,
            "Your GDG on Campus NSEC verification OTP: " + otpCode,
            htmlBody,
            textBody
        );
    }

    public void sendParticipantVerificationEmail(String recipientEmail, String fullName, String rawToken) {
        String frontendBase = appProperties.getFrontendUrl().replaceAll("/+$", "");
        String verificationUrl = frontendBase + "/verify-email?token="
            + URLEncoder.encode(rawToken, StandardCharsets.UTF_8);

        String safeName = HtmlUtils.htmlEscape(fullName);
        String safeUrl = HtmlUtils.htmlEscape(verificationUrl);

        String htmlBody = """
            <!DOCTYPE html>
            <html>
              <body style="margin:0;padding:24px;background:#f5f6fa;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#100f26;">
                <div style="max-width:540px;margin:0 auto;background:#ffffff;border-radius:16px;padding:32px;border:1px solid #e6e7f0;">
                  <div style="font-size:13px;font-weight:700;color:#4285F4;letter-spacing:0.04em;text-transform:uppercase;margin-bottom:8px;">
                    GDG on Campus NSEC
                  </div>
                  <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;color:#100f26;">
                    Verify your participant account
                  </h1>
                  <p style="margin:0 0 20px;font-size:15px;line-height:1.6;color:#44465a;">
                    Hi %s,<br/><br/>
                    Thanks for registering for GDG on Campus NSEC! Confirm your email address below to activate your participant account.
                  </p>
                  <div style="margin:28px 0;">
                    <a href="%s" style="display:inline-block;background:#100f26;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:13px 26px;border-radius:999px;">
                      Verify Email Address
                    </a>
                  </div>
                  <p style="margin:0;font-size:12px;word-break:break-all;color:#4285F4;">%s</p>
                </div>
              </body>
            </html>
            """.formatted(safeName, safeUrl, safeUrl);

        String textBody = """
            Hi %s,

            Verify your participant account by opening this link:
            %s
            """.formatted(fullName, verificationUrl);

        sendEmail(
            recipientEmail,
            "Verify your GDG on Campus NSEC participant email",
            htmlBody,
            textBody
        );
    }

    private void sendEmail(String recipientEmail, String subject, String htmlBody, String textBody) {
        String apiKey = appProperties.getResend().getApiKey();
        if (apiKey == null || apiKey.isBlank()) {
            throw new ApiException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "RESEND_NOT_CONFIGURED",
                "Email verification service (Resend) is not configured yet. Please set RESEND_API_KEY."
            );
        }

        Map<String, Object> payload = Map.of(
            "from", appProperties.getResend().getFromEmail(),
            "to", List.of(recipientEmail),
            "subject", subject,
            "html", htmlBody,
            "text", textBody
        );

        try {
            restClient.post()
                .uri(appProperties.getResend().getApiUrl())
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + apiKey)
                .header(HttpHeaders.USER_AGENT, "gdg-nsec-backend/1.0")
                .contentType(MediaType.APPLICATION_JSON)
                .body(payload)
                .retrieve()
                .toBodilessEntity();
        } catch (RestClientResponseException ex) {
            String responseBody = ex.getResponseBodyAsString();
            log.error("Resend API returned {} for {}: {}", ex.getStatusCode(), recipientEmail, responseBody);
            String detail = extractResendDetail(responseBody);
            throw new ApiException(
                HttpStatus.BAD_GATEWAY,
                "EMAIL_DELIVERY_FAILED",
                detail != null
                    ? "Resend error: " + detail
                    : "Could not send verification email via Resend (" + ex.getStatusCode() + ")."
            );
        } catch (RestClientException ex) {
            log.error("Failed to send verification email via Resend for {}", recipientEmail, ex);
            throw new ApiException(
                HttpStatus.BAD_GATEWAY,
                "EMAIL_DELIVERY_FAILED",
                "Could not connect to Resend (" + ex.getMostSpecificCause().getMessage() + ")."
            );
        }
    }

    private String extractResendDetail(String body) {
        if (body == null || body.isBlank()) return null;
        int idx = body.indexOf("\"message\"");
        if (idx < 0) return null;
        int colon = body.indexOf(':', idx);
        int startQuote = colon >= 0 ? body.indexOf('"', colon + 1) : -1;
        int endQuote = startQuote >= 0 ? body.indexOf('"', startQuote + 1) : -1;
        if (startQuote >= 0 && endQuote > startQuote) {
            return body.substring(startQuote + 1, endQuote);
        }
        return null;
    }
}
