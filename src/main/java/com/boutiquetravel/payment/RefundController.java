package com.boutiquetravel.payment;

import com.boutiquetravel.common.ApiException;
import com.boutiquetravel.invoice.*;
import com.boutiquetravel.order.CustomerOrder;
import com.boutiquetravel.order.OrderRepository;
import com.boutiquetravel.order.OrderStatus;
import com.boutiquetravel.order.OrderStatusHistory;
import com.boutiquetravel.security.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

@Tag(name = "Refunds")
@RestController
@RequestMapping({"/api/v1", "/api"})
public class RefundController {
    private final RefundRepository refunds;
    private final PaymentRepository payments;
    private final OrderRepository orders;
    private final InvoiceRepository invoices;
    private final InvoiceSequenceRepository sequences;
    private final CreditNoteRepository creditNotes;
    private final CurrentUser currentUser;

    public RefundController(RefundRepository refunds, PaymentRepository payments, OrderRepository orders,
                            InvoiceRepository invoices, InvoiceSequenceRepository sequences,
                            CreditNoteRepository creditNotes, CurrentUser currentUser) {
        this.refunds = refunds;
        this.payments = payments;
        this.orders = orders;
        this.invoices = invoices;
        this.sequences = sequences;
        this.creditNotes = creditNotes;
        this.currentUser = currentUser;
    }

