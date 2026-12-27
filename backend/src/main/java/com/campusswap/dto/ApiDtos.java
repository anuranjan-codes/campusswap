package com.campusswap.dto;

import com.campusswap.entity.ItemRequest;
import com.campusswap.entity.Listing;
import com.campusswap.entity.ListingImage;
import com.campusswap.entity.Report;
import com.campusswap.entity.User;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public class ApiDtos {

    public record UserDto(
            Long id,
            String name,
            String email,
            String department,
            Integer gradYear,
            String verifiedStatus,
            String role,
            String admissionNote
    ) {
        public static UserDto from(User u) {
            return new UserDto(
                    u.getId(),
                    u.getName(),
                    u.getEmail(),
                    u.getDepartment(),
                    u.getGradYear(),
                    u.getVerifiedStatus().name(),
                    u.getRole().name(),
                    u.getAdmissionNote()
            );
        }
    }

    public record ListingDto(
            Long id,
            Long sellerId,
            String sellerName,
            String sellerBranch,
            String title,
            String description,
            BigDecimal price,
            boolean isFree,
            boolean isNegotiable,
            String mode,
            String category,
            String semester,
            String branch,
            String courseCode,
            String hostelZone,
            String conditionTag,
            String status,
            Instant reservedAt,
            Long reservedBy,
            Instant createdAt,
            String imageUrl,
            List<String> imageUrls
    ) {
        public static ListingDto from(Listing l) {
            List<String> urls = l.getImages().stream().map(ListingImage::getImageUrl).toList();
            String primary = urls.isEmpty()
                    ? "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=600&q=80"
                    : urls.get(0);
            String branchText = (l.getSeller().getDepartment() != null ? l.getSeller().getDepartment() : "OIST")
                    + (l.getSeller().getGradYear() != null ? " • Class of " + l.getSeller().getGradYear() : "");
            return new ListingDto(
                    l.getId(),
                    l.getSeller().getId(),
                    l.getSeller().getName(),
                    branchText,
                    l.getTitle(),
                    l.getDescription(),
                    l.getPrice(),
                    l.isFree(),
                    l.isNegotiable(),
                    l.getMode(),
                    l.getCategory(),
                    l.getSemester(),
                    l.getBranch(),
                    l.getCourseCode(),
                    l.getHostelZone(),
                    l.getConditionTag(),
                    l.getStatus().name(),
                    l.getReservedAt(),
                    l.getReservedById(),
                    l.getCreatedAt(),
                    primary,
                    urls.isEmpty() ? List.of(primary) : urls
            );
        }
    }

    public record ItemRequestDto(
            Long id,
            Long requesterId,
            String requesterName,
            String title,
            String category,
            String semester,
            BigDecimal maxBudget,
            String status,
            Instant createdAt
    ) {
        public static ItemRequestDto from(ItemRequest r) {
            return new ItemRequestDto(
                    r.getId(),
                    r.getRequester().getId(),
                    r.getRequester().getName() + " (" + (r.getRequester().getDepartment() != null ? r.getRequester().getDepartment() : "Student") + ")",
                    r.getTitle(),
                    r.getCategory(),
                    r.getSemester(),
                    r.getMaxBudget(),
                    r.getStatus().name(),
                    r.getCreatedAt()
            );
        }
    }

    public record ChatMessageDto(
            Long id,
            Long threadId,
            Long senderId,
            String senderName,
            String text,
            Instant sentAt
    ) {}

    public record ChatThreadDto(
            Long id,
            Long listingId,
            String listingTitle,
            String listingStatus,
            BigDecimal listingPrice,
            boolean listingFree,
            Long buyerId,
            String buyerName,
            Long sellerId,
            String sellerName,
            String meetupSpot,
            List<ChatMessageDto> messages
    ) {}

    public record ReportDto(
            Long id,
            String reporterName,
            Long listingId,
            String listingTitle,
            Long sellerId,
            String sellerName,
            String reason,
            String status
    ) {
        public static ReportDto from(Report r) {
            return new ReportDto(
                    r.getId(),
                    r.getReporter().getName(),
                    r.getListing().getId(),
                    r.getListing().getTitle(),
                    r.getListing().getSeller().getId(),
                    r.getListing().getSeller().getName(),
                    r.getReason(),
                    r.getStatus().name()
            );
        }
    }
}
