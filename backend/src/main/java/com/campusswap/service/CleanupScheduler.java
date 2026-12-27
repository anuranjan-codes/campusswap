package com.campusswap.service;

import com.campusswap.entity.Listing;
import com.campusswap.repository.ListingRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
public class CleanupScheduler {

    private static final Logger log = LoggerFactory.getLogger(CleanupScheduler.class);
    private final ListingRepository listingRepository;

    public CleanupScheduler(ListingRepository listingRepository) {
        this.listingRepository = listingRepository;
    }

    // Runs every 5 minutes: releases 48-hr unfulfilled reservations and expires 30-day old listings
    @Scheduled(fixedRate = 300_000)
    @Transactional
    public void runAutoCleanup() {
        int released = releaseExpiredReservations();
        int expired = expireOldListings();
        if (released > 0 || expired > 0) {
            log.info("Auto-Cleanup complete: released {} reservations, expired {} listings", released, expired);
        }
    }

    @Transactional
    public int releaseExpiredReservations() {
        Instant cutoff = Instant.now().minus(48, ChronoUnit.HOURS);
        List<Listing> stale = listingRepository.findByStatusAndReservedAtBefore(Listing.Status.RESERVED, cutoff);
        for (Listing l : stale) {
            l.setStatus(Listing.Status.AVAILABLE);
            l.setReservedAt(null);
            l.setReservedById(null);
        }
        listingRepository.saveAll(stale);
        return stale.size();
    }

    @Transactional
    public int expireOldListings() {
        Instant cutoff = Instant.now().minus(30, ChronoUnit.DAYS);
        List<Listing> old = listingRepository.findByStatusAndCreatedAtBefore(Listing.Status.AVAILABLE, cutoff);
        for (Listing l : old) {
            l.setStatus(Listing.Status.EXPIRED);
        }
        listingRepository.saveAll(old);
        return old.size();
    }
}
