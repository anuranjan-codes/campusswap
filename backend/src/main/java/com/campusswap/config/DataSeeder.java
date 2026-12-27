package com.campusswap.config;

import com.campusswap.entity.*;
import com.campusswap.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Component
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final ListingRepository listingRepository;
    private final ItemRequestRepository requestRepository;
    private final ChatThreadRepository chatThreadRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final ReportRepository reportRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(
            UserRepository userRepository,
            ListingRepository listingRepository,
            ItemRequestRepository requestRepository,
            ChatThreadRepository chatThreadRepository,
            ChatMessageRepository chatMessageRepository,
            ReportRepository reportRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.listingRepository = listingRepository;
        this.requestRepository = requestRepository;
        this.chatThreadRepository = chatThreadRepository;
        this.chatMessageRepository = chatMessageRepository;
        this.reportRepository = reportRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (userRepository.count() > 0) {
            return;
        }

        User anuranjan = new User();
        anuranjan.setName("Anuranjan Gupta");
        anuranjan.setEmail("anuranjan@oist.ac.in");
        anuranjan.setPasswordHash(passwordEncoder.encode("Student@123"));
        anuranjan.setDepartment("CSE");
        anuranjan.setGradYear(2027);
        anuranjan.setVerifiedStatus(User.VerifiedStatus.VERIFIED);
        anuranjan.setRole(User.Role.STUDENT);

        User abhay = new User();
        abhay.setName("Abhay Kumar");
        abhay.setEmail("abhay@oist.ac.in");
        abhay.setPasswordHash(passwordEncoder.encode("Student@123"));
        abhay.setDepartment("CSE");
        abhay.setGradYear(2026);
        abhay.setVerifiedStatus(User.VerifiedStatus.VERIFIED);
        abhay.setRole(User.Role.STUDENT);

        User adarsh = new User();
        adarsh.setName("Adarsh Dwivedi");
        adarsh.setEmail("adarsh@pending.oist.ac.in");
        adarsh.setPasswordHash(passwordEncoder.encode("Student@123"));
        adarsh.setDepartment("ECE");
        adarsh.setGradYear(2028);
        adarsh.setVerifiedStatus(User.VerifiedStatus.PENDING);
        adarsh.setRole(User.Role.STUDENT);
        adarsh.setAdmissionNote("OIST_2026_Admission_Letter.pdf");

        User admin = new User();
        admin.setName("Prof. Adil Hashmi");
        admin.setEmail("admin@oist.ac.in");
        admin.setPasswordHash(passwordEncoder.encode("Admin@123"));
        admin.setDepartment("CSE");
        admin.setGradYear(2025);
        admin.setVerifiedStatus(User.VerifiedStatus.VERIFIED);
        admin.setRole(User.Role.ADMIN);

        userRepository.saveAll(List.of(anuranjan, abhay, adarsh, admin));

        Listing calci = createListing(abhay, "Casio fx-991EX Scientific Calculator",
                "Original Casio ClassWiz scientific calculator. Crisp display, solar + battery working, zero scratches.",
                new BigDecimal("550"), false, true, "Sell", "Calculators", "Sem 1", "All branches", "BT-101",
                "Hostel B", "Good", Listing.Status.AVAILABLE, null, null,
                "https://images.unsplash.com/photo-1587145820266-a5951ee6f620?auto=format&fit=crop&w=600&q=80");

        Listing edKit = createListing(abhay, "Engineering Drawing Kit (Mini Drafter + Clips)",
                "Complete ED kit with mini drafter, set squares, and sheet holder. Giving away free to any first-year student.",
                BigDecimal.ZERO, true, false, "Giveaway", "Hostel Items", "Sem 1", "All branches", "BT-105",
                "Hostel C", "Good", Listing.Status.AVAILABLE, null, null,
                "https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?auto=format&fit=crop&w=600&q=80");

        Listing m1Book = createListing(anuranjan, "Engineering Maths 1 (M1) + Handwritten Notes",
                "B.S. Grewal / M1 textbook with solved previous-year RGPV question papers and unit-wise notes inside.",
                new BigDecimal("120"), false, false, "Sell", "Textbooks", "Sem 2", "CSE", "BT-202",
                "Day Scholar", "Like New", Listing.Status.AVAILABLE, null, null,
                "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=600&q=80");

        Listing labCoat = createListing(abhay, "White Chemistry & Workshop Lab Coat (Size M)",
                "Clean cotton lab coat used only for 1 semester. No stains, freshly washed. Can also lend for exam week.",
                new BigDecimal("150"), false, true, "Lend / Sell", "Lab Coats", "Sem 1", "All branches", "BT-103",
                "Hostel A", "Like New", Listing.Status.AVAILABLE, null, null,
                "https://images.unsplash.com/photo-1581093458791-9f3c3900df4b?auto=format&fit=crop&w=600&q=80");

        Listing dsaBook = createListing(anuranjan, "Data Structures & Algorithms (CS-301) Textbook",
                "Clean copy with highlighted important exam topics. Great for 3rd semester CSE/IT students.",
                new BigDecimal("240"), false, true, "Sell", "Textbooks", "Sem 3", "CSE", "CS-301",
                "Day Scholar", "Good", Listing.Status.AVAILABLE, null, null,
                "https://images.unsplash.com/photo-1532012197267-da84d127e765?auto=format&fit=crop&w=600&q=80");

        Listing kettle = createListing(abhay, "1.5L Stainless Steel Electric Kettle",
                "Works perfectly for late-night exam coffee & maggi in hostel. Moving out of Hostel C next week.",
                new BigDecimal("350"), false, false, "Sell", "Hostel Items", "All", "All branches", "HOSTEL",
                "Hostel C", "Good", Listing.Status.RESERVED, Instant.now().minus(5, ChronoUnit.HOURS), anuranjan.getId(),
                "https://images.unsplash.com/photo-1594212699903-ec8a3eca50f5?auto=format&fit=crop&w=600&q=80");

        listingRepository.saveAll(List.of(calci, edKit, m1Book, labCoat, dsaBook, kettle));

        ItemRequest req1 = new ItemRequest();
        req1.setRequester(adarsh);
        req1.setTitle("Need Scientific Calculator (fx-991EX or 991MS)");
        req1.setCategory("Calculators");
        req1.setSemester("Sem 1");
        req1.setMaxBudget(new BigDecimal("600"));

        ItemRequest req2 = new ItemRequest();
        req2.setRequester(anuranjan);
        req2.setTitle("Looking for DBMS & OS Semester 4 Notes / Books");
        req2.setCategory("Textbooks");
        req2.setSemester("Sem 4");
        req2.setMaxBudget(new BigDecimal("250"));
        requestRepository.saveAll(List.of(req1, req2));

        ChatThread thread = new ChatThread();
        thread.setListing(calci);
        thread.setBuyer(anuranjan);
        thread.setSeller(abhay);
        thread.setMeetupSpot("Central Library • 5:00 PM");
        chatThreadRepository.save(thread);

        ChatMessage m1 = new ChatMessage();
        m1.setThread(thread);
        m1.setSender(anuranjan);
        m1.setMessage("Hi! Is the Casio fx-991EX still available?");

        ChatMessage m2 = new ChatMessage();
        m2.setThread(thread);
        m2.setSender(abhay);
        m2.setMessage("Yes! Battery & solar both work great.");

        ChatMessage m3 = new ChatMessage();
        m3.setThread(thread);
        m3.setSender(anuranjan);
        m3.setMessage("Can you do ₹500? Can meet at Library 5 PM.");
        chatMessageRepository.saveAll(List.of(m1, m2, m3));

        Report rep = new Report();
        rep.setReporter(anuranjan);
        rep.setListing(kettle);
        rep.setReason("Checking if seller is still in Hostel C");
        rep.setStatus(Report.Status.OPEN);
        reportRepository.save(rep);
    }

    private Listing createListing(
            User seller, String title, String description, BigDecimal price,
            boolean isFree, boolean isNegotiable, String mode, String category,
            String semester, String branch, String courseCode, String hostelZone,
            String conditionTag, Listing.Status status, Instant reservedAt, Long reservedById,
            String imageUrl) {
        Listing l = new Listing();
        l.setSeller(seller);
        l.setTitle(title);
        l.setDescription(description);
        l.setPrice(price);
        l.setFree(isFree);
        l.setNegotiable(isNegotiable);
        l.setMode(mode);
        l.setCategory(category);
        l.setSemester(semester);
        l.setBranch(branch);
        l.setCourseCode(courseCode);
        l.setHostelZone(hostelZone);
        l.setConditionTag(conditionTag);
        l.setStatus(status);
        l.setReservedAt(reservedAt);
        l.setReservedById(reservedById);
        l.getImages().add(new ListingImage(l, imageUrl));
        return l;
    }
}
