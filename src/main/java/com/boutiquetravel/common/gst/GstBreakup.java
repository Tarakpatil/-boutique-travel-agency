package com.boutiquetravel.common.gst;

import com.boutiquetravel.common.money.MoneyUtils;

import java.math.BigDecimal;

/**
 * Tax split for one order/invoice line. For intra-state supply the tax is charged
 * as two equal halves (CGST + SGST); for inter-state supply as a single IGST amount.
 */
public record GstBreakup(
        BigDecimal taxableValue,
        BigDecimal rate,
        BigDecimal cgst,
        BigDecimal sgst,
        BigDecimal igst
) {

    public BigDecimal totalTax() {
        return MoneyUtils.sum(cgst, sgst, igst);
    }

    public BigDecimal lineTotal() {
        return MoneyUtils.sum(taxableValue, totalTax());
    }

    public boolean intraState() {
        return igst.signum() == 0;
    }
}
