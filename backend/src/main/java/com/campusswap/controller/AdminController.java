package com.campusswap.controller;

import com.campusswap.dto.ApiDtos.ReportDto;
import com.campusswap.dto.ApiDtos.UserDto;
import com.campusswap.entity.Report;
import com.campusswap.entity.User;
import com.campusswap.repository.ListingRepository;
import com.campusswap.repository.ReportRepository;
import com.campusswap.repository.UserRepository;
import com.campusswap.service.CleanupScheduler;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final UserRepository userRepository;
    private final ReportRepository reportRepository;
    private final ListingRepository listingRepository;
    private final CleanupScheduler cleanupScheduler;

    public AdminController(
            UserRepository userRepository,
            ReportRepository reportRepository,
            ListingRepository listingRepository,
            CleanupScheduler cleanupScheduler) {
        this.userRepository = userRepository;
        this.reportRepository = reportRepository;
        this.listingRepository = listingRepository;
        this.cleanupScheduler = cleanupScheduler;
    }

    @GetMapping("/pending-users")
    public List<UserDto> pendingUsers() {
        return userRepository.findByVerifiedStatus(User.VerifiedStatus.PENDING)
                .stream()
                .map(UserDto::from)
                .toList();
    }

    @GetMapping("/users")
    public List<UserDto> allUsers() {
        return userRepository.findAll()
                .stream()
                .map(UserDto::from)
                .toList();
    }

    @PostMapping("/users/{id}/approve")
    public ResponseEntity<?> approveUser(@PathVariable Long id) {
        User user = userRepository.findById(id).orElse(null);
        if (user == null) return ResponseEntity.notFound().build();
        user.setVerifiedStatus(User.VerifiedStatus.VERIFIED);
        return ResponseEntity.ok(UserDto.from(userRepository.save(user)));
    }

    @PostMapping("/users/{id}/suspend")
    public ResponseEntity<?> suspendUser(@PathVariable Long id) {
        User user = userRepository.findById(id).orElse(null);
        if (user == null) return ResponseEntity.notFound().build();
        if (user.getRole() == User.Role.ADMIN) {
            return ResponseEntity.badRequest().body(Map.of("error", "Cannot suspend an admin account."));
        }
        user.setVerifiedStatus(User.VerifiedStatus.SUSPENDED);
        return ResponseEntity.ok(UserDto.from(userRepository.save(user)));
    }

    @GetMapping("/reports")
    public List<ReportDto> openReports() {
        return reportRepository.findByStatusOrderByCreatedAtDesc(Report.Status.OPEN)
                .stream()
                .map(ReportDto::from)
                .toList();
    }

    @PostMapping("/reports/{id}/dismiss")
    public ResponseEntity<?> dismissReport(@PathVariable Long id) {
        Report rep = reportRepository.findById(id).orElse(null);
        if (rep == null) return ResponseEntity.notFound().build();
        rep.setStatus(Report.Status.DISMISSED);
        return ResponseEntity.ok(ReportDto.from(reportRepository.save(rep)));
    }

    @PostMapping("/reports/{id}/remove-listing")
    @Transactional
    public ResponseEntity<?> removeListing(@PathVariable Long id) {
        Report rep = reportRepository.findById(id).orElse(null);
        if (rep == null) return ResponseEntity.notFound().build();
        Long listingId = rep.getListing().getId();
        reportRepository.deleteByListingId(listingId);
        listingRepository.deleteById(listingId);
        return ResponseEntity.ok(Map.of("removedListingId", listingId));
    }

    @PostMapping("/cleanup/run")
    public Map<String, Integer> runCleanupNow() {
        int released = cleanupScheduler.releaseExpiredReservations();
        int expired = cleanupScheduler.expireOldListings();
        return Map.of("released", released, "expired", expired);
    }
}
