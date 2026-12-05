package com.boutiquetravel.catalog;

import com.boutiquetravel.common.ApiException;
import com.boutiquetravel.common.PageResponse;
import com.boutiquetravel.common.time.FinancialYear;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;

import static com.boutiquetravel.catalog.CatalogDtos.DepartureResponse;
import static com.boutiquetravel.catalog.CatalogDtos.TourDetail;
import static com.boutiquetravel.catalog.CatalogDtos.TourSummary;

@Service
@Transactional(readOnly = true)
public class CatalogService {

    private final TourRepository tours;
    private final TourDepartureRepository departures;
    private final Clock clock;

    public CatalogService(TourRepository tours, TourDepartureRepository departures, Clock clock) {
        this.tours = tours;
        this.departures = departures;
        this.clock = clock;
    }

    public PageResponse<TourSummary> listPublished(Pageable pageable) {
        return PageResponse.of(tours.findByStatus(TourStatus.PUBLISHED, pageable), CatalogService::toSummary);
    }

    public TourDetail getPublishedByCode(String code) {
        Tour tour = tours.findByCodeAndStatus(code, TourStatus.PUBLISHED)
                .orElseThrow(() -> ApiException.notFound("TOUR_NOT_FOUND", "Tour not found: " + code));
        List<TourDeparture> upcoming = departures
                .findByTourIdAndStatusAndDepartureDateGreaterThanEqualOrderByDepartureDateAsc(
                        tour.getId(), DepartureStatus.SCHEDULED, today());
        return toDetail(tour, upcoming);
    }

    static TourSummary toSummary(Tour tour) {
        return new TourSummary(
                tour.getId(), tour.getCode(), tour.getTitle(), tour.getDestination(),
                tour.getSummary(), tour.getDurationDays(), tour.getHeroImageUrl(), tour.getStatus());
    }

    static TourDetail toDetail(Tour tour, List<TourDeparture> departures) {
        return new TourDetail(
                tour.getId(), tour.getCode(), tour.getTitle(), tour.getDestination(),
                tour.getSummary(), tour.getDescription(), tour.getDurationDays(),
                tour.getInclusions(), tour.getExclusions(), tour.getHeroImageUrl(), tour.getStatus(),
                departures.stream().map(CatalogService::toDeparture).toList());
    }

    static DepartureResponse toDeparture(TourDeparture departure) {
        return new DepartureResponse(
                departure.getId(),
                departure.getDepartureDate(),
                departure.getReturnDate(),
                departure.getCapacity(),
                departure.getSeatsAvailable(),
                departure.getPricePerSeat(),
                departure.getTaxRate().getGstRate(),
                departure.getTaxRate().getCode(),
                departure.getStatus(),
                departure.getSeatsAvailable() == 0);
    }

    private LocalDate today() {
        return LocalDate.now(clock.withZone(FinancialYear.INDIA));
    }
}
