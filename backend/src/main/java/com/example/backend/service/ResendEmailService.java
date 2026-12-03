package com.example.backend.service;

import com.example.backend.config.AppProperties;
import com.example.backend.exception.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.util.HtmlUtils;

import java.io.IOException;
import java.io.InputStream;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Base64;
import java.util.HashMap;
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
        String frontendBase = appProperties.getFrontendUrl().replaceAll("/+$", "");
        String verifyUrl = frontendBase + "/verify-otp?email="
            + URLEncoder.encode(recipientEmail, StandardCharsets.UTF_8);

        String digits = otpCode != null ? otpCode.trim() : "";
        if (digits.length() < 6) {
            digits = String.format("%-6s", digits).replace(' ', '0');
        }

        String safeOtp = HtmlUtils.htmlEscape(digits);
        String safeVerifyUrl = HtmlUtils.htmlEscape(verifyUrl);

        String d0 = HtmlUtils.htmlEscape(digits.substring(0, 1));
        String d1 = HtmlUtils.htmlEscape(digits.substring(1, 2));
        String d2 = HtmlUtils.htmlEscape(digits.substring(2, 3));
        String d3 = HtmlUtils.htmlEscape(digits.substring(3, 4));
        String d4 = HtmlUtils.htmlEscape(digits.substring(4, 5));
        String d5 = HtmlUtils.htmlEscape(digits.substring(5, 6));

        List<Map<String, String>> inlineIcons = new ArrayList<>();
        String lockSrc = addInlineIcon(inlineIcons, "lock.png", "gdg-lock", frontendBase);
        String githubSrc = addInlineIcon(inlineIcons, "github.png", "gdg-github", frontendBase);
        String linkedinSrc = addInlineIcon(inlineIcons, "linkedin.png", "gdg-linkedin", frontendBase);
        String youtubeSrc = addInlineIcon(inlineIcons, "youtube.png", "gdg-youtube", frontendBase);
        String xSrc = addInlineIcon(inlineIcons, "x.png", "gdg-x", frontendBase);

        String htmlBody = """
            <!DOCTYPE html>
            <html lang="en" xmlns="http://www.w3.org/1999/xhtml">
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1">
              <meta name="color-scheme" content="dark">
              <meta name="supported-color-schemes" content="dark">
              <title>Your GDG on Campus NSEC verification code</title>
              <style>
                body { margin:0; padding:0; width:100%% !important; background-color:#000000; -webkit-text-size-adjust:100%%; -ms-text-size-adjust:100%%; -webkit-font-smoothing:antialiased; }
                table { border-collapse:separate; border-spacing:0; mso-table-lspace:0; mso-table-rspace:0; }
                td { padding:0; }
                img { border:0; outline:none; text-decoration:none; }
                a { text-decoration:none; }
                .otp-select { -webkit-user-select:all; user-select:all; }
                @media only screen and (max-width:620px) {
                  .container { width:100%% !important; max-width:100%% !important; }
                  .px { padding-left:16px !important; padding-right:16px !important; }
                  .h1 { font-size:32px !important; line-height:37px !important; }
                  .card-pad { padding-left:16px !important; padding-right:16px !important; padding-top:24px !important; }
                  .card-h { font-size:25px !important; line-height:30px !important; }
                  .dg { width:40px !important; height:54px !important; font-size:24px !important; line-height:54px !important; border-radius:12px !important; }
                  .gap { width:6px !important; }
                  .btn-a { padding:14px 36px !important; }
                }
              </style>
            </head>
            <body style="margin:0;padding:0;background-color:#000000;">
              <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;mso-hide:all;">
                %s is your GDG on Campus NSEC verification code. It expires in %d minutes.&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;&#847;&zwnj;&nbsp;
              </div>

              <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" bgcolor="#000000" style="background-color:#000000;width:100%%;">
                <tr>
                  <td align="center" style="padding:40px 12px 40px 12px;">
                    <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%%;max-width:600px;margin:0 auto;">
                      <!-- HEADER -->
                      <tr>
                        <td class="px" align="center" bgcolor="#000000" style="padding:0 40px;background-color:#000000;">
                          <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center">
                            <tr>
                              <td width="38" height="38" align="center" valign="middle" style="width:38px;height:38px;padding:0 2px;">
                                <div style="width:34px;height:34px;border-radius:50%%;background-color:#EA4335;background-image:radial-gradient(circle at 36%% 30%%,rgba(255,255,255,0.75) 0%%,rgba(255,255,255,0) 56%%),radial-gradient(circle at 50%% 50%%,rgba(234,67,53,1) 0%%,rgba(234,67,53,.96) 66%%,rgba(234,67,53,0) 100%%);box-shadow:0 0 12px rgba(234,67,53,.55);font-size:0;line-height:0;">&nbsp;</div>
                              </td>
                              <td width="38" height="38" align="center" valign="middle" style="width:38px;height:38px;padding:0 2px;">
                                <div style="width:34px;height:34px;border-radius:50%%;background-color:#4285F4;background-image:radial-gradient(circle at 36%% 30%%,rgba(255,255,255,0.75) 0%%,rgba(255,255,255,0) 56%%),radial-gradient(circle at 50%% 50%%,rgba(66,133,244,1) 0%%,rgba(66,133,244,.96) 66%%,rgba(66,133,244,0) 100%%);box-shadow:0 0 12px rgba(66,133,244,.55);font-size:0;line-height:0;">&nbsp;</div>
                              </td>
                              <td width="38" height="38" align="center" valign="middle" style="width:38px;height:38px;padding:0 2px;">
                                <div style="width:34px;height:34px;border-radius:50%%;background-color:#34A853;background-image:radial-gradient(circle at 36%% 30%%,rgba(255,255,255,0.75) 0%%,rgba(255,255,255,0) 56%%),radial-gradient(circle at 50%% 50%%,rgba(52,168,83,1) 0%%,rgba(52,168,83,.96) 66%%,rgba(52,168,83,0) 100%%);box-shadow:0 0 12px rgba(52,168,83,.55);font-size:0;line-height:0;">&nbsp;</div>
                              </td>
                              <td width="38" height="38" align="center" valign="middle" style="width:38px;height:38px;padding:0 2px;">
                                <div style="width:34px;height:34px;border-radius:50%%;background-color:#FBBC04;background-image:radial-gradient(circle at 36%% 30%%,rgba(255,255,255,0.85) 0%%,rgba(255,255,255,0) 56%%),radial-gradient(circle at 50%% 50%%,rgba(251,188,4,1) 0%%,rgba(251,188,4,.96) 66%%,rgba(251,188,4,0) 100%%);box-shadow:0 0 12px rgba(251,188,4,.55);font-size:0;line-height:0;">&nbsp;</div>
                              </td>
                            </tr>
                          </table>
                          <div style="font-family:-apple-system,BlinkMacSystemFont,'SF Pro Text','Helvetica Neue','Segoe UI',Roboto,Arial,sans-serif;font-size:16px;line-height:22px;font-weight:600;color:#f5f5f7;letter-spacing:-.2px;padding-top:12px;">
                            GDG on Campus NSEC
                          </div>
                          <div class="h1" style="font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','Helvetica Neue','Segoe UI',Roboto,Arial,sans-serif;font-size:44px;line-height:48px;font-weight:600;letter-spacing:-1.2px;color:#f5f5f7;padding-top:34px;">
                            Your verification code
                          </div>
                          <div style="font-family:-apple-system,BlinkMacSystemFont,'SF Pro Text','Helvetica Neue','Segoe UI',Roboto,Arial,sans-serif;font-size:17px;line-height:25px;color:#a1a1a6;padding:14px 0 40px 0;letter-spacing:-.2px;">
                            Enter this code to sign in to your<br>GDG on Campus NSEC account.
                          </div>
                        </td>
                      </tr>

                      <!-- CODE CARD -->
                      <tr>
                        <td class="px" style="padding:0 40px;">
                          <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="width:100%%;border-radius:30px;background-color:#0a2290;background:linear-gradient(180deg,#02030a 0%%,#030733 30%%,#0a2290 58%%,#1b50e6 82%%,#3b86ff 100%%);box-shadow:0 44px 90px rgba(30,95,255,.38),0 0 0 1px rgba(255,255,255,.1);">
                            <tr>
                              <td class="card-pad" align="center" bgcolor="#0a2290" style="padding:30px 30px 0 30px;border-radius:30px;background-color:#0a2290;background-image:radial-gradient(ellipse 92%% 34%% at 50%% 118%%,#f4f9ff 0%%,#b4d7ff 20%%,rgba(110,175,255,0) 100%%),radial-gradient(ellipse 85%% 52%% at 82%% 104%%,rgba(70,145,255,.95) 0%%,rgba(40,100,240,0) 100%%),linear-gradient(180deg,#02030a 0%%,#030733 30%%,#0a2290 58%%,#1b50e6 82%%,#3b86ff 100%%);box-shadow:inset 0 1px 0 rgba(255,255,255,.22);">
                                <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" border="0" style="width:100%%;">
                                  <tr>
                                    <td align="left">
                                      <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                                        <tr>
                                          <td width="46" height="46" align="center" valign="middle" bgcolor="#0b1230" style="width:46px;height:46px;background-color:rgba(255,255,255,.08);border-radius:50%%;box-shadow:inset 0 0 0 1px rgba(255,255,255,.18);">
                                            <img src="%s" width="18" height="18" alt="Lock" style="display:block;width:18px;height:18px;margin:0 auto;">
                                          </td>
                                        </tr>
                                      </table>
                                      <div class="card-h" style="font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','Helvetica Neue','Segoe UI',Roboto,Arial,sans-serif;font-size:32px;line-height:37px;font-weight:600;letter-spacing:-.8px;color:#ffffff;padding-top:18px;">
                                        One-time<br>password
                                      </div>
                                    </td>
                                  </tr>
                                </table>

                                <table role="presentation" class="otp-select" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:30px auto 0 auto;">
                                  <tr>
                                    <td class="dg" width="58" height="76" align="center" valign="middle" bgcolor="#0d1c70" style="width:58px;height:76px;background-color:rgba(255,255,255,.09);border-radius:14px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.22),inset 0 1px 0 rgba(255,255,255,.3),0 8px 18px rgba(0,5,60,.45);font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','Helvetica Neue','Segoe UI',Roboto,Arial,sans-serif;font-size:36px;line-height:76px;font-weight:600;color:#f5f5f7;">%s</td>
                                    <td class="gap" width="10" style="width:10px;font-size:0;">&nbsp;</td>
                                    <td class="dg" width="58" height="76" align="center" valign="middle" bgcolor="#0d1c70" style="width:58px;height:76px;background-color:rgba(255,255,255,.09);border-radius:14px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.22),inset 0 1px 0 rgba(255,255,255,.3),0 8px 18px rgba(0,5,60,.45);font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','Helvetica Neue','Segoe UI',Roboto,Arial,sans-serif;font-size:36px;line-height:76px;font-weight:600;color:#f5f5f7;">%s</td>
                                    <td class="gap" width="10" style="width:10px;font-size:0;">&nbsp;</td>
                                    <td class="dg" width="58" height="76" align="center" valign="middle" bgcolor="#0d1c70" style="width:58px;height:76px;background-color:rgba(255,255,255,.09);border-radius:14px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.22),inset 0 1px 0 rgba(255,255,255,.3),0 8px 18px rgba(0,5,60,.45);font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','Helvetica Neue','Segoe UI',Roboto,Arial,sans-serif;font-size:36px;line-height:76px;font-weight:600;color:#f5f5f7;">%s</td>
                                    <td class="gap" width="10" style="width:10px;font-size:0;">&nbsp;</td>
                                    <td class="dg" width="58" height="76" align="center" valign="middle" bgcolor="#0d1c70" style="width:58px;height:76px;background-color:rgba(255,255,255,.09);border-radius:14px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.22),inset 0 1px 0 rgba(255,255,255,.3),0 8px 18px rgba(0,5,60,.45);font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','Helvetica Neue','Segoe UI',Roboto,Arial,sans-serif;font-size:36px;line-height:76px;font-weight:600;color:#f5f5f7;">%s</td>
                                    <td class="gap" width="10" style="width:10px;font-size:0;">&nbsp;</td>
                                    <td class="dg" width="58" height="76" align="center" valign="middle" bgcolor="#0d1c70" style="width:58px;height:76px;background-color:rgba(255,255,255,.09);border-radius:14px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.22),inset 0 1px 0 rgba(255,255,255,.3),0 8px 18px rgba(0,5,60,.45);font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','Helvetica Neue','Segoe UI',Roboto,Arial,sans-serif;font-size:36px;line-height:76px;font-weight:600;color:#f5f5f7;">%s</td>
                                    <td class="gap" width="10" style="width:10px;font-size:0;">&nbsp;</td>
                                    <td class="dg" width="58" height="76" align="center" valign="middle" bgcolor="#0d1c70" style="width:58px;height:76px;background-color:rgba(255,255,255,.09);border-radius:14px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.22),inset 0 1px 0 rgba(255,255,255,.3),0 8px 18px rgba(0,5,60,.45);font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','Helvetica Neue','Segoe UI',Roboto,Arial,sans-serif;font-size:36px;line-height:76px;font-weight:600;color:#f5f5f7;">%s</td>
                                  </tr>
                                </table>

                                <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:32px auto 0 auto;">
                                  <tr>
                                    <td align="center" bgcolor="#3f7cf5" style="border-radius:13px;background-color:#3f7cf5;background-image:linear-gradient(180deg,#8dbdff 0%%,#4a88ff 46%%,#2559e6 100%%);border:1px solid rgba(205,228,255,.7);box-shadow:inset 0 1px 0 rgba(255,255,255,.6),inset 0 -3px 6px rgba(8,28,130,.5),0 12px 28px rgba(5,25,120,.55);">
                                      <a href="%s" class="btn-a" role="button" style="display:inline-block;padding:15px 52px;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Text','Helvetica Neue','Segoe UI',Roboto,Arial,sans-serif;font-size:16px;line-height:22px;font-weight:600;letter-spacing:-.1px;color:#ffffff;text-shadow:0 1px 1px rgba(5,25,110,.6);border-radius:12px;">
                                        Verify code
                                      </a>
                                    </td>
                                  </tr>
                                </table>

                                <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:22px auto 0 auto;">
                                  <tr>
                                    <td align="center" bgcolor="#06103f" style="background-color:rgba(2,8,40,.55);border-radius:999px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);padding:8px 16px;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Text','Helvetica Neue','Segoe UI',Roboto,Arial,sans-serif;font-size:13px;line-height:18px;color:#e4eeff;">
                                      Expires in %d minutes
                                    </td>
                                  </tr>
                                </table>

                                <div style="height:44px;line-height:44px;font-size:0;">&nbsp;</div>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>

                      <!-- SECURITY NOTE -->
                      <tr>
                        <td class="px" align="center" style="padding:30px 40px 0 40px;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Text','Helvetica Neue','Segoe UI',Roboto,Arial,sans-serif;font-size:14px;line-height:21px;color:#86868b;letter-spacing:-.1px;">
                          Never share this code with anyone. GDG on Campus NSEC will never ask you for it.<br>
                          If you didn&rsquo;t request it, you can safely ignore this email.
                        </td>
                      </tr>

                      <!-- FOOTER -->
                      <tr>
                        <td class="px" align="center" style="padding:40px 40px 0 40px;">
                          <div style="height:1px;line-height:1px;font-size:0;background-color:#1f1f21;">&nbsp;</div>
                          <div style="font-family:-apple-system,BlinkMacSystemFont,'SF Pro Text','Helvetica Neue','Segoe UI',Roboto,Arial,sans-serif;font-size:13px;line-height:20px;color:#a1a1a6;padding-top:26px;font-weight:500;">
                            GDG on Campus NSEC &middot; Garia, Kolkata
                          </div>
                          <div style="padding-top:14px;">
                            <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center">
                              <tr>
                                <td style="padding:0 6px;">
                                  <a href="https://github.com/" title="GitHub">
                                    <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                                      <tr>
                                        <td width="42" height="42" align="center" valign="middle" bgcolor="#1c1c1e" style="width:42px;height:42px;background-color:#232327;border-radius:13px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.16),inset 0 1px 0 rgba(255,255,255,.08);">
                                          <img src="%s" width="20" height="20" alt="GitHub" style="display:block;width:20px;height:20px;margin:0 auto;">
                                        </td>
                                      </tr>
                                    </table>
                                  </a>
                                </td>
                                <td style="padding:0 6px;">
                                  <a href="https://linkedin.com/" title="LinkedIn">
                                    <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                                      <tr>
                                        <td width="42" height="42" align="center" valign="middle" bgcolor="#1c1c1e" style="width:42px;height:42px;background-color:#232327;border-radius:13px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.16),inset 0 1px 0 rgba(255,255,255,.08);">
                                          <img src="%s" width="20" height="20" alt="LinkedIn" style="display:block;width:20px;height:20px;margin:0 auto;">
                                        </td>
                                      </tr>
                                    </table>
                                  </a>
                                </td>
                                <td style="padding:0 6px;">
                                  <a href="https://youtube.com/" title="YouTube">
                                    <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                                      <tr>
                                        <td width="42" height="42" align="center" valign="middle" bgcolor="#1c1c1e" style="width:42px;height:42px;background-color:#232327;border-radius:13px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.16),inset 0 1px 0 rgba(255,255,255,.08);">
                                          <img src="%s" width="20" height="20" alt="YouTube" style="display:block;width:20px;height:20px;margin:0 auto;">
                                        </td>
                                      </tr>
                                    </table>
                                  </a>
                                </td>
                                <td style="padding:0 6px;">
                                  <a href="https://x.com/" title="X">
                                    <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                                      <tr>
                                        <td width="42" height="42" align="center" valign="middle" bgcolor="#1c1c1e" style="width:42px;height:42px;background-color:#232327;border-radius:13px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.16),inset 0 1px 0 rgba(255,255,255,.08);">
                                          <img src="%s" width="20" height="20" alt="X" style="display:block;width:20px;height:20px;margin:0 auto;">
                                        </td>
                                      </tr>
                                    </table>
                                  </a>
                                </td>
                              </tr>
                            </table>
                          </div>
                          <div style="font-family:-apple-system,BlinkMacSystemFont,'SF Pro Text','Helvetica Neue','Segoe UI',Roboto,Arial,sans-serif;font-size:12px;line-height:18px;color:#6e6e73;padding-top:20px;">
                            This is an automated message &mdash; please do not reply.<br>
                            &copy; 2026 GDG on Campus NSEC. All rights reserved.
                          </div>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </body>
            </html>
            """.formatted(
                safeOtp,
                ttlMinutes,
                lockSrc,
                d0, d1, d2, d3, d4, d5,
                safeVerifyUrl,
                ttlMinutes,
                githubSrc,
                linkedinSrc,
                youtubeSrc,
                xSrc
            );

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
            textBody,
            inlineIcons
        );
    }

    private String addInlineIcon(
        List<Map<String, String>> attachments,
        String filename,
        String contentId,
        String frontendBase
    ) {
        ClassPathResource resource = new ClassPathResource("email-icons/" + filename);
        if (resource.exists()) {
            try (InputStream in = resource.getInputStream()) {
                String base64 = Base64.getEncoder().encodeToString(in.readAllBytes());
                attachments.add(Map.of(
                    "content", base64,
                    "filename", filename,
                    "content_id", contentId
                ));
                return "cid:" + contentId;
            } catch (IOException ex) {
                log.warn("Could not read inline icon {}: {}", filename, ex.getMessage());
            }
        }
        return HtmlUtils.htmlEscape(frontendBase + "/email-icons/" + filename);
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
        sendEmail(recipientEmail, subject, htmlBody, textBody, List.of());
    }

    private void sendEmail(
        String recipientEmail,
        String subject,
        String htmlBody,
        String textBody,
        List<Map<String, String>> attachments
    ) {
        String apiKey = appProperties.getResend().getApiKey();
        if (apiKey == null || apiKey.isBlank()) {
            throw new ApiException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "RESEND_NOT_CONFIGURED",
                "Email verification service (Resend) is not configured yet. Please set RESEND_API_KEY."
            );
        }

        Map<String, Object> payload = new HashMap<>();
        payload.put("from", appProperties.getResend().getFromEmail());
        payload.put("to", List.of(recipientEmail));
        payload.put("subject", subject);
        payload.put("html", htmlBody);
        payload.put("text", textBody);
        if (attachments != null && !attachments.isEmpty()) {
            payload.put("attachments", attachments);
        }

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
