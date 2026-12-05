package com.boutiquetravel.common.time;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

/**
 * Indian financial year (1 April - 31 March). Documents are numbered per FY,
 * resolved in Asia/Kolkata regardless of server timezone.
 */
public record FinancialYear(String label, LocalDate start, LocalDate end) {

    public static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");

    public static FinancialYear of(LocalDate date) {
        int startYear = date.getMonthValue() >= 4 ? date.getYear() : date.getYear() - 1;
        return new FinancialYear(
                "%d-%02d".formatted(startYear, (startYear + 1) % 100),
                LocalDate.of(startYear, 4, 1),
                LocalDate.of(startYear + 1, 3, 31));
    }

    public static FinancialYear of(Instant instant) {
        return of(LocalDate.ofInstant(instant, INDIA));
    }

    public static FinancialYear current() {
        return of(Instant.now());
    }

    /** e.g. documentNumber("INV", 123) -> INV/2026-27/000123 */
    public String documentNumber(String prefix, long sequence) {
        if (sequence < 1) {
            throw new IllegalArgumentException("sequence must be positive");
        }
        return "%s/%s/%06d".formatted(prefix, label, sequence);
    }
}
