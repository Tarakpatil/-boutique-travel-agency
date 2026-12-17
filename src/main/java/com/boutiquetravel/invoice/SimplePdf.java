package com.boutiquetravel.invoice;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

/**
 * Minimal single-page PDF generator (no external dependency) for invoice/credit-note downloads.
 * Produces a valid PDF with Helvetica text. Keeps content factual and printable.
 */
final class SimplePdf {
    private SimplePdf() {}

    static byte[] invoice(InvoiceDtos.InvoiceResponse inv) {
        List<String> lines = new ArrayList<>();
        lines.add("Wayfarer Trails - Tax Invoice");
        lines.add("Invoice No: " + inv.invoiceNumber() + "   Date: " + String.valueOf(inv.issuedAt()).substring(0,10));
        lines.add("Order: " + inv.orderId() + "   Status: " + inv.status());
        lines.add("Seller: " + inv.sellerName() + "  GSTIN: " + inv.sellerGstin());
        lines.add("Seller Address: " + inv.sellerAddress());
        lines.add("Buyer: " + inv.buyerName() + "  GSTIN: " + n(inv.buyerGstin()));
        lines.add("Buyer Address: " + inv.buyerAddress());
        lines.add("Place of Supply: " + inv.placeOfSupplyStateCode() + "   Reverse Charge: " + (inv.reverseCharge()?"Yes":"No"));
        lines.add(" ");
        lines.add("Items (SAC 998555):");
        for (InvoiceDtos.Line l : inv.lines()) {
            lines.add("- " + l.description() + " | seats " + l.seats() + " @ " + l.unitPrice()
                    + " | taxable " + l.taxableValue() + " | CGST " + l.cgstAmount() + " SGST " + l.sgstAmount() + " IGST " + l.igstAmount() + " | total " + l.lineTotal());
        }
        lines.add(" ");
        lines.add("Subtotal/Taxable: " + inv.taxableValue() + "   CGST: " + inv.cgstTotal() + "   SGST: " + inv.sgstTotal() + "   IGST: " + inv.igstTotal());
        lines.add("Round off: " + inv.roundOff() + "   GRAND TOTAL (INR): " + inv.grandTotal());
        lines.add("Amount in words: " + inv.amountInWords());
        if (inv.notes() != null && !inv.notes().isBlank()) lines.add("Notes: " + inv.notes());
        if (inv.creditNotes() != null && !inv.creditNotes().isEmpty()) {
            lines.add("Credit notes: " + inv.creditNotes().stream().map(InvoiceDtos.CreditNoteSummary::creditNoteNumber).reduce((a,b)->a+", "+b).orElse(""));
        }
        return render(lines);
    }

    static byte[] creditNote(CreditNote cn, Invoice inv) {
        List<String> lines = new ArrayList<>();
        lines.add("Wayfarer Trails - Credit Note");
        lines.add("Credit Note No: " + cn.getCreditNoteNumber() + "   Date: " + String.valueOf(cn.getIssuedAt()).substring(0,10));
        lines.add("Original Invoice: " + inv.getInvoiceNumber() + "   Order: " + cn.getOrder().getId());
        lines.add("Reason: " + cn.getReason());
        lines.add(" ");
        lines.add("Taxable: " + cn.getTaxableValue() + "   CGST: " + cn.getCgstTotal() + "   SGST: " + cn.getSgstTotal() + "   IGST: " + cn.getIgstTotal());
        lines.add("GRAND TOTAL (INR): " + cn.getGrandTotal());
        return render(lines);
    }

    private static String n(String v) { return v == null || v.isBlank() ? "-" : v; }

    private static byte[] render(List<String> lines) {
        // Build a very small PDF (Helvetica, A4-ish). Escape text minimally.
        StringBuilder content = new StringBuilder();
        content.append("BT\n/F1 10 Tf\n50 800 Td\n14 TL\n");
        for (int i = 0; i < lines.size(); i++) {
            String s = escape(lines.get(i));
            if (i == 0) content.append("/F1 14 Tf\n(").append(s).append(") Tj\n/F1 10 Tf\n0 -22 Td\n");
            else content.append("(").append(s).append(") Tj\nT*\n");
        }
        content.append("ET\n");
        byte[] contentBytes = content.toString().getBytes(StandardCharsets.ISO_8859_1);

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        List<Integer> xref = new ArrayList<>();
        write(out, "%PDF-1.4\n%\u00E2\u00E3\u00CF\u00D3\n");
        xref.add(out.size());
        write(out, "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
        xref.add(out.size());
        write(out, "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n");
        xref.add(out.size());
        write(out, "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n");
        xref.add(out.size());
        write(out, "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n");
        xref.add(out.size());
        write(out, "5 0 obj\n<< /Length " + contentBytes.length + " >>\nstream\n");
        out.writeBytes(contentBytes);
        write(out, "endstream\nendobj\n");
        int xrefStart = out.size();
        write(out, "xref\n0 6\n0000000000 65535 f \n");
        for (int pos : xref) {
            write(out, String.format("%010d 00000 n \n", pos));
        }
        write(out, "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" + xrefStart + "\n%%EOF\n");
        return out.toByteArray();
    }

    private static void write(ByteArrayOutputStream out, String s) { out.writeBytes(s.getBytes(StandardCharsets.ISO_8859_1)); }
    private static String escape(String s) {
        if (s == null) return "";
        return s.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)").replace("\r", " ").replace("\n", " ");
    }
}
