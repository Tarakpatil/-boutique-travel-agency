package com.boutiquetravel.invoice;

import com.boutiquetravel.catalog.SellerProfile;
import com.boutiquetravel.catalog.SellerProfileRepository;
import com.boutiquetravel.common.ApiException;
import com.boutiquetravel.order.CustomerOrder;
import com.boutiquetravel.order.OrderRepository;
import com.boutiquetravel.security.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Tag(name = "Invoices")
@RestController
@RequestMapping({"/api/v1", "/api"})
public class InvoiceController {
    private final InvoiceService invoiceService;
    private final InvoiceRepository invoices;
    private final CurrentUser currentUser;

    public InvoiceController(InvoiceService invoiceService, InvoiceRepository invoices, CurrentUser currentUser) {
        this.invoiceService = invoiceService;
        this.invoices = invoices;
        this.currentUser = currentUser;
    }

    @Operation(summary = "Get invoice by id")
    @GetMapping("/invoices/{id}")
    public InvoiceDtos.InvoiceResponse get(@PathVariable Long id) {
        return invoiceService.getForUser(id, currentUser.id(), currentUser.isAdmin());
    }

    @Operation(summary = "Get invoice for an order")
    @GetMapping("/orders/{orderId}/invoice")
    public InvoiceDtos.InvoiceResponse getByOrder(@PathVariable Long orderId) {
        Invoice inv = invoices.findByOrderId(orderId).orElseThrow(() -> ApiException.notFound("INVOICE_NOT_FOUND", "Invoice not found"));
        return invoiceService.getForUser(inv.getId(), currentUser.id(), currentUser.isAdmin());
    }

    @Operation(summary = "Download invoice PDF")
    @GetMapping(value = "/invoices/{id}/pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> pdf(@PathVariable Long id) {
        InvoiceDtos.InvoiceResponse inv = invoiceService.getForUser(id, currentUser.id(), currentUser.isAdmin());
        byte[] pdf = SimplePdf.invoice(inv);
        String filename = inv.invoiceNumber().replace("/", "-") + ".pdf";
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(MediaType.APPLICATION_PDF)
                .body(pdf);
    }
}
