package com.boutiquetravel.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;

@Configuration
public class ClockConfig {

    /** All persisted instants are UTC; business dates (financial year) are resolved in Asia/Kolkata. */
    @Bean
    public Clock clock() {
        return Clock.systemUTC();
    }
}
