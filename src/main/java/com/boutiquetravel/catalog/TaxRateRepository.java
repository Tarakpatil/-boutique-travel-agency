package com.boutiquetravel.catalog;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Optional;

public interface TaxRateRepository extends JpaRepository<TaxRate, Long> {
    Optional<TaxRate> findByCode(String code);

    @Query("select t from TaxRate t where t.code = :code and t.effectiveFrom <= :onDate and (t.effectiveTo is null or t.effectiveTo >= :onDate)")
    Optional<TaxRate> findActiveByCode(@Param("code") String code, @Param("onDate") LocalDate onDate);
}
