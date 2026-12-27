package com.campusswap.service;

import com.campusswap.entity.Listing;
import com.campusswap.repository.ListingRepository;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;

import java.util.*;

@Service
public class ListingService {

    private static final Map<String, List<String>> SYNONYM_MAP = Map.ofEntries(
            Map.entry("calci", List.of("calculator", "casio", "fx-991ex", "scientific calculator")),
            Map.entry("calc", List.of("calculator", "casio", "fx-991ex", "scientific calculator")),
            Map.entry("ed", List.of("engineering drawing", "drafter", "drawing kit", "mini drafter")),
            Map.entry("drafter", List.of("engineering drawing", "drawing kit")),
            Map.entry("m1", List.of("engineering maths 1", "mathematics 1", "maths")),
            Map.entry("m2", List.of("engineering maths 2", "mathematics 2", "maths")),
            Map.entry("dsa", List.of("data structures", "algorithms", "cs-301")),
            Map.entry("coat", List.of("lab coat", "apron", "workshop")),
            Map.entry("apron", List.of("lab coat", "workshop")),
            Map.entry("kettle", List.of("electric kettle", "hostel")),
            Map.entry("cycle", List.of("bicycle", "bike", "hostel"))
    );

    private final ListingRepository listingRepository;

    public ListingService(ListingRepository listingRepository) {
        this.listingRepository = listingRepository;
    }

    public Set<String> expandTerms(String rawQuery) {
        if (rawQuery == null || rawQuery.isBlank()) return Set.of();
        String[] tokens = rawQuery.trim().toLowerCase().split("\\s+");
        Set<String> expanded = new LinkedHashSet<>();
        for (String token : tokens) {
            expanded.add(token);
            List<String> syns = SYNONYM_MAP.get(token);
            if (syns != null) {
                expanded.addAll(syns);
            }
        }
        return expanded;
    }

    public List<Listing> searchListings(
            String q,
            String category,
            String semester,
            String branch,
            String hostelZone,
            Boolean freeOnly) {

        Set<String> terms = expandTerms(q);

        Specification<Listing> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            if (!terms.isEmpty()) {
                List<Predicate> termMatches = new ArrayList<>();
                for (String term : terms) {
                    String likePattern = "%" + term + "%";
                    termMatches.add(cb.like(cb.lower(root.get("title")), likePattern));
                    termMatches.add(cb.like(cb.lower(root.get("description")), likePattern));
                    termMatches.add(cb.like(cb.lower(root.get("category")), likePattern));
                    termMatches.add(cb.like(cb.lower(root.get("courseCode")), likePattern));
                    termMatches.add(cb.like(cb.lower(root.get("semester")), likePattern));
                    termMatches.add(cb.like(cb.lower(root.get("branch")), likePattern));
                }
                predicates.add(cb.or(termMatches.toArray(new Predicate[0])));
            }

            if (category != null && !category.isBlank() && !"All".equalsIgnoreCase(category)) {
                predicates.add(cb.equal(root.get("category"), category));
            }
            if (semester != null && !semester.isBlank() && !"All".equalsIgnoreCase(semester)) {
                predicates.add(cb.equal(root.get("semester"), semester));
            }
            if (branch != null && !branch.isBlank() && !"All branches".equalsIgnoreCase(branch)) {
                predicates.add(cb.or(
                        cb.equal(root.get("branch"), branch),
                        cb.equal(root.get("branch"), "All branches")
                ));
            }
            if (hostelZone != null && !hostelZone.isBlank() && !"All zones".equalsIgnoreCase(hostelZone)) {
                predicates.add(cb.equal(root.get("hostelZone"), hostelZone));
            }
            if (Boolean.TRUE.equals(freeOnly)) {
                predicates.add(cb.isTrue(root.get("free")));
            }

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return listingRepository.findAll(spec, Sort.by(Sort.Direction.DESC, "createdAt"));
    }
}
