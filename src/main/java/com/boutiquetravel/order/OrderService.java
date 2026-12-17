package com.boutiquetravel.order;

import com.boutiquetravel.cart.Cart;
import com.boutiquetravel.cart.CartItem;
import com.boutiquetravel.cart.CartRepository;
import com.boutiquetravel.cart.CartStatus;
import com.boutiquetravel.catalog.SellerProfile;
import com.boutiquetravel.catalog.SellerProfileRepository;
import com.boutiquetravel.catalog.TaxRate;
import com.boutiquetravel.catalog.TaxRateRepository;
import com.boutiquetravel.catalog.TourDeparture;
import com.boutiquetravel.catalog.TourDepartureRepository;
import com.boutiquetravel.common.ApiException;
import com.boutiquetravel.common.gst.GstCalculator;
import com.boutiquetravel.common.money.MoneyUtils;
import com.boutiquetravel.invoice.InvoiceRepository;
import com.boutiquetravel.user.AppUserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

@Service
public class OrderService {

    private static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");

    private final OrderRepository orders;
    private final CartRepository carts;
    private final TourDepartureRepository departures;
    private final TaxRateRepository taxRates;
    private final SellerProfileRepository sellers;
    private final AppUserRepository users;
    private final InvoiceRepository invoices;

    public OrderService(OrderRepository orders, CartRepository carts, TourDepartureRepository departures,
                        TaxRateRepository taxRates, SellerProfileRepository sellers, AppUserRepository users,
                        InvoiceRepository invoices) {
        this.orders = orders;
        this.carts = carts;
        this.departures = departures;
        this.taxRates = taxRates;
        this.sellers = sellers;
        this.users = users;
        this.invoices = invoices;
    }

    @Transactional
    public OrderDtos.OrderDetail checkout(Long userId, String idempotencyKey, OrderDtos.CheckoutRequest request) {
        var existingOpt = orders.findByIdempotencyKey(idempotencyKey);
        if (existingOpt.isPresent()) {
            CustomerOrder existing = existingOpt.get();
            if (!existing.getUser().getId().equals(userId)) {
                throw ApiException.forbidden("You do not have access to this checkout");
            }
            return toDetail(existing);
        }

        var user = users.findById(userId).orElseThrow(() -> ApiException.unauthorized("Account no longer exists"));
        Cart cart = carts.findDetailedByUserIdAndStatus(userId, CartStatus.ACTIVE)
                .orElseThrow(() -> ApiException.badRequest("CART_EMPTY", "Your cart is empty"));
        if (cart.getItems().isEmpty()) {
            throw ApiException.badRequest("CART_EMPTY", "Your cart is empty");
        }

        SellerProfile seller = sellers.findFirstByOrderByIdAsc()
                .orElseThrow(() -> new IllegalStateException("Seller profile is not configured"));

        CustomerOrder order = new CustomerOrder();
        order.setOrderNumber(newOrderNumber());
        order.setUser(user);
        order.setStatus(OrderStatus.PENDING_PAYMENT);
        order.setCurrency("INR");
        order.setPlaceOfSupplyStateCode(request.stateCode().trim());
        order.setIdempotencyKey(idempotencyKey);
        order.setExpiresAt(Instant.now().plusSeconds(30 * 60));

        BigDecimal subtotal = MoneyUtils.zero();
        BigDecimal cgstTotal = MoneyUtils.zero();
        BigDecimal sgstTotal = MoneyUtils.zero();
        BigDecimal igstTotal = MoneyUtils.zero();
        boolean intraState = seller.getStateCode().equals(request.stateCode().trim());

        for (CartItem ci : cart.getItems()) {
            TourDeparture dep = departures.findByIdForUpdate(ci.getDeparture().getId())
                    .orElseThrow(() -> ApiException.notFound("DEPARTURE_NOT_FOUND", "A tour departure in your cart no longer exists"));
            if (dep.getStatus() != com.boutiquetravel.catalog.DepartureStatus.SCHEDULED || !dep.getDepartureDate().isAfter(LocalDate.now(INDIA))) {
                throw ApiException.conflict("DEPARTURE_UNAVAILABLE", "Departure '" + dep.getTour().getTitle() + "' is no longer available");
            }
            int updated = departures.decrementSeatsIfAvailable(dep.getId(), ci.getSeats());
            if (updated != 1) {
                throw ApiException.conflict("SEATS_UNAVAILABLE",
                        "Not enough seats left for '" + dep.getTour().getTitle() + "'. Please refresh your cart.");
            }

            TaxRate taxRate = dep.getTaxRate();
            if (taxRate == null || !taxRate.isEffectiveOn(LocalDate.now(INDIA))) {
                throw ApiException.unprocessable("TAX_RATE_INACTIVE", "Tax rate is not active for a cart item");
            }
            BigDecimal unit = MoneyUtils.scale(dep.getPricePerSeat());
            var tax = GstCalculator.compute(unit, ci.getSeats(), MoneyUtils.scale(taxRate.getGstRate()), intraState);

            OrderItem item = new OrderItem();
            item.setDeparture(dep);
            item.setTourTitle(dep.getTour().getTitle());
            item.setDepartureDate(dep.getDepartureDate());
            item.setSeats(ci.getSeats());
            item.setUnitPrice(unit);
            item.setTaxableValue(tax.taxableValue());
            item.setGstRate(tax.rate());
            item.setCgstAmount(tax.cgst());
            item.setSgstAmount(tax.sgst());
            item.setIgstAmount(tax.igst());
            item.setLineTotal(tax.lineTotal());
            order.addItem(item);

            subtotal = subtotal.add(tax.taxableValue());
            cgstTotal = cgstTotal.add(tax.cgst());
            sgstTotal = sgstTotal.add(tax.sgst());
            igstTotal = igstTotal.add(tax.igst());
        }

        order.setSubtotal(MoneyUtils.scale(subtotal));
        order.setCgstTotal(MoneyUtils.scale(cgstTotal));
        order.setSgstTotal(MoneyUtils.scale(sgstTotal));
        order.setIgstTotal(MoneyUtils.scale(igstTotal));
        order.setRoundOff(MoneyUtils.zero());
        order.setGrandTotal(MoneyUtils.scale(subtotal.add(cgstTotal).add(sgstTotal).add(igstTotal)));

        OrderStatusHistory h = new OrderStatusHistory();
        h.setFromStatus(null);
        h.setToStatus(OrderStatus.PENDING_PAYMENT);
        h.setNote("Order created from checkout");
        h.setChangedBy(user);
        order.addHistory(h);

        CustomerOrder saved = orders.save(order);
        cart.setStatus(CartStatus.CHECKED_OUT);
        cart.getItems().clear();
        carts.save(cart);
        return toDetail(saved);
    }

