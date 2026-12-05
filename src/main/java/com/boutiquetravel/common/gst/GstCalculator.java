package com.boutiquetravel.common.gst;

import com.boutiquetravel.common.money.MoneyUtils;

import java.math.BigDecimal;
import java.math.RoundingMode;

/**
 * Pure GST arithmetic for tour-operator services (SAC 998552).
 *
 * <p>Rounding is applied per line, at the component level, so the invoice always
 * reconciles to the paisa: intra-state CGST and SGST are each rounded halves of the
 * rate, and the line tax is the sum of those two components (this is also how GST
 * returns are filed).</p>
 */
public final class GstCalculator {

    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);
    private static final BigDecimal TWO_HUNDRED = BigDecimal.valueOf(200);
    private static final int DIVISION_SCALE = 10;

    private GstCalculator() {
    }

    public static GstBreakup compute(BigDecimal unitPrice, int seats, BigDecimal gstRate, boolean intraState) {
        if (seats <= 0) {
            throw new IllegalArgumentException("seats must be positive");
        }
        BigDecimal taxable = MoneyUtils.multiply(MoneyUtils.value(unitPrice, "unitPrice"), seats);
        BigDecimal rate = gstRate == null ? BigDecimal.ZERO : gstRate;

        if (intraState) {
            BigDecimal cgst = component(taxable, rate, TWO_HUNDRED);
            BigDecimal sgst = cgst;
            return new GstBreakup(taxable, MoneyUtils.scale(rate), cgst, sgst, MoneyUtils.zero());
        }

        BigDecimal igst = component(taxable, rate, HUNDRED);
        return new GstBreakup(taxable, MoneyUtils.scale(rate), MoneyUtils.zero(), MoneyUtils.zero(), igst);
    }

    private static BigDecimal component(BigDecimal taxable, BigDecimal rate, BigDecimal divisor) {
        BigDecimal raw = taxable.multiply(rate).divide(divisor, DIVISION_SCALE, RoundingMode.HALF_UP);
        return MoneyUtils.scale(raw);
    }
}
