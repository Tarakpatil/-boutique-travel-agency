package com.boutiquetravel.invoice;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class InvoiceDtos {
    private InvoiceDtos() {}

    public record Line(Long id, String description, String sacCode, String serviceDate, int seats,
                       BigDecimal unitPrice, BigDecimal taxableValue, BigDecimal gstRate,
                       BigDecimal cgstAmount, BigDecimal sgstAmount, BigDecimal igstAmount, BigDecimal lineTotal) {}

    public record InvoiceResponse(Long id, String invoiceNumber, String financialYear, Long orderId, String status,
                                  Instant issuedAt,
                                  String sellerName, String sellerGstin, String sellerAddress, String sellerStateCode,
                                  String buyerName, String buyerGstin, String buyerAddress, String buyerStateCode,
                                  String placeOfSupplyStateCode, boolean reverseCharge,
                                  BigDecimal subtotal, BigDecimal discountTotal, BigDecimal taxableValue,
                                  BigDecimal cgstTotal, BigDecimal sgstTotal, BigDecimal igstTotal,
                                  BigDecimal roundOff, BigDecimal grandTotal, String amountInWords, String notes,
                                  List<Line> lines, List<CreditNoteSummary> creditNotes) {}

    public record CreditNoteSummary(Long id, String creditNoteNumber, String reason, Instant issuedAt,
                                    String status, BigDecimal grandTotal, Long invoiceId) {}
}
