package com.gearswap.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Slf4j
@Service
public class OtpEmailService {

    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final String mailUsername;

    public OtpEmailService(
        ObjectProvider<JavaMailSender> mailSenderProvider,
        @Value("${spring.mail.username:}") String mailUsername
    ) {
        this.mailSenderProvider = mailSenderProvider;
        this.mailUsername = mailUsername != null ? mailUsername.trim() : "";
    }

    public void sendOtpEmail(String recipientEmail, String otpCode) {
        // Always log clear dev OTP line so verification works cleanly without SMTP setup
        log.info("[DEV OTP] Email: {} | OTP: {}", recipientEmail, otpCode);

        if (mailUsername.isEmpty()) {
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
        } catch (Exception ex) {
            log.warn("Failed to deliver OTP email to {} via SMTP (dev OTP logged above): {}", recipientEmail, ex.getMessage());
        }
    }
}
