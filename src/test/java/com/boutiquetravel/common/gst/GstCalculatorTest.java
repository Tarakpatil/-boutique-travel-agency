package com.boutiquetravel.common.gst;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class GstCalculatorTest {

    @Test
    void splitsIntraStateSupplyIntoCgstAndSgst() {
        GstBreakup gst = GstCalculator.compute(new BigDecimal("42500.00"), 2, new BigDecimal("5.00"), true);

        assertThat(gst.taxableValue()).isEqualByComparingTo("85000.00");
        assertThat(gst.cgst()).isEqualByComparingTo("2125.00");
        assertThat(gst.sgst()).isEqualByComparingTo("2125.00");
        assertThat(gst.igst()).isEqualByComparingTo("0.00");
        assertThat(gst.totalTax()).isEqualByComparingTo("4250.00");
        assertThat(gst.lineTotal()).isEqualByComparingTo("89250.00");
        assertThat(gst.intraState()).isTrue();
    }

    @Test
    void chargesIgstForInterStateSupply() {
        GstBreakup gst = GstCalculator.compute(new BigDecimal("20000.00"), 2, new BigDecimal("5.00"), false);

        assertThat(gst.cgst()).isEqualByComparingTo("0.00");
        assertThat(gst.sgst()).isEqualByComparingTo("0.00");
        assertThat(gst.igst()).isEqualByComparingTo("2000.00");
        assertThat(gst.lineTotal()).isEqualByComparingTo("42000.00");
        assertThat(gst.intraState()).isFalse();
    }

    @Test
    void supportsTheEighteenPercentWithItcRate() {
        GstBreakup gst = GstCalculator.compute(new BigDecimal("10000.00"), 1, new BigDecimal("18.00"), true);

        assertThat(gst.cgst()).isEqualByComparingTo("900.00");
        assertThat(gst.sgst()).isEqualByComparingTo("900.00");
        assertThat(gst.lineTotal()).isEqualByComparingTo("11800.00");
    }

    @Test
    void handlesZeroRate() {
        GstBreakup gst = GstCalculator.compute(new BigDecimal("5000.00"), 3, BigDecimal.ZERO, false);

        assertThat(gst.totalTax()).isEqualByComparingTo("0.00");
        assertThat(gst.lineTotal()).isEqualByComparingTo("15000.00");
    }

    @Test
    void roundsEachTaxComponentHalfUp() {
        // 10.01 * 5% = 0.5005 total; each half is 0.25025 -> 0.25
        GstBreakup gst = GstCalculator.compute(new BigDecimal("10.01"), 1, new BigDecimal("5.00"), true);

        assertThat(gst.cgst()).isEqualByComparingTo("0.25");
        assertThat(gst.sgst()).isEqualByComparingTo("0.25");
        assertThat(gst.totalTax()).isEqualByComparingTo("0.50");
    }

    @Test
    void rejectsNonPositiveSeatCounts() {
        assertThatThrownBy(() -> GstCalculator.compute(new BigDecimal("100.00"), 0, new BigDecimal("5"), true))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
