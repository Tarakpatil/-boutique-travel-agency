package com.boutiquetravel.cart;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface CartRepository extends JpaRepository<Cart, Long> {

    Optional<Cart> findByUserIdAndStatus(Long userId, CartStatus status);

    @EntityGraph(attributePaths = {"items", "items.departure", "items.departure.tour"})
    Optional<Cart> findDetailedByUserIdAndStatus(Long userId, CartStatus status);

    @Modifying
    @Query(value = """
            INSERT INTO cart (user_id, status, currency)
            VALUES (:userId, 'ACTIVE', 'INR')
            ON CONFLICT (user_id) WHERE status = 'ACTIVE' DO NOTHING
            """, nativeQuery = true)
    int insertActiveCartIfAbsent(@Param("userId") Long userId);
}
