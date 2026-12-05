package com.boutiquetravel.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.cart")
public record CartProperties(int maxSeatsPerBooking) {

    public CartProperties {
        if (maxSeatsPerBooking <= 0) {
            maxSeatsPerBooking = 9;
        }
    }
}