    @Operation(summary = "Request a refund for a paid order (customer)")
    @PostMapping("/refunds")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public RefundDtos.RefundResponse request(@Valid @RequestBody RefundDtos.CreateRefundRequest req) {
        CustomerOrder order = orders.findDetailedById(req.orderId())
                .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "Order not found"));
        if (!order.getUser().getId().equals(currentUser.id())) {
            throw ApiException.forbidden("You do not have access to this order");
        }
        if (order.getStatus() != OrderStatus.CONFIRMED && order.getStatus() != OrderStatus.COMPLETED) {
            throw ApiException.conflict("ORDER_NOT_REFUNDABLE", "Only paid orders can be refunded");
        }
        Payment payment = payments.findFirstByOrderIdOrderByIdDesc(order.getId())
                .orElseThrow(() -> ApiException.conflict("NO_PAYMENT", "No captured payment found for this order"));
        if (req.amount().compareTo(order.getGrandTotal()) > 0) {
            throw ApiException.badRequest("INVALID_REFUND_AMOUNT", "Refund amount cannot exceed the order total");
        }
        Refund r = new Refund();
        r.setPayment(payment);
        r.setOrder(order);
        r.setAmount(req.amount());
        r.setStatus(RefundStatus.PENDING);
        r.setReason(req.reason());
        return toResponse(refunds.save(r), null);
    }

    @Operation(summary = "List my refunds")
    @GetMapping("/refunds")
    public List<RefundDtos.RefundResponse> mine() {
        return refunds.findByOrderUserIdOrderByCreatedAtDesc(currentUser.id()).stream().map(r -> toResponse(r, null)).toList();
    }

    @Operation(summary = "Admin: list refunds")
    @GetMapping("/admin/refunds")
    public List<RefundDtos.RefundResponse> adminList(@RequestParam(required = false) RefundStatus status) {
        List<Refund> list = status == null ? refunds.findAllByOrderByCreatedAtDesc() : refunds.findByStatusOrderByCreatedAtDesc(status);
        return list.stream().map(r -> toResponse(r, null)).toList();
    }

    @Operation(summary = "Admin: approve or reject a refund")
    @PostMapping("/admin/refunds/{id}/decision")
    @Transactional
    public RefundDtos.RefundResponse decide(@PathVariable Long id, @Valid @RequestBody RefundDtos.AdminDecisionRequest req) {
        Refund r = refunds.findById(id).orElseThrow(() -> ApiException.notFound("REFUND_NOT_FOUND", "Refund not found"));
        if (r.getStatus() != RefundStatus.PENDING) {
            throw ApiException.conflict("REFUND_ALREADY_PROCESSED", "Refund has already been processed");
        }
        if (!Boolean.TRUE.equals(req.approve())) {
            r.setStatus(RefundStatus.FAILED);
            r.setProcessedAt(Instant.now());
            r.setReason(merge(r.getReason(), req.note()));
            return toResponse(refunds.save(r), null);
        }
        // approve: mark refund processed, generate credit note, update order status
        r.setStatus(RefundStatus.PROCESSED);
        r.setProcessedAt(Instant.now());
        r.setReason(merge(r.getReason(), req.note()));
        refunds.save(r);

        CustomerOrder order = orders.findDetailedById(r.getOrder().getId()).orElseThrow();
        Invoice invoice = invoices.findByOrderId(order.getId()).orElseThrow(() -> ApiException.conflict("NO_INVOICE", "Invoice not found for order"));
        CreditNote cn = createCreditNote(invoice, order, r);
        creditNotes.save(cn);

        OrderStatus from = order.getStatus();
        order.setStatus(r.getAmount().compareTo(order.getGrandTotal()) >= 0 ? OrderStatus.REFUNDED : OrderStatus.CONFIRMED);
        OrderStatusHistory h = new OrderStatusHistory();
        h.setFromStatus(from);
        h.setToStatus(order.getStatus());
        h.setNote("Refund processed: " + r.getAmount());
        h.setChangedBy(order.getUser());
        order.addHistory(h);
        orders.save(order);
        return toResponse(r, cn.getId());
    }

    private CreditNote createCreditNote(Invoice invoice, CustomerOrder order, Refund r) {
        Instant now = Instant.now();
        String fy = InvoiceService.financialYear(now);
        InvoiceSequence seq = sequences.findByFinancialYearForUpdate("CN-" + fy).orElseGet(() -> {
            InvoiceSequence s = new InvoiceSequence();
            s.setFinancialYear("CN-" + fy);
            s.setPrefix("CN");
            s.setNextNumber(1);
            return sequences.save(s);
        });
        int number = seq.getNextNumber();
        seq.setNextNumber(number + 1);
        sequences.save(seq);

        CreditNote cn = new CreditNote();
        cn.setCreditNoteNumber(seq.getPrefix() + "/" + fy + "/" + String.format("%06d", number));
        cn.setFinancialYear(fy);
        cn.setInvoice(invoice);
        cn.setOrder(order);
        cn.setReason(r.getReason() == null ? "Refund approved" : r.getReason());
        cn.setIssuedAt(now);
        cn.setStatus(CreditNoteStatus.ISSUED);

        // Pro-rate tax components by refund/total ratio against the invoice snapshot (no recalculation of rates).
        BigDecimal total = invoice.getGrandTotal();
        BigDecimal ratio = total.signum() == 0 ? BigDecimal.ZERO : r.getAmount().divide(total, 6, java.math.RoundingMode.HALF_UP);
        cn.setTaxableValue(scale(invoice.getTaxableValue().multiply(ratio)));
        cn.setCgstTotal(scale(invoice.getCgstTotal().multiply(ratio)));
        cn.setSgstTotal(scale(invoice.getSgstTotal().multiply(ratio)));
        cn.setIgstTotal(scale(invoice.getIgstTotal().multiply(ratio)));
        cn.setGrandTotal(scale(r.getAmount()));
        return cn;
    }

    private static BigDecimal scale(BigDecimal v) { return v.setScale(2, java.math.RoundingMode.HALF_UP); }
    private static String merge(String a, String b) { if (b == null || b.isBlank()) return a; if (a == null || a.isBlank()) return b; return a + " | " + b; }

    private RefundDtos.RefundResponse toResponse(Refund r, Long creditNoteId) {
        return new RefundDtos.RefundResponse(r.getId(), r.getOrder().getId(), r.getPayment().getId(), r.getAmount(),
                r.getStatus().name(), r.getReason(), r.getCreatedAt(), r.getProcessedAt(), creditNoteId);
    }
}
