package com.boutiquetravel.catalog;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.util.stream.Stream;

/**
 * The selling entity, always row id = 1. Snapshotted onto every invoice.
 */
@Entity
@Table(name = "seller_profile")
@Getter
@Setter
@NoArgsConstructor
public class SellerProfile {

    public static final long SINGLETON_ID = 1L;

    @Id
    private Long id;

    @Column(name = "legal_name", nullable = false, length = 200)
    private String legalName;

    @Column(name = "trade_name", length = 200)
    private String tradeName;

    @Column(nullable = false, length = 15)
    private String gstin;

    @Column(name = "address_line1", nullable = false, length = 200)
    private String addressLine1;

    @Column(name = "address_line2", length = 200)
    private String addressLine2;

    @Column(nullable = false, length = 100)
    private String city;

    @Column(name = "state_code", nullable = false, length = 2)
    private String stateCode;

    @Column(name = "postal_code", nullable = false, length = 10)
    private String postalCode;

    @Column(nullable = false, length = 2)
    private String country = "IN";

    @Column(length = 320)
    private String email;

    @Column(length = 30)
    private String phone;

    @Column(length = 1000)
    private String terms;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public String fullAddress() {
        return Stream.of(addressLine1, addressLine2, city,
                        stateCode + " " + postalCode, country)
                .filter(part -> part != null && !part.isBlank())
                .reduce((left, right) -> left + ", " + right)
                .orElse("");
    }
}
