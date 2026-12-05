package com.boutiquetravel.catalog;

import com.boutiquetravel.common.ApiException;
import com.boutiquetravel.common.Slugs;
import com.boutiquetravel.common.money.MoneyUtils;
import com.boutiquetravel.common.time.FinancialYear;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;

import static com.boutiquetravel.catalog.CatalogDtos.DeparturePatchRequest;
import static com.boutiquetravel.catalog.CatalogDtos.DepartureRequest;
import static com.boutiquetravel.catalog.CatalogDtos.DepartureResponse;
import static com.boutiquetravel.catalog.CatalogDtos.TourDetail;
import static com.boutiquetravel.catalog.CatalogDtos.TourPatchRequest;
import static com.boutiquetravel.catalog.CatalogDtos.TourRequest;
import static com.boutiquetravel.catalog.CatalogDtos.TourSummary;

@Service
@Transactional
public class AdminCatalogService {

    private final TourRepository tours;
    private final TourDepartureRepository departures;
    private final TaxRateRepository taxRates;
    private final Clock clock;

    public AdminCatalogService(TourRepository tours, TourDepartureRepository departures,
                               TaxRateRepository taxRates, Clock clock) {
        this.tours = tours;
        this.departures = departures;
        this.taxRates = taxRates;
        this.clock = clock;
    }

    public List<TourSummary> listAll() {
        return tours.findAll().stream().map(CatalogService::toSummary).toList();
    }

    public TourDetail getById(Long id) {
        Tour tour = requireTour(id);
        return CatalogService.toDetail(tour, departures.findByTourIdOrderByDepartureDateAsc(id));
    }

    public TourDetail createTour(TourRequest request) {
        String code = request.code() == null || request.code().isBlank()
                ? uniqueCode(Slugs.slugify(request.title()))
                : Slugs.slugify(request.code());
        if (tours.existsByCode(code)) {
            throw ApiException.conflict("TOUR_CODE_TAKEN", "A tour with code '%s' already exists".formatted(code));
        }

        Tour tour = new Tour();
        tour.setCode(code);
        apply(tour, request);
        tour.setStatus(TourStatus.DRAFT);
        Tour saved = tours.save(tour);
        return CatalogService.toDetail(saved, List.of());
    }

    public TourDetail updateTour(Long id, TourPatchRequest request) {
        Tour tour = requireTour(id);
        if (request.title() != null) {
            tour.setTitle(request.title().trim());
        }
        if (request.destination() != null) {
            tour.setDestination(request.destination().trim());
        }
        if (request.summary() != null) {
            tour.setSummary(request.summary());
        }
        if (request.description() != null) {
            tour.setDescription(request.description());
        }
        if (request.durationDays() != null) {
            tour.setDurationDays(request.durationDays());
        }
        if (request.inclusions() != null) {
            tour.setInclusions(request.inclusions());
        }
        if (request.exclusions() != null) {
            tour.setExclusions(request.exclusions());
        }
        if (request.heroImageUrl() != null) {
            tour.setHeroImageUrl(request.heroImageUrl());
        }
        return withDepartures(tour);
    }

    public TourDetail publish(Long id) {
        Tour tour = requireTour(id);
        boolean hasUpcoming = departures.existsByTourIdAndStatusAndDepartureDateGreaterThanEqual(
                id, DepartureStatus.SCHEDULED, today());
        if (!hasUpcoming) {
            throw ApiException.unprocessable("NO_UPCOMING_DEPARTURE",
                    "A tour needs at least one upcoming departure before it can be published");
        }
        tour.setStatus(TourStatus.PUBLISHED);
        return withDepartures(tour);
    }

    public TourDetail archive(Long id) {
        Tour tour = requireTour(id);
        tour.setStatus(TourStatus.ARCHIVED);
        return withDepartures(tour);
    }

