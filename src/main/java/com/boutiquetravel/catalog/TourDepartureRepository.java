package com.boutiquetravel.catalog;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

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

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select d from TourDeparture d join fetch d.tour join fetch d.taxRate where d.id = :id")
    Optional<TourDeparture> findByIdForUpdate(@Param("id") Long id);

    @Modifying
    @Query("update TourDeparture d set d.seatsAvailable = d.seatsAvailable - :seats " +
            "where d.id = :id and d.seatsAvailable >= :seats and d.status = com.boutiquetravel.catalog.DepartureStatus.SCHEDULED")
    int decrementSeatsIfAvailable(@Param("id") Long id, @Param("seats") int seats);

    @Modifying
    @Query("update TourDeparture d set d.seatsAvailable = d.seatsAvailable + :seats where d.id = :id")
    int incrementSeats(@Param("id") Long id, @Param("seats") int seats);

    @EntityGraph(attributePaths = {"tour", "taxRate"})
    @Query("select d from TourDeparture d order by d.departureDate desc")
    List<TourDeparture> findAllWithTour();
}