    @Transactional(readOnly = true)
    public java.util.List<OrderDtos.OrderSummary> listForUser(Long userId) {
        return orders.findByUserIdOrderByCreatedAtDesc(userId).stream().map(this::toSummary).toList();
    }

    @Transactional(readOnly = true)
    public java.util.List<OrderDtos.OrderSummary> listAll() {
        return orders.findAllByOrderByCreatedAtDesc().stream().map(this::toSummary).toList();
    }

    @Transactional(readOnly = true)
    public OrderDtos.OrderDetail getForUser(Long userId, Long orderId, boolean admin) {
        CustomerOrder order = orders.findDetailedById(orderId)
                .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "Order not found"));
        if (!admin && !order.getUser().getId().equals(userId)) {
            throw ApiException.forbidden("You do not have access to this order");
        }
        return toDetail(order);
    }

    @Transactional(readOnly = true)
    public CustomerOrder getOwnedEntity(Long userId, Long orderId, boolean admin) {
        CustomerOrder order = orders.findDetailedById(orderId)
                .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "Order not found"));
        if (!admin && !order.getUser().getId().equals(userId)) {
            throw ApiException.forbidden("You do not have access to this order");
        }
        return order;
    }

    private OrderDtos.OrderSummary toSummary(CustomerOrder o) {
        return new OrderDtos.OrderSummary(o.getId(), o.getOrderNumber(), o.getStatus().name(), o.getCurrency(),
                o.getGrandTotal(), o.getCreatedAt(), o.getItems().size());
    }

    private OrderDtos.OrderDetail toDetail(CustomerOrder o) {
        Long invoiceId = invoices.findByOrderId(o.getId()).map(i -> i.getId()).orElse(null);
        return new OrderDtos.OrderDetail(o.getId(), o.getOrderNumber(), o.getStatus().name(), o.getCurrency(),
                o.getPlaceOfSupplyStateCode(), o.getSubtotal(), o.getCgstTotal(), o.getSgstTotal(), o.getIgstTotal(),
                o.getRoundOff(), o.getGrandTotal(), o.getCreatedAt(), o.getExpiresAt(),
                o.getItems().stream().map(i -> new OrderDtos.OrderItemResponse(i.getId(),
                        i.getDeparture().getId(), i.getTourTitle(), i.getDepartureDate().toString(), i.getSeats(),
                        i.getUnitPrice(), i.getTaxableValue(), i.getGstRate(), i.getCgstAmount(), i.getSgstAmount(),
                        i.getIgstAmount(), i.getLineTotal())).toList(),
                o.getHistory().stream().map(h -> new OrderDtos.StatusHistoryResponse(
                        h.getFromStatus() == null ? null : h.getFromStatus().name(),
                        h.getToStatus().name(), h.getNote(), h.getCreatedAt())).toList(),
                invoiceId);
    }

    private static String newOrderNumber() {
        return "ORD-" + LocalDate.now(INDIA).format(DateTimeFormatter.BASIC_ISO_DATE) + "-" + (System.nanoTime() % 1000000);
    }
}
