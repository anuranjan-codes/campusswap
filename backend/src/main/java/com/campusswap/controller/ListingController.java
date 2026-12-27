package com.campusswap.controller;

import com.campusswap.dto.ApiDtos.ListingDto;
import com.campusswap.dto.ApiDtos.ReportDto;
import com.campusswap.entity.ChatThread;
import com.campusswap.entity.Listing;
import com.campusswap.entity.ListingImage;
import com.campusswap.entity.Report;
import com.campusswap.entity.User;
import com.campusswap.repository.ChatMessageRepository;
import com.campusswap.repository.ChatThreadRepository;
import com.campusswap.repository.ListingRepository;
import com.campusswap.repository.ReportRepository;
import com.campusswap.service.ListingService;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/listings")
public class ListingController {

    private final ListingService listingService;
    private final ListingRepository listingRepository;
    private final ReportRepository reportRepository;
    private final ChatThreadRepository chatThreadRepository;
    private final ChatMessageRepository chatMessageRepository;

    public ListingController(
            ListingService listingService,
            ListingRepository listingRepository,
            ReportRepository reportRepository,
            ChatThreadRepository chatThreadRepository,
            ChatMessageRepository chatMessageRepository) {
        this.listingService = listingService;
        this.listingRepository = listingRepository;
        this.reportRepository = reportRepository;
        this.chatThreadRepository = chatThreadRepository;
        this.chatMessageRepository = chatMessageRepository;
    }

    public record SaveListingRequest(
            @NotBlank String title,
            String description,
            BigDecimal price,
            boolean isFree,
            boolean isNegotiable,
            String mode,
            @NotBlank String category,
            String semester,
            String branch,
            String courseCode,
            String hostelZone,
            String conditionTag,
            String imageUrl,
            List<String> imageUrls
    ) {}

    public record ReportPayload(@NotBlank String reason) {}

