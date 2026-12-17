package com.boutiquetravel.invoice;

import com.boutiquetravel.catalog.SellerProfile;
import com.boutiquetravel.catalog.SellerProfileRepository;
import com.boutiquetravel.common.ApiException;
import com.boutiquetravel.common.money.MoneyUtils;
import com.boutiquetravel.order.CustomerOrder;
import com.boutiquetravel.order.OrderRepository;
import com.boutiquetravel.user.CustomerProfile;
import com.boutiquetravel.user.CustomerProfileRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

@Service
public class InvoiceService {
    private static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");

    private final InvoiceRepository invoices;
    private final InvoiceSequenceRepository sequences;
    private final OrderRepository orders;
    private final SellerProfileRepository sellers;
    private final CustomerProfileRepository customerProfiles;
    private final CreditNoteRepository creditNotes;

    public InvoiceService(InvoiceRepository invoices, InvoiceSequenceRepository sequences, OrderRepository orders,
                          SellerProfileRepository sellers, CustomerProfileRepository customerProfiles,
                          CreditNoteRepository creditNotes) {
        this.invoices = invoices;
        this.sequences = sequences;
        this.orders = orders;
        this.sellers = sellers;
        this.customerProfiles = customerProfiles;
        this.creditNotes = creditNotes;
    }

    @Transactional
    public Invoice issueForOrder(Long orderId) {
        return invoices.findByOrderId(orderId).orElseGet(() -> createForOrder(orderId));
    }

    private Invoice createForOrder(Long orderId) {
        CustomerOrder order = orders.findDetailedById(orderId)
                .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "Order not found"));
        SellerProfile seller = sellers.findFirstByOrderByIdAsc()
                .orElseThrow(() -> new IllegalStateException("Seller profile is not configured"));
        CustomerProfile buyer = customerProfiles.findByUserId(order.getUser().getId()).orElse(null);

        Instant issuedAt = Instant.now();
        String fy = financialYear(issuedAt);
        InvoiceSequence seq = sequences.findByFinancialYearForUpdate(fy).orElseGet(() -> {
            InvoiceSequence s = new InvoiceSequence();
            s.setFinancialYear(fy);
            s.setPrefix("INV");
            s.setNextNumber(1);
            return sequences.save(s);
        });
        int number = seq.getNextNumber();
        seq.setNextNumber(number + 1);
        sequences.save(seq);

        Invoice inv = new Invoice();
        inv.setInvoiceNumber(seq.getPrefix() + "/" + fy + "/" + String.format("%06d", number));
        inv.setFinancialYear(fy);
        inv.setOrder(order);
        inv.setStatus(InvoiceStatus.ISSUED);
        inv.setIssuedAt(issuedAt);

        inv.setSellerName(seller.getLegalName());
        inv.setSellerGstin(seller.getGstin());
        inv.setSellerAddress(seller.fullAddress());
        inv.setSellerStateCode(seller.getStateCode());

        inv.setBuyerName(buyer != null ? buyer.getFullName() : order.getUser().getEmail());
        inv.setBuyerGstin(buyer != null ? buyer.getGstin() : null);
        inv.setBuyerAddress(buyer != null ? buyer.billingAddress() : "");
        inv.setBuyerStateCode(buyer != null ? buyer.getStateCode() : order.getPlaceOfSupplyStateCode());
        inv.setPlaceOfSupplyStateCode(order.getPlaceOfSupplyStateCode());
        inv.setReverseCharge(false);

        inv.setSubtotal(order.getSubtotal());
        inv.setDiscountTotal(MoneyUtils.zero());
        inv.setTaxableValue(order.getSubtotal());
        inv.setCgstTotal(order.getCgstTotal());
        inv.setSgstTotal(order.getSgstTotal());
        inv.setIgstTotal(order.getIgstTotal());
        inv.setRoundOff(order.getRoundOff());
        inv.setGrandTotal(order.getGrandTotal());
        inv.setAmountInWords(amountInWords(order.getGrandTotal()));
        inv.setNotes("Thank you for travelling with Wayfarer Trails.");

        order.getItems().forEach(oi -> {
            InvoiceLine line = new InvoiceLine();
            line.setDescription(oi.getTourTitle() + " (" + oi.getDepartureDate() + ")");
            line.setSacCode("998555");
            line.setServiceDate(oi.getDepartureDate());
            line.setSeats(oi.getSeats());
            line.setUnitPrice(oi.getUnitPrice());
            line.setTaxableValue(oi.getTaxableValue());
            line.setGstRate(oi.getGstRate());
            line.setCgstAmount(oi.getCgstAmount());
            line.setSgstAmount(oi.getSgstAmount());
            line.setIgstAmount(oi.getIgstAmount());
            line.setLineTotal(oi.getLineTotal());
            inv.addLine(line);
        });

        return invoices.save(inv);
    }

    @Transactional(readOnly = true)
    public InvoiceDtos.InvoiceResponse getForUser(Long invoiceId, Long userId, boolean admin) {
        Invoice inv = invoices.findDetailedById(invoiceId)
                .orElseThrow(() -> ApiException.notFound("INVOICE_NOT_FOUND", "Invoice not found"));
        if (!admin && !inv.getOrder().getUser().getId().equals(userId)) {
            throw ApiException.forbidden("You do not have access to this invoice");
        }
        List<InvoiceDtos.CreditNoteSummary> cns = creditNotes.findByInvoiceIdOrderByCreatedAtDesc(inv.getId()).stream()
                .map(cn -> new InvoiceDtos.CreditNoteSummary(cn.getId(), cn.getCreditNoteNumber(), cn.getReason(),
                        cn.getIssuedAt(), cn.getStatus().name(), cn.getGrandTotal(), inv.getId())).toList();
        return new InvoiceDtos.InvoiceResponse(inv.getId(), inv.getInvoiceNumber(), inv.getFinancialYear(),
                inv.getOrder().getId(), inv.getStatus().name(), inv.getIssuedAt(),
                inv.getSellerName(), inv.getSellerGstin(), inv.getSellerAddress(), inv.getSellerStateCode(),
                inv.getBuyerName(), inv.getBuyerGstin(), inv.getBuyerAddress(), inv.getBuyerStateCode(),
                inv.getPlaceOfSupplyStateCode(), inv.isReverseCharge(),
                inv.getSubtotal(), inv.getDiscountTotal(), inv.getTaxableValue(),
                inv.getCgstTotal(), inv.getSgstTotal(), inv.getIgstTotal(),
                inv.getRoundOff(), inv.getGrandTotal(), inv.getAmountInWords(), inv.getNotes(),
                inv.getLines().stream().map(l -> new InvoiceDtos.Line(l.getId(), l.getDescription(), l.getSacCode(),
                        l.getServiceDate().toString(), l.getSeats(), l.getUnitPrice(), l.getTaxableValue(),
                        l.getGstRate(), l.getCgstAmount(), l.getSgstAmount(), l.getIgstAmount(), l.getLineTotal())).toList(),
                cns);
    }

    public static String financialYear(Instant at) {
        ZonedDateTime z = at.atZone(INDIA);
        int year = z.getMonthValue() >= 4 ? z.getYear() : z.getYear() - 1;
        return String.format("%d-%02d", year, (year + 1) % 100);
    }

    static String amountInWords(BigDecimal amount) {
        long rupees = amount.setScale(0, java.math.RoundingMode.HALF_UP).longValueExact();
        if (rupees == 0) return "Zero rupees only";
        return "INR " + rupees + " only"; // simple deterministic representation; totals are authoritative numerically
    }
}




