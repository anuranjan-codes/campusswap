package com.campusswap.repository;

import com.campusswap.entity.ChatThread;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ChatThreadRepository extends JpaRepository<ChatThread, Long> {
    Optional<ChatThread> findByListingIdAndBuyerId(Long listingId, Long buyerId);
    List<ChatThread> findByBuyerIdOrSellerIdOrderByCreatedAtDesc(Long buyerId, Long sellerId);
    List<ChatThread> findByListingId(Long listingId);
}
