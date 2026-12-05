package com.boutiquetravel.invoice;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;

/**
 * One row per financial year, incremented under a pessimistic lock so invoice
 * numbers are strictly sequential and gap-free before commit.
 */
@Entity
@Table(name = "invoice_sequence")
@Getter
@Setter
@NoArgsConstructor
public class InvoiceSequence {

    @Id
    @Column(name = "financial_year", length = 7)
    private String financialYear;

    @Column(nullable = false, length = 10)
    private String prefix = "INV";

    @Column(name = "next_number", nullable = false)
    private int nextNumber = 1;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    public InvoiceSequence(String financialYear, String prefix) {
        this.financialYear = financialYear;
        this.prefix = prefix;
    }
}
