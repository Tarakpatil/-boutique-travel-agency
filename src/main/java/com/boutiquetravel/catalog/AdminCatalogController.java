package com.boutiquetravel.catalog;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

import static com.boutiquetravel.catalog.CatalogDtos.DeparturePatchRequest;
import static com.boutiquetravel.catalog.CatalogDtos.DepartureRequest;
import static com.boutiquetravel.catalog.CatalogDtos.DepartureResponse;
import static com.boutiquetravel.catalog.CatalogDtos.TourDetail;
import static com.boutiquetravel.catalog.CatalogDtos.TourPatchRequest;
import static com.boutiquetravel.catalog.CatalogDtos.TourRequest;
import static com.boutiquetravel.catalog.CatalogDtos.TourSummary;

@Tag(name = "Admin - Catalog")
@RestController
@RequestMapping({"/api/v1/admin", "/api/admin"})
@PreAuthorize("hasRole('ADMIN')")
public class AdminCatalogController {

    private final AdminCatalogService adminCatalogService;

    public AdminCatalogController(AdminCatalogService adminCatalogService) {
        this.adminCatalogService = adminCatalogService;
    }

    @Operation(summary = "List all tours, including drafts")
    @GetMapping("/tours")
    public List<TourSummary> list() {
        return adminCatalogService.listAll();
    }

    @Operation(summary = "Get a tour by id")
    @GetMapping("/tours/{id}")
    public TourDetail get(@PathVariable Long id) {
        return adminCatalogService.getById(id);
    }

    @Operation(summary = "Create a draft tour")
    @PostMapping("/tours")
    @ResponseStatus(HttpStatus.CREATED)
    public TourDetail create(@Valid @RequestBody TourRequest request) {
        return adminCatalogService.createTour(request);
    }

    @Operation(summary = "Update tour marketing content")
    @PatchMapping("/tours/{id}")
    public TourDetail update(@PathVariable Long id, @Valid @RequestBody TourPatchRequest request) {
        return adminCatalogService.updateTour(id, request);
    }

    @Operation(summary = "Publish a tour (requires an upcoming departure)")
    @PostMapping("/tours/{id}/publish")
    public TourDetail publish(@PathVariable Long id) {
        return adminCatalogService.publish(id);
    }

    @Operation(summary = "Archive a tour")
    @PostMapping("/tours/{id}/archive")
    public TourDetail archive(@PathVariable Long id) {
        return adminCatalogService.archive(id);
    }

    @Operation(summary = "Add a dated departure with capacity and per-seat price")
    @PostMapping("/tours/{id}/departures")
    @ResponseStatus(HttpStatus.CREATED)
    public DepartureResponse addDeparture(@PathVariable Long id,
                                          @Valid @RequestBody DepartureRequest request) {
        return adminCatalogService.addDeparture(id, request);
    }

    @Operation(summary = "Update capacity, price, tax rate, dates or status of a departure")
    @PatchMapping("/departures/{departureId}")
    public DepartureResponse updateDeparture(@PathVariable Long departureId,
                                             @Valid @RequestBody DeparturePatchRequest request) {
        return adminCatalogService.updateDeparture(departureId, request);
    }
}

