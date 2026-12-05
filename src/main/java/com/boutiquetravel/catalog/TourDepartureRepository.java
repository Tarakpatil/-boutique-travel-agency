package com.boutiquetravel.catalog;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface TourDepartureRepository extends JpaRepository<TourDeparture, Long> {

    List<TourDeparture> findByTourIdAndStatusAndDepartureDateGreaterThanEqualOrderByDepartureDateAsc(
            Long tourId, DepartureStatus status, LocalDate from);

    List<TourDeparture> findByTourIdOrderByDepartureDateAsc(Long tourId);

    Optional<TourDeparture> findByIdAndStatus(Long id, DepartureStatus status);

    boolean existsByTourIdAndDepartureDate(Long tourId, LocalDate departureDate);

    boolean existsByTourIdAndStatusAndDepartureDateGreaterThanEqual(
            Long tourId, DepartureStatus status, LocalDate from);
}
