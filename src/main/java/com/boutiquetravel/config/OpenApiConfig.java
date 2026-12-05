package com.boutiquetravel.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    private static final String BEARER_SCHEME = "bearerAuth";

    @Bean
    public OpenAPI travelOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("Wayfarer Trails API")
                        .version("0.1.0")
                        .description("""
                                Backend for a boutique group-tour agency.

                                Stage 1 covers JWT authentication, the tour/departure catalog and the cart.
                                All monetary amounts are returned as decimal strings with scale 2 (INR).
                                Orders and GST invoices are added in Stage 2.""")
                        .license(new License().name("Proprietary")))
                .addSecurityItem(new SecurityRequirement().addList(BEARER_SCHEME))
                .components(new Components().addSecuritySchemes(BEARER_SCHEME, new SecurityScheme()
                        .name(BEARER_SCHEME)
                        .type(SecurityScheme.Type.HTTP)
                        .scheme("bearer")
                        .bearerFormat("JWT")));
    }
}
