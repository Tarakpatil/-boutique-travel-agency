package com.boutiquetravel.cart;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CartItemRepository extends JpaRepository<CartItem, Long> {

    Optional<CartItem> findByCartIdAndDepartureId(Long cartId, Long departureId);

    Optional<CartItem> findByIdAndCartId(Long id, Long cartId);

    List<CartItem> findByCartIdOrderByIdAsc(Long cartId);
}
