package com.boutiquetravel.common.money;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class MoneyUtilsTest {

    @Test
    void scalesHalfUpToPaise() {
        assertThat(MoneyUtils.scale(new BigDecimal("10.004"))).isEqualByComparingTo("10.00");
        assertThat(MoneyUtils.scale(new BigDecimal("10.005"))).isEqualByComparingTo("10.01");
        assertThat(MoneyUtils.scale(new BigDecimal("10.006"))).isEqualByComparingTo("10.01");
        assertThat(MoneyUtils.scale(new BigDecimal("10.005")).scale()).isEqualTo(2);
    }

    @Test
    void multipliesUnitPriceBySeats() {
        assertThat(MoneyUtils.multiply(new BigDecimal("42500.00"), 3))
                .isEqualByComparingTo("127500.00");
    }

    @Test
    void computesPercentagesAtTwoDecimals() {
        assertThat(MoneyUtils.percentOf(new BigDecimal("85000.00"), new BigDecimal("5")))
                .isEqualByComparingTo("4250.00");
        assertThat(MoneyUtils.percentOf(new BigDecimal("10.01"), new BigDecimal("5")))
                .isEqualByComparingTo("0.50");
    }

    @Test
    void roundsToNearestRupeeAndReportsRoundOff() {
        assertThat(MoneyUtils.nearestRupee(new BigDecimal("26250.40"))).isEqualByComparingTo("26250.00");
        assertThat(MoneyUtils.nearestRupee(new BigDecimal("26250.60"))).isEqualByComparingTo("26251.00");
        assertThat(MoneyUtils.roundOff(new BigDecimal("26250.60"))).isEqualByComparingTo("0.40");
        assertThat(MoneyUtils.roundOff(new BigDecimal("26250.40"))).isEqualByComparingTo("-0.40");
    }

    @Test
    void sumsIgnoringNulls() {
        assertThat(MoneyUtils.sum(new BigDecimal("1.10"), null, new BigDecimal("2.20")))
                .isEqualByComparingTo("3.30");
        assertThat(MoneyUtils.sum()).isEqualByComparingTo("0.00");
    }

    @Test
    void rejectsNullMoney() {
        assertThatThrownBy(() -> MoneyUtils.multiply(null, 1))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
