package com.boutiquetravel.common.time;

import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;

class FinancialYearTest {

    @Test
    void resolvesIndianFinancialYear() {
        assertThat(FinancialYear.of(LocalDate.of(2026, 3, 31)).label()).isEqualTo("2025-26");
        assertThat(FinancialYear.of(LocalDate.of(2026, 4, 1)).label()).isEqualTo("2026-27");
        assertThat(FinancialYear.of(LocalDate.of(2027, 1, 15)).label()).isEqualTo("2026-27");
    }

    @Test
    void resolvesInstantInIndiaNotUtc() {
        // 18:29:59Z is 23:59:59 IST on 31 March
        assertThat(FinancialYear.of(Instant.parse("2026-03-31T18:29:59Z")).label()).isEqualTo("2025-26");
        // 18:30:00Z is 00:00 IST on 1 April
        assertThat(FinancialYear.of(Instant.parse("2026-03-31T18:30:00Z")).label()).isEqualTo("2026-27");
    }

    @Test
    void exposesStartAndEndDates() {
        FinancialYear fy = FinancialYear.of(LocalDate.of(2026, 6, 1));

        assertThat(fy.start()).isEqualTo(LocalDate.of(2026, 4, 1));
        assertThat(fy.end()).isEqualTo(LocalDate.of(2027, 3, 31));
    }

    @Test
    void formatsDocumentNumbersWithSixDigitSequence() {
        FinancialYear fy = FinancialYear.of(LocalDate.of(2026, 6, 1));

        assertThat(fy.documentNumber("INV", 42)).isEqualTo("INV/2026-27/000042");
    }
}
