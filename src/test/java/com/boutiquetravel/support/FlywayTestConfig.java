package com.boutiquetravel.support;

import org.springframework.boot.autoconfigure.flyway.FlywayMigrationStrategy;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;

/**
 * Integration tests always start from an empty schema, then apply the real
 * migrations + dev seed so the tests exercise exactly what production gets.
 */
@TestConfiguration(proxyBeanMethods = false)
public class FlywayTestConfig {

    @Bean
    public FlywayMigrationStrategy cleanAndMigrate() {
        return flyway -> {
            flyway.clean();
            flyway.migrate();
        };
    }
}
