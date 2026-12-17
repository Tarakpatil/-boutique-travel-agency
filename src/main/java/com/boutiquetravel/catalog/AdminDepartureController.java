package com.boutiquetravel.catalog;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@Tag(name = "Admin - Departures")
@RestController
@RequestMapping({"/api/v1/admin/departures", "/api/admin/departures"})
@PreAuthorize("hasRole('ADMIN')")
public class AdminDepartureController {
    private final TourDepartureRepository departures;

    public AdminDepartureController(TourDepartureRepository departures) {
        this.departures = departures;
    }

    @Operation(summary = "List departures (admin)")
    @GetMapping
    public List<DepartureAdminRow> list() {
        return departures.findAllWithTour().stream().map(d -> new DepartureAdminRow(
                d.getId(), d.getTour().getId(), d.getTour().getCode(), d.getTour().getTitle(),
                d.getDepartureDate().toString(), d.getReturnDate().toString(), d.getCapacity(),
                d.getSeatsAvailable(), d.getPricePerSeat(), d.getTaxRate().getCode(), d.getStatus().name()
        )).toList();
    }

    public record DepartureAdminRow(Long id, Long tourId, String tourCode, String tourTitle,
                                    String departureDate, String returnDate, int capacity, int seatsAvailable,
                                    java.math.BigDecimal pricePerSeat, String taxRateCode, String status) {}
}
