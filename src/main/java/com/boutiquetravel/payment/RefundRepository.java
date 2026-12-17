package com.boutiquetravel.payment;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface RefundRepository extends JpaRepository<Refund, Long> {
    List<Refund> findByOrderUserIdOrderByCreatedAtDesc(Long userId);
    List<Refund> findAllByOrderByCreatedAtDesc();
    List<Refund> findByStatusOrderByCreatedAtDesc(RefundStatus status);
}
