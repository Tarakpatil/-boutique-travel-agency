package com.boutiquetravel.order;

import com.boutiquetravel.common.ApiException;
import com.boutiquetravel.security.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Checkout & Orders")
@RestController
@RequestMapping({"/api/v1", "/api"})
public class OrderController {

    private final OrderService orderService;
    private final CurrentUser currentUser;

    public OrderController(OrderService orderService, CurrentUser currentUser) {
        this.orderService = orderService;
        this.currentUser = currentUser;
    }

    @Operation(summary = "Checkout the current cart and create a pending-payment order")
    @PostMapping("/checkout")
    @ResponseStatus(HttpStatus.CREATED)
    public OrderDtos.OrderDetail checkout(@RequestHeader(value = "Idempotency-Key", required = false) String idemKey,
                                          @Valid @RequestBody OrderDtos.CheckoutRequest request) {
        if (idemKey == null || idemKey.isBlank()) {
            throw ApiException.badRequest("IDEMPOTENCY_KEY_REQUIRED", "Idempotency-Key header is required");
        }
        return orderService.checkout(currentUser.id(), idemKey.trim(), request);
    }

    @Operation(summary = "List my orders")
    @GetMapping("/orders")
    public java.util.List<OrderDtos.OrderSummary> myOrders() {
        return orderService.listForUser(currentUser.id());
    }

    @Operation(summary = "Get my order detail with status timeline")
    @GetMapping("/orders/{orderId}")
    public OrderDtos.OrderDetail get(@PathVariable Long orderId) {
        return orderService.getForUser(currentUser.id(), orderId, currentUser.isAdmin());
    }

    @Operation(summary = "Admin: list orders")
    @GetMapping("/admin/orders")
    public java.util.List<OrderDtos.OrderSummary> allOrders() {
        return orderService.listAll();
    }
}
