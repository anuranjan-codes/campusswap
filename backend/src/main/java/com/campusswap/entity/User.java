package com.campusswap.entity;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(nullable = false, unique = true, length = 160)
    private String email;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Column(length = 60)
    private String department;

    @Column(name = "grad_year")
    private Integer gradYear;

    @Enumerated(EnumType.STRING)
    @Column(name = "verified_status", nullable = false, length = 20)
    private VerifiedStatus verifiedStatus = VerifiedStatus.PENDING;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Role role = Role.STUDENT;

    @Column(name = "admission_note", length = 255)
    private String admissionNote;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public enum VerifiedStatus { PENDING, VERIFIED, SUSPENDED }
    public enum Role { STUDENT, ADMIN }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPasswordHash() { return passwordHash; }
    public void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }

    public String getDepartment() { return department; }
    public void setDepartment(String department) { this.department = department; }

    public Integer getGradYear() { return gradYear; }
    public void setGradYear(Integer gradYear) { this.gradYear = gradYear; }

    public VerifiedStatus getVerifiedStatus() { return verifiedStatus; }
    public void setVerifiedStatus(VerifiedStatus verifiedStatus) { this.verifiedStatus = verifiedStatus; }

    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }

    public String getAdmissionNote() { return admissionNote; }
    public void setAdmissionNote(String admissionNote) { this.admissionNote = admissionNote; }

    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
