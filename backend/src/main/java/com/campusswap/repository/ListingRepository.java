package com.campusswap.repository;

import com.campusswap.entity.Listing;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import java.time.Instant;
import java.util.List;

public interface ListingRepository extends JpaRepository<Listing, Long>, JpaSpecificationExecutor<Listing> {
    List<Listing> findByStatusAndReservedAtBefore(Listing.Status status, Instant cutoff);
    List<Listing> findByStatusAndCreatedAtBefore(Listing.Status status, Instant cutoff);
    List<Listing> findBySellerIdOrderByCreatedAtDesc(Long sellerId);
    List<Listing> findByReservedByIdOrderByReservedAtDesc(Long reservedById);
}
