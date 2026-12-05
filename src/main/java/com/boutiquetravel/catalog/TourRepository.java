package com.boutiquetravel.catalog;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface TourRepository extends JpaRepository<Tour, Long> {

    Optional<Tour> findByCode(String code);

    Optional<Tour> findByCodeAndStatus(String code, TourStatus status);

    Page<Tour> findByStatus(TourStatus status, Pageable pageable);

    boolean existsByCode(String code);
}
