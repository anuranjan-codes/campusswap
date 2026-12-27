package com.campusswap.controller;

import com.campusswap.dto.ApiDtos.ItemRequestDto;
import com.campusswap.entity.ItemRequest;
import com.campusswap.entity.User;
import com.campusswap.repository.ItemRequestRepository;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/requests")
public class RequestController {

    private final ItemRequestRepository requestRepository;

    public RequestController(ItemRequestRepository requestRepository) {
        this.requestRepository = requestRepository;
    }

    public record CreateItemRequestPayload(
            @NotBlank String title,
            @NotBlank String category,
            String semester,
            BigDecimal maxBudget
    ) {}

    @GetMapping
    public List<ItemRequestDto> list() {
        return requestRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(ItemRequestDto::from)
                .toList();
    }

    @PostMapping
    public ResponseEntity<ItemRequestDto> create(
            @AuthenticationPrincipal User user,
            @RequestBody CreateItemRequestPayload payload) {
        ItemRequest req = new ItemRequest();
        req.setRequester(user);
        req.setTitle(payload.title().trim());
        req.setCategory(payload.category());
        req.setSemester(payload.semester() != null ? payload.semester() : "Sem 1");
        req.setMaxBudget(payload.maxBudget() != null ? payload.maxBudget() : BigDecimal.ZERO);
        req.setStatus(ItemRequest.Status.OPEN);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ItemRequestDto.from(requestRepository.save(req)));
    }

    @PostMapping("/{id}/fulfill")
    public ResponseEntity<ItemRequestDto> fulfill(@PathVariable Long id) {
        ItemRequest req = requestRepository.findById(id).orElse(null);
        if (req == null) return ResponseEntity.notFound().build();
        req.setStatus(ItemRequest.Status.FULFILLED);
        return ResponseEntity.ok(ItemRequestDto.from(requestRepository.save(req)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id, @AuthenticationPrincipal User user) {
        ItemRequest req = requestRepository.findById(id).orElse(null);
        if (req == null) return ResponseEntity.notFound().build();
        if (!req.getRequester().getId().equals(user.getId()) && user.getRole() != User.Role.ADMIN) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("error", "Only the requester can delete this."));
        }
        requestRepository.delete(req);
        return ResponseEntity.ok(Map.of("deletedId", id));
    }
}
