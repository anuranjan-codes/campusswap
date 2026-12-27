package com.campusswap.controller;

import com.campusswap.dto.ApiDtos.UserDto;
import com.campusswap.entity.User;
import com.campusswap.repository.UserRepository;
import com.campusswap.security.JwtService;
import com.campusswap.service.OtpService;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository userRepository;
    private final OtpService otpService;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.upload.dir:uploads}")
    private String uploadDir;

    public AuthController(
            UserRepository userRepository,
            OtpService otpService,
            JwtService jwtService,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.otpService = otpService;
        this.jwtService = jwtService;
        this.passwordEncoder = passwordEncoder;
    }

    public record SendOtpRequest(@Email @NotBlank String email) {}

    public record RegisterRequest(
            @NotBlank String name,
            @Email @NotBlank String email,
            @NotBlank String password,
            String department,
            Integer gradYear,
            @NotBlank String otp
    ) {}

    public record LoginPasswordRequest(
            @Email @NotBlank String email,
            @NotBlank String password
    ) {}

    public record LoginOtpRequest(
            @Email @NotBlank String email,
            @NotBlank String otp
    ) {}

    @PostMapping("/send-otp")
    public ResponseEntity<?> sendOtp(@RequestBody SendOtpRequest req) {
        if (!otpService.isAllowedCollegeEmail(req.email())) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Use a valid college email (@oist.ac.in, @college.ac.in, or @oriental.ac.in)."
            ));
        }

        try {
            otpService.generateAndSendOtp(req.email());
            String delivery = otpService.isSmtpConfigured() ? "email" : "console";
            String message = otpService.isSmtpConfigured()
                    ? "6-digit OTP sent to " + req.email().trim().toLowerCase()
                    : "OTP generated. SMTP is not configured locally—check the backend console log for your 6-digit OTP.";
            return ResponseEntity.ok(Map.of(
                    "message", message,
                    "delivery", delivery
            ));
        } catch (Exception ex) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to send OTP email: " + ex.getMessage()));
        }
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody RegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        if (!otpService.isAllowedCollegeEmail(email)) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Use a valid college email (@oist.ac.in or @college.ac.in)."
            ));
        }
        if (userRepository.findByEmailIgnoreCase(email).isPresent()) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "An account with this email already exists. Please sign in."
            ));
        }
        if (req.password().length() < 6) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Password must be at least 6 characters."
            ));
        }
        if (!otpService.verifyOtp(email, req.otp())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Invalid or expired 6-digit OTP."));
        }

        User user = new User();
        user.setName(req.name().trim());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setDepartment(req.department() != null && !req.department().isBlank() ? req.department() : "CSE");
        user.setGradYear(req.gradYear() != null ? req.gradYear() : 2027);
        user.setVerifiedStatus(User.VerifiedStatus.VERIFIED);
        user.setRole(User.Role.STUDENT);

        User saved = userRepository.save(user);
        String token = jwtService.generateToken(saved);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("token", token, "user", UserDto.from(saved)));
    }

    @PostMapping("/login")
    public ResponseEntity<?> loginWithPassword(@RequestBody LoginPasswordRequest req) {
        String email = req.email().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(email).orElse(null);
        if (user == null || !passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Invalid email or password."));
        }
        if (user.getVerifiedStatus() == User.VerifiedStatus.PENDING) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "Your fresher account is awaiting one-time admin approval."));
        }
        if (user.getVerifiedStatus() == User.VerifiedStatus.SUSPENDED) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "This account has been suspended by Campus Admin."));
        }

        String token = jwtService.generateToken(user);
        return ResponseEntity.ok(Map.of("token", token, "user", UserDto.from(user)));
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<?> loginWithOtp(@RequestBody LoginOtpRequest req) {
        String email = req.email().trim().toLowerCase();
        if (!otpService.verifyOtp(email, req.otp())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Invalid or expired 6-digit OTP."));
        }

        User user = userRepository.findByEmailIgnoreCase(email).orElse(null);
        if (user == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", "No account found for this email. Please sign up first."));
        }
        if (user.getVerifiedStatus() == User.VerifiedStatus.SUSPENDED) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "This account has been suspended by Campus Admin."));
        }

        String token = jwtService.generateToken(user);
        return ResponseEntity.ok(Map.of("token", token, "user", UserDto.from(user)));
    }

    @PostMapping("/fresher-request")
    public ResponseEntity<?> fresherRequest(
            @RequestParam("name") String name,
            @RequestParam("email") String email,
            @RequestParam("password") String password,
            @RequestParam(value = "department", defaultValue = "CSE") String department,
            @RequestParam(value = "gradYear", defaultValue = "2029") Integer gradYear,
            @RequestParam("document") MultipartFile document) throws IOException {

        String normalizedEmail = email.trim().toLowerCase();
        if (userRepository.findByEmailIgnoreCase(normalizedEmail).isPresent()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Email is already registered."));
        }
        if (password == null || password.length() < 6) {
            return ResponseEntity.badRequest().body(Map.of("error", "Password must be at least 6 characters."));
        }
        if (document == null || document.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Please attach your admission letter or ID."));
        }

        String originalName = StringUtils.cleanPath(document.getOriginalFilename() != null ? document.getOriginalFilename() : "admission.pdf");
        String ext = originalName.contains(".") ? originalName.substring(originalName.lastIndexOf('.')) : ".pdf";
        String filename = "admission-" + UUID.randomUUID() + ext;

        Path targetDir = Paths.get(uploadDir).toAbsolutePath().normalize();
        Files.createDirectories(targetDir);
        Files.copy(document.getInputStream(), targetDir.resolve(filename), StandardCopyOption.REPLACE_EXISTING);

        User fresher = new User();
        fresher.setName(name.trim());
        fresher.setEmail(normalizedEmail);
        fresher.setPasswordHash(passwordEncoder.encode(password));
        fresher.setDepartment(department);
        fresher.setGradYear(gradYear);
        fresher.setVerifiedStatus(User.VerifiedStatus.PENDING);
        fresher.setRole(User.Role.STUDENT);
        fresher.setAdmissionNote("/uploads/" + filename);

        userRepository.save(fresher);
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "message", "Admission letter uploaded! You can sign in as soon as Campus Admin approves your account.",
                "user", UserDto.from(fresher)
        ));
    }

    @GetMapping("/me")
    public ResponseEntity<?> me(@AuthenticationPrincipal User user) {
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return ResponseEntity.ok(UserDto.from(user));
    }
}
