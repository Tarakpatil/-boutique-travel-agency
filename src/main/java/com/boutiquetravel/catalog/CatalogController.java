package com.boutiquetravel.catalog;

import com.boutiquetravel.common.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import static com.boutiquetravel.catalog.CatalogDtos.TourDetail;
import static com.boutiquetravel.catalog.CatalogDtos.TourSummary;

@Tag(name = "Catalog")
@RestController
@RequestMapping({"/api/v1/tours", "/api/tours"})
public class CatalogController {

    private final CatalogService catalogService;

    public CatalogController(CatalogService catalogService) {
        this.catalogService = catalogService;
    }

    @Operation(summary = "List published tours")
    @GetMapping
    public PageResponse<TourSummary> list(@PageableDefault(size = 12) Pageable pageable) {
        return catalogService.listPublished(pageable);
    }

    @Operation(summary = "Published tour with upcoming departures")
    @GetMapping("/{code}")
    public TourDetail get(@PathVariable String code) {
        return catalogService.getPublishedByCode(code);
    }
}

