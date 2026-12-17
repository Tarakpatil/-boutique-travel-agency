package com.boutiquetravel.invoice;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CreditNoteRepository extends JpaRepository<CreditNote, Long> {
    List<CreditNote> findByInvoiceIdOrderByCreatedAtDesc(Long invoiceId);
    List<CreditNote> findByOrderIdOrderByCreatedAtDesc(Long orderId);
}
