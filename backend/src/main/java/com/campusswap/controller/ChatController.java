package com.campusswap.controller;

import com.campusswap.dto.ApiDtos.ChatMessageDto;
import com.campusswap.dto.ApiDtos.ChatThreadDto;
import com.campusswap.entity.ChatMessage;
import com.campusswap.entity.ChatThread;
import com.campusswap.entity.Listing;
import com.campusswap.entity.User;
import com.campusswap.repository.ChatMessageRepository;
import com.campusswap.repository.ChatThreadRepository;
import com.campusswap.repository.ListingRepository;
import com.campusswap.repository.UserRepository;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
public class ChatController {

    private final ChatThreadRepository threadRepository;
    private final ChatMessageRepository messageRepository;
    private final ListingRepository listingRepository;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public ChatController(
            ChatThreadRepository threadRepository,
            ChatMessageRepository messageRepository,
            ListingRepository listingRepository,
            UserRepository userRepository,
            SimpMessagingTemplate messagingTemplate) {
        this.threadRepository = threadRepository;
        this.messageRepository = messageRepository;
        this.listingRepository = listingRepository;
        this.userRepository = userRepository;
        this.messagingTemplate = messagingTemplate;
    }

    public record SendMessagePayload(@NotBlank String text, Long senderId) {}
    public record OpenChatPayload(String initialMessage) {}
    public record UpdateMeetupPayload(@NotBlank String meetupSpot) {}

    private ChatThreadDto toDto(ChatThread t) {
        List<ChatMessageDto> msgs = messageRepository.findByThreadIdOrderBySentAtAsc(t.getId())
                .stream()
                .map(m -> new ChatMessageDto(
                        m.getId(),
                        t.getId(),
                        m.getSender().getId(),
                        m.getSender().getName(),
                        m.getMessage(),
                        m.getSentAt()
                ))
                .toList();

        return new ChatThreadDto(
                t.getId(),
                t.getListing().getId(),
                t.getListing().getTitle(),
                t.getListing().getStatus().name(),
                t.getListing().getPrice(),
                t.getListing().isFree(),
                t.getBuyer().getId(),
                t.getBuyer().getName(),
                t.getSeller().getId(),
                t.getSeller().getName(),
                t.getMeetupSpot(),
                msgs
        );
    }

    @GetMapping("/api/chats")
    public List<ChatThreadDto> myChats(@AuthenticationPrincipal User user) {
        return threadRepository.findByBuyerIdOrSellerIdOrderByCreatedAtDesc(user.getId(), user.getId())
                .stream()
                .map(this::toDto)
                .toList();
    }

    @PostMapping("/api/chats/open/{listingId}")
    public ResponseEntity<?> openThread(
            @PathVariable Long listingId,
            @AuthenticationPrincipal User buyer,
            @RequestBody(required = false) OpenChatPayload payload) {
        Listing listing = listingRepository.findById(listingId).orElse(null);
        if (listing == null) return ResponseEntity.notFound().build();
        if (listing.getSeller().getId().equals(buyer.getId())) {
            return ResponseEntity.badRequest().body(Map.of("error", "You cannot start a buyer chat on your own listing."));
        }

        ChatThread thread = threadRepository.findByListingIdAndBuyerId(listingId, buyer.getId())
                .orElseGet(() -> {
                    ChatThread created = new ChatThread();
                    created.setListing(listing);
                    created.setBuyer(buyer);
                    created.setSeller(listing.getSeller());
                    created.setMeetupSpot("Central Library • 5:00 PM");
                    ChatThread saved = threadRepository.save(created);

                    ChatMessage firstMsg = new ChatMessage();
                    firstMsg.setThread(saved);
                    firstMsg.setSender(buyer);
                    String text = (payload != null && payload.initialMessage() != null && !payload.initialMessage().isBlank())
                            ? payload.initialMessage().trim()
                            : "Hi " + listing.getSeller().getName() + ", is \"" + listing.getTitle() + "\" still available?";
                    firstMsg.setMessage(text);
                    messageRepository.save(firstMsg);
                    return saved;
                });

        if (payload != null && payload.initialMessage() != null && !payload.initialMessage().isBlank()) {
            List<ChatMessage> existingMsgs = messageRepository.findByThreadIdOrderBySentAtAsc(thread.getId());
            String msgText = payload.initialMessage().trim();
            boolean alreadyLast = !existingMsgs.isEmpty()
                    && existingMsgs.get(existingMsgs.size() - 1).getMessage().equals(msgText);
            if (!alreadyLast) {
                ChatMessage offerMsg = new ChatMessage();
                offerMsg.setThread(thread);
                offerMsg.setSender(buyer);
                offerMsg.setMessage(msgText);
                messageRepository.save(offerMsg);
            }
        }

        return ResponseEntity.ok(toDto(thread));
    }

    @PatchMapping("/api/chats/{threadId}/meetup")
    public ResponseEntity<?> updateMeetup(
            @PathVariable Long threadId,
            @RequestBody UpdateMeetupPayload payload) {
        ChatThread thread = threadRepository.findById(threadId).orElse(null);
        if (thread == null) return ResponseEntity.notFound().build();
        thread.setMeetupSpot(payload.meetupSpot().trim());
        return ResponseEntity.ok(toDto(threadRepository.save(thread)));
    }

    @PostMapping("/api/chats/{threadId}/messages")
    public ResponseEntity<?> postMessage(
            @PathVariable Long threadId,
            @AuthenticationPrincipal User sender,
            @RequestBody SendMessagePayload payload) {
        ChatThread thread = threadRepository.findById(threadId).orElse(null);
        if (thread == null) return ResponseEntity.notFound().build();

        ChatMessage msg = new ChatMessage();
        msg.setThread(thread);
        msg.setSender(sender);
        msg.setMessage(payload.text().trim());
        ChatMessage saved = messageRepository.save(msg);

        ChatMessageDto dto = new ChatMessageDto(
                saved.getId(),
                thread.getId(),
                sender.getId(),
                sender.getName(),
                saved.getMessage(),
                saved.getSentAt()
        );
        messagingTemplate.convertAndSend("/topic/chats/" + threadId, dto);
        return ResponseEntity.ok(dto);
    }

    @MessageMapping("/chat/{threadId}")
    public void handleStompMessage(
            @DestinationVariable Long threadId,
            SendMessagePayload payload) {
        ChatThread thread = threadRepository.findById(threadId).orElse(null);
        User sender = payload.senderId() != null ? userRepository.findById(payload.senderId()).orElse(null) : null;
        if (thread == null || sender == null || payload.text() == null || payload.text().isBlank()) {
            return;
        }

        ChatMessage msg = new ChatMessage();
        msg.setThread(thread);
        msg.setSender(sender);
        msg.setMessage(payload.text().trim());
        ChatMessage saved = messageRepository.save(msg);

        ChatMessageDto dto = new ChatMessageDto(
                saved.getId(),
                thread.getId(),
                sender.getId(),
                sender.getName(),
                saved.getMessage(),
                saved.getSentAt()
        );
        messagingTemplate.convertAndSend("/topic/chats/" + threadId, dto);
    }
}