    @GetMapping
    public List<ListingDto> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String semester,
            @RequestParam(required = false) String branch,
            @RequestParam(required = false) String hostelZone,
            @RequestParam(required = false) Boolean freeOnly) {
        return listingService.searchListings(q, category, semester, branch, hostelZone, freeOnly)
                .stream()
                .map(ListingDto::from)
                .toList();
    }

    @GetMapping("/mine")
    public Map<String, List<ListingDto>> myListings(@AuthenticationPrincipal User user) {
        List<ListingDto> posted = listingRepository.findBySellerIdOrderByCreatedAtDesc(user.getId())
                .stream().map(ListingDto::from).toList();
        List<ListingDto> reserved = listingRepository.findByReservedByIdOrderByReservedAtDesc(user.getId())
                .stream().map(ListingDto::from).toList();
        return Map.of("posted", posted, "reserved", reserved);
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getOne(@PathVariable Long id) {
        return listingRepository.findById(id)
                .<ResponseEntity<?>>map(l -> ResponseEntity.ok(ListingDto.from(l)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> create(
            @AuthenticationPrincipal User user,
            @RequestBody SaveListingRequest req) {
        Listing listing = new Listing();
        listing.setSeller(user);
        applyFields(listing, req);
        listing.setStatus(Listing.Status.AVAILABLE);

        List<String> urls = resolveImageUrls(req);
        for (String u : urls) {
            listing.getImages().add(new ListingImage(listing, u));
        }

        Listing saved = listingRepository.save(listing);
        return ResponseEntity.status(HttpStatus.CREATED).body(ListingDto.from(saved));
    }

    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<?> update(
            @PathVariable Long id,
            @AuthenticationPrincipal User user,
            @RequestBody SaveListingRequest req) {
        Listing listing = listingRepository.findById(id).orElse(null);
        if (listing == null) return ResponseEntity.notFound().build();
        if (!listing.getSeller().getId().equals(user.getId()) && user.getRole() != User.Role.ADMIN) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "You can only edit your own listings."));
        }
        applyFields(listing, req);
        if ((req.imageUrls() != null && !req.imageUrls().isEmpty()) || (req.imageUrl() != null && !req.imageUrl().isBlank())) {
            listing.getImages().clear();
            for (String u : resolveImageUrls(req)) {
                listing.getImages().add(new ListingImage(listing, u));
            }
        }
        return ResponseEntity.ok(ListingDto.from(listingRepository.save(listing)));
    }

    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<?> delete(@PathVariable Long id, @AuthenticationPrincipal User user) {
        Listing listing = listingRepository.findById(id).orElse(null);
        if (listing == null) return ResponseEntity.notFound().build();
        if (!listing.getSeller().getId().equals(user.getId()) && user.getRole() != User.Role.ADMIN) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "You can only delete your own listings."));
        }

        reportRepository.deleteByListingId(id);
        List<ChatThread> threads = chatThreadRepository.findByListingId(id);
        for (ChatThread t : threads) {
            chatMessageRepository.deleteAll(chatMessageRepository.findByThreadIdOrderBySentAtAsc(t.getId()));
        }
        chatThreadRepository.deleteAll(threads);
        listingRepository.delete(listing);
        return ResponseEntity.ok(Map.of("deletedId", id));
    }

    @PostMapping("/{id}/reserve")
    public ResponseEntity<?> reserve(@PathVariable Long id, @AuthenticationPrincipal User user) {
        Listing listing = listingRepository.findById(id).orElse(null);
        if (listing == null) return ResponseEntity.notFound().build();
        if (listing.getSeller().getId().equals(user.getId())) {
            return ResponseEntity.badRequest().body(Map.of("error", "You cannot reserve your own listing."));
        }
        if (listing.getStatus() != Listing.Status.AVAILABLE) {
            return ResponseEntity.badRequest().body(Map.of("error", "Listing is not available."));
        }
        listing.setStatus(Listing.Status.RESERVED);
        listing.setReservedAt(Instant.now());
        listing.setReservedById(user.getId());
        return ResponseEntity.ok(ListingDto.from(listingRepository.save(listing)));
    }

    @PostMapping("/{id}/release")
    public ResponseEntity<?> release(@PathVariable Long id, @AuthenticationPrincipal User user) {
        Listing listing = listingRepository.findById(id).orElse(null);
        if (listing == null) return ResponseEntity.notFound().build();

        boolean isSeller = listing.getSeller().getId().equals(user.getId());
        boolean isReserver = user.getId().equals(listing.getReservedById());
        boolean isAdmin = user.getRole() == User.Role.ADMIN;
        if (!isSeller && !isReserver && !isAdmin) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", "Only the buyer who reserved this item or the seller can cancel the reservation."));
        }

        listing.setStatus(Listing.Status.AVAILABLE);
        listing.setReservedAt(null);
        listing.setReservedById(null);
        return ResponseEntity.ok(ListingDto.from(listingRepository.save(listing)));
    }

    @PostMapping("/{id}/sold")
    public ResponseEntity<?> markSold(@PathVariable Long id, @AuthenticationPrincipal User user) {
        Listing listing = listingRepository.findById(id).orElse(null);
        if (listing == null) return ResponseEntity.notFound().build();
        if (!listing.getSeller().getId().equals(user.getId()) && user.getRole() != User.Role.ADMIN) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Only the seller can mark sold."));
        }
        listing.setStatus(Listing.Status.SOLD);
        return ResponseEntity.ok(ListingDto.from(listingRepository.save(listing)));
    }

    @PostMapping("/{id}/report")
    public ResponseEntity<?> report(
            @PathVariable Long id,
            @AuthenticationPrincipal User user,
            @RequestBody ReportPayload payload) {
        Listing listing = listingRepository.findById(id).orElse(null);
        if (listing == null) return ResponseEntity.notFound().build();
        Report rep = new Report();
        rep.setListing(listing);
        rep.setReporter(user);
        rep.setReason(payload.reason().trim());
        rep.setStatus(Report.Status.OPEN);
        return ResponseEntity.status(HttpStatus.CREATED).body(ReportDto.from(reportRepository.save(rep)));
    }

    private void applyFields(Listing listing, SaveListingRequest req) {
        listing.setTitle(req.title().trim());
        listing.setDescription(req.description() != null && !req.description().isBlank()
                ? req.description().trim()
                : "Clean condition, ready for campus handoff.");
        boolean free = req.isFree() || "Giveaway".equalsIgnoreCase(req.mode())
                || (req.price() != null && req.price().compareTo(BigDecimal.ZERO) == 0);
        listing.setFree(free);
        listing.setPrice(free ? BigDecimal.ZERO : (req.price() != null ? req.price() : BigDecimal.ZERO));
        listing.setNegotiable(!free && req.isNegotiable());
        listing.setMode(req.mode() != null ? req.mode() : "Sell");
        listing.setCategory(req.category());
        listing.setSemester(req.semester() != null ? req.semester() : "All");
        listing.setBranch(req.branch() != null ? req.branch() : "All branches");
        listing.setCourseCode(req.courseCode() != null && !req.courseCode().isBlank()
                ? req.courseCode().trim().toUpperCase() : "GEN");
        listing.setHostelZone(req.hostelZone() != null ? req.hostelZone() : "Hostel C");
        listing.setConditionTag(req.conditionTag() != null ? req.conditionTag() : "Good");
    }

    private List<String> resolveImageUrls(SaveListingRequest req) {
        if (req.imageUrls() != null && !req.imageUrls().isEmpty()) {
            return req.imageUrls().stream().filter(u -> u != null && !u.isBlank()).limit(4).toList();
        }
        if (req.imageUrl() != null && !req.imageUrl().isBlank()) {
            return List.of(req.imageUrl().trim());
        }
        return List.of("https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=600&q=80");
    }
}