    public DepartureResponse addDeparture(Long tourId, DepartureRequest request) {
        Tour tour = requireTour(tourId);
        validateDates(request.departureDate(), request.returnDate());
        if (request.departureDate().isBefore(today())) {
            throw ApiException.unprocessable("DEPARTURE_IN_PAST", "Departure date must not be in the past");
        }
        if (departures.existsByTourIdAndDepartureDate(tourId, request.departureDate())) {
            throw ApiException.conflict("DEPARTURE_DATE_TAKEN",
                    "A departure already exists for this tour on " + request.departureDate());
        }
        TaxRate taxRate = requireTaxRate(request.taxRateCode(), request.departureDate());

        TourDeparture departure = new TourDeparture();
        departure.setTour(tour);
        departure.setDepartureDate(request.departureDate());
        departure.setReturnDate(request.returnDate());
        departure.setCapacity(request.capacity());
        departure.setSeatsAvailable(request.capacity());
        departure.setPricePerSeat(MoneyUtils.scale(request.pricePerSeat()));
        departure.setTaxRate(taxRate);
        departure.setStatus(DepartureStatus.SCHEDULED);
        return CatalogService.toDeparture(departures.save(departure));
    }

    public DepartureResponse updateDeparture(Long departureId, DeparturePatchRequest request) {
        TourDeparture departure = departures.findById(departureId)
                .orElseThrow(() -> ApiException.notFound("DEPARTURE_NOT_FOUND", "Departure not found"));

        LocalDate newDepartureDate = request.departureDate() == null
                ? departure.getDepartureDate() : request.departureDate();
        LocalDate newReturnDate = request.returnDate() == null
                ? departure.getReturnDate() : request.returnDate();
        validateDates(newDepartureDate, newReturnDate);

        if (request.capacity() != null) {
            int sold = departure.getCapacity() - departure.getSeatsAvailable();
            if (request.capacity() < sold) {
                throw ApiException.unprocessable("CAPACITY_BELOW_SOLD",
                        "Capacity cannot be lower than the %d seats already sold".formatted(sold));
            }
            departure.setCapacity(request.capacity());
            departure.setSeatsAvailable(request.capacity() - sold);
        }
        departure.setDepartureDate(newDepartureDate);
        departure.setReturnDate(newReturnDate);

        if (request.pricePerSeat() != null) {
            departure.setPricePerSeat(MoneyUtils.scale(request.pricePerSeat()));
        }
        if (request.taxRateCode() != null) {
            departure.setTaxRate(requireTaxRate(request.taxRateCode(), newDepartureDate));
        }
        if (request.status() != null) {
            departure.setStatus(request.status());
        }
        return CatalogService.toDeparture(departure);
    }

    private void apply(Tour tour, TourRequest request) {
        tour.setTitle(request.title().trim());
        tour.setDestination(request.destination().trim());
        tour.setSummary(request.summary());
        tour.setDescription(request.description());
        tour.setDurationDays(request.durationDays());
        tour.setInclusions(request.inclusions());
        tour.setExclusions(request.exclusions());
        tour.setHeroImageUrl(request.heroImageUrl());
    }

    private TourDetail withDepartures(Tour tour) {
        List<TourDeparture> list = departures.findByTourIdOrderByDepartureDateAsc(tour.getId());
        return CatalogService.toDetail(tour, list);
    }

    private Tour requireTour(Long id) {
        return tours.findById(id)
                .orElseThrow(() -> ApiException.notFound("TOUR_NOT_FOUND", "Tour not found: " + id));
    }

    private TaxRate requireTaxRate(String code, LocalDate departureDate) {
        TaxRate taxRate = taxRates.findByCode(code.trim().toUpperCase(Locale.ROOT))
                .orElseThrow(() -> ApiException.notFound("TAX_RATE_NOT_FOUND", "Tax rate not found: " + code));
        if (!taxRate.isEffectiveOn(departureDate)) {
            throw ApiException.unprocessable("TAX_RATE_NOT_EFFECTIVE",
                    "Tax rate '%s' is not effective on %s".formatted(code, departureDate));
        }
        return taxRate;
    }

    private void validateDates(LocalDate departureDate, LocalDate returnDate) {
        if (returnDate.isBefore(departureDate)) {
            throw ApiException.unprocessable("INVALID_DATE_RANGE", "Return date cannot be before the departure date");
        }
    }

    private String uniqueCode(String base) {
        String candidate = base;
        int suffix = 2;
        while (tours.existsByCode(candidate)) {
            candidate = base + "-" + suffix++;
        }
        return candidate;
    }

    private LocalDate today() {
        return LocalDate.now(clock.withZone(FinancialYear.INDIA));
    }
}
