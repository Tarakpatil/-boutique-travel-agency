package com.boutiquetravel.catalog;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public final class CatalogDtos {

    private CatalogDtos() {
    }

    public record TourRequest(
            @NotBlank @Size(max = 160) String title,
            @NotBlank @Size(max = 120) String destination,
            @Size(max = 60) String code,
            @Size(max = 500) String summary,
            @Size(max = 4000) String description,
            @Positive @Max(60) int durationDays,
            @Size(max = 2000) String inclusions,
            @Size(max = 2000) String exclusions,
            @Size(max = 500) String heroImageUrl
    ) {
    }

    public record TourPatchRequest(
            @Size(max = 160) String title,
            @Size(max = 120) String destination,
            @Size(max = 500) String summary,
            @Size(max = 4000) String description,
            @Positive @Max(60) Integer durationDays,
            @Size(max = 2000) String inclusions,
            @Size(max = 2000) String exclusions,
            @Size(max = 500) String heroImageUrl
    ) {
    }

    public record DepartureRequest(
            @NotNull @FutureOrPresent LocalDate departureDate,
            @NotNull LocalDate returnDate,
            @Min(1) @Max(60) int capacity,
            @NotNull @DecimalMin(value = "0.00") @Digits(integer = 10, fraction = 2) BigDecimal pricePerSeat,
            @NotBlank String taxRateCode
    ) {
    }

    public record DeparturePatchRequest(
            LocalDate departureDate,
            LocalDate returnDate,
            @Min(1) @Max(60) Integer capacity,
            @DecimalMin(value = "0.00") @Digits(integer = 10, fraction = 2) BigDecimal pricePerSeat,
            String taxRateCode,
            DepartureStatus status
    ) {
    }

    public record TourSummary(
            Long id,
            String code,
            String title,
            String destination,
            String summary,
            int durationDays,
            String heroImageUrl,
            TourStatus status
    ) {
    }

    public record TourDetail(
            Long id,
            String code,
            String title,
            String destination,
            String summary,
            String description,
            int durationDays,
            String inclusions,
            String exclusions,
            String heroImageUrl,
            TourStatus status,
            List<DepartureResponse> departures
    ) {
    }

    public record DepartureResponse(
            Long id,
            LocalDate departureDate,
            LocalDate returnDate,
            int capacity,
            int seatsAvailable,
            BigDecimal pricePerSeat,
            BigDecimal gstRate,
            String taxRateCode,
            DepartureStatus status,
            boolean soldOut
    ) {
    }
}
