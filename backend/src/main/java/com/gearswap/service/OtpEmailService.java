package com.gearswap.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
public class OtpEmailService {

    private static final String BREVO_TRANSACTIONAL_EMAIL_URL = "https://api.brevo.com/v3/smtp/email";
    private static final Duration CONNECT_TIMEOUT = Duration.ofSeconds(5);
    private static final Duration REQUEST_TIMEOUT = Duration.ofSeconds(8);

    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final String mailUsername;
    private final String brevoApiKey;
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient httpClient = HttpClient.newBuilder()
        .connectTimeout(CONNECT_TIMEOUT)
        .build();

    public OtpEmailService(
        ObjectProvider<JavaMailSender> mailSenderProvider,
        @Value("${spring.mail.username:}") String mailUsername,
        @Value("${brevo.api.key:}") String brevoApiKey
    ) {
        this.mailSenderProvider = mailSenderProvider;
        this.mailUsername = mailUsername != null ? mailUsername.trim() : "";
        this.brevoApiKey = brevoApiKey != null ? brevoApiKey.trim() : "";
    }

    @Async
    public void sendOtpEmail(String recipientEmail, String otpCode) {
        // 1. Production Delivery: Brevo HTTPS REST API (never fall back to blocked SMTP ports when API key is set)
        if (!brevoApiKey.isEmpty()) {
            if (mailUsername.isEmpty()) {
                log.warn("BREVO_API_KEY is configured but MAIL_USERNAME sender email is blank; cannot send OTP email to {}", recipientEmail);
                return;
            }

            try {
                String textBody =
                    "Hello,\n\n"
                        + "Your GearSwap verification code is: " + otpCode + "\n\n"
                        + "This code expires in 10 minutes. If you did not request this, please ignore this email.\n\n"
                        + "- GearSwap Campus Gear & Book Exchange";

                String htmlBody = "<div style='font-family:sans-serif;line-height:1.5;color:#1e1b4b;'>"
                    + "<h2>GearSwap Email Verification</h2>"
                    + "<p>Hello,</p>"
                    + "<p>Your GearSwap 6-digit verification code is: "
                    + "<strong style='font-size:22px;letter-spacing:3px;color:#d58218;'>" + otpCode + "</strong></p>"
                    + "<p>This code expires in 10 minutes. If you did not request this, please ignore this email.</p>"
                    + "<p>&mdash; GearSwap Campus Gear &amp; Book Exchange</p>"
                    + "</div>";

                Map<String, Object> payload = Map.of(
                    "sender", Map.of("name", "GearSwap Campus", "email", mailUsername),
                    "to", List.of(Map.of("email", recipientEmail)),
                    "subject", "GearSwap - Your 6-Digit Email Verification OTP",
                    "htmlContent", htmlBody,
                    "textContent", textBody
                );

                String jsonBody = objectMapper.writeValueAsString(payload);

                HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(BREVO_TRANSACTIONAL_EMAIL_URL))
                    .timeout(REQUEST_TIMEOUT)
                    .header("api-key", brevoApiKey)
                    .header("Content-Type", "application/json")
                    .header("Accept", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(jsonBody))
                    .build();

                HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

                if (response.statusCode() >= 200 && response.statusCode() < 300) {
                    log.info("OTP email sent successfully to {} via Brevo API", recipientEmail);
                } else {
                    log.warn("Brevo API returned status {} for {}: {}", response.statusCode(), recipientEmail, response.body());
                }
            } catch (Exception ex) {
                log.warn("Failed to deliver OTP email to {} via Brevo API: {}", recipientEmail, ex.getMessage());
            }
            return;
        }

        // 2. Local Dev Fallback: Gmail SMTP (only when brevoApiKey is blank)
        if (mailUsername.isEmpty()) {
            log.warn("Neither BREVO_API_KEY nor MAIL_USERNAME is configured; skipping OTP email delivery for {}", recipientEmail);
            return;
        }

        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailSender == null) {
            return;
        }

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(mailUsername);
            message.setTo(recipientEmail);
            message.setSubject("GearSwap - Your 6-Digit Email Verification OTP");
            message.setText(
                "Hello,\n\n"
                    + "Your GearSwap verification code is: " + otpCode + "\n\n"
                    + "This code expires in 10 minutes. If you did not request this, please ignore this email.\n\n"
                    + "- GearSwap Campus Gear & Book Exchange"
            );
            mailSender.send(message);
            log.info("OTP email sent successfully to {} via SMTP", recipientEmail);
        } catch (Exception ex) {
            log.warn("Failed to deliver OTP email to {} via SMTP: {}", recipientEmail, ex.getMessage());
        }
    }
}
