package com.boutiquetravel.cart;

import com.boutiquetravel.security.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import static com.boutiquetravel.cart.CartDtos.AddCartItemRequest;
import static com.boutiquetravel.cart.CartDtos.CartResponse;
import static com.boutiquetravel.cart.CartDtos.UpdateCartItemRequest;

@Tag(name = "Cart")
@RestController
@RequestMapping({"/api/v1/cart", "/api/cart"})
public class CartController {

    private final CartService cartService;
    private final CurrentUser currentUser;

    public CartController(CartService cartService, CurrentUser currentUser) {
        this.cartService = cartService;
        this.currentUser = currentUser;
    }

    @Operation(summary = "Get the open cart with live pricing and GST breakup")
    @GetMapping
    public CartResponse get() {
        return cartService.getCart(currentUser.id());
    }

    @Operation(summary = "Add seats on a departure (merges with an existing line)")
    @PostMapping("/items")
    public CartResponse addItem(@Valid @RequestBody AddCartItemRequest request) {
        return cartService.addItem(currentUser.id(), request);
    }

    @Operation(summary = "Change the number of seats on a cart line")
    @PatchMapping("/items/{itemId}")
    public CartResponse updateItem(@PathVariable Long itemId,
                                   @Valid @RequestBody UpdateCartItemRequest request) {
        return cartService.updateItem(currentUser.id(), itemId, request.seats());
    }

    @Operation(summary = "Remove a cart line")
    @DeleteMapping("/items/{itemId}")
    @ResponseStatus(HttpStatus.OK)
    public CartResponse removeItem(@PathVariable Long itemId) {
        return cartService.removeItem(currentUser.id(), itemId);
    }
}

