package com.boutiquetravel.invoice;

import com.boutiquetravel.common.ApiException;
import com.boutiquetravel.security.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Credit Notes")
@RestController
@RequestMapping({"/api/v1/credit-notes", "/api/credit-notes"})
public class CreditNoteController {
    private final CreditNoteRepository creditNotes;
    private final InvoiceRepository invoices;
    private final CurrentUser currentUser;

    public CreditNoteController(CreditNoteRepository creditNotes, InvoiceRepository invoices, CurrentUser currentUser) {
        this.creditNotes = creditNotes;
        this.invoices = invoices;
        this.currentUser = currentUser;
    }

    @GetMapping("/{id}")
    public InvoiceDtos.CreditNoteSummary get(@PathVariable Long id) {
        CreditNote cn = creditNotes.findById(id).orElseThrow(() -> ApiException.notFound("CREDIT_NOTE_NOT_FOUND", "Credit note not found"));
        Invoice inv = invoices.findById(cn.getInvoice().getId()).orElseThrow();
        if (!currentUser.isAdmin() && !inv.getOrder().getUser().getId().equals(currentUser.id())) {
            throw ApiException.forbidden("You do not have access to this credit note");
        }
        return new InvoiceDtos.CreditNoteSummary(cn.getId(), cn.getCreditNoteNumber(), cn.getReason(), cn.getIssuedAt(), cn.getStatus().name(), cn.getGrandTotal(), inv.getId());
    }

    @GetMapping(value = "/{id}/pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> pdf(@PathVariable Long id) {
        CreditNote cn = creditNotes.findById(id).orElseThrow(() -> ApiException.notFound("CREDIT_NOTE_NOT_FOUND", "Credit note not found"));
        Invoice inv = invoices.findDetailedById(cn.getInvoice().getId()).orElseThrow();
        if (!currentUser.isAdmin() && !inv.getOrder().getUser().getId().equals(currentUser.id())) {
            throw ApiException.forbidden("You do not have access to this credit note");
        }
        String filename = cn.getCreditNoteNumber().replace("/", "-") + ".pdf";
        byte[] pdf = SimplePdf.creditNote(cn, inv);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf);
    }
}
