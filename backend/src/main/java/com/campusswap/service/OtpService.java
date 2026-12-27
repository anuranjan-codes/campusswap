package com.campusswap.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class OtpService {

    private static final Logger log = LoggerFactory.getLogger(OtpService.class);
    private static final SecureRandom RANDOM = new SecureRandom();

    private record OtpEntry(String code, Instant expiresAt) {}

    private final Map<String, OtpEntry> otpStore = new ConcurrentHashMap<>();
    private final JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
    private String smtpUser;

    public OtpService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public boolean isAllowedCollegeEmail(String email) {
        if (email == null) return false;
        String lower = email.trim().toLowerCase();
        return lower.endsWith("@oist.ac.in")
                || lower.endsWith("@college.ac.in")
                || lower.endsWith("@oriental.ac.in");
    }

    public boolean isSmtpConfigured() {
        return smtpUser != null && !smtpUser.isBlank();
    }

    public String generateAndSendOtp(String email) {
        String normalized = email.trim().toLowerCase();
        String code = String.format("%06d", RANDOM.nextInt(1_000_000));
        otpStore.put(normalized, new OtpEntry(code, Instant.now().plusSeconds(600)));

        if (isSmtpConfigured()) {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setFrom(smtpUser);
            msg.setTo(normalized);
            msg.setSubject("CampusSwap 6-Digit Verification OTP");
            msg.setText("Your CampusSwap verification code is: " + code + "\nThis code expires in 10 minutes.");
            mailSender.send(msg);
            log.info("Sent OTP email via SMTP to {}", normalized);
        } else {
            log.info("[CampusSwap Mail] OTP for {} => {}", normalized, code);
        }

        return code;
    }

    public boolean verifyOtp(String email, String code) {
        if (email == null || code == null) return false;
        String normalized = email.trim().toLowerCase();
        OtpEntry entry = otpStore.get(normalized);
        if (entry == null || entry.expiresAt().isBefore(Instant.now())) {
            return false;
        }
        boolean matched = entry.code().equals(code.trim());
        if (matched) {
            otpStore.remove(normalized);
        }
        return matched;
    }
}
