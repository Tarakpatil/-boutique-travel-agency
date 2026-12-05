package com.boutiquetravel.architecture;

import com.tngtech.archunit.core.domain.JavaClass;
import com.tngtech.archunit.core.domain.JavaField;
import com.tngtech.archunit.core.importer.ClassFileImporter;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

class DomainRulesTest {

    private static final Set<String> FLOATING_POINT = Set.of(
            "double", "float", "java.lang.Double", "java.lang.Float");

    @Test
    void moneyAndTaxCodeNeverUseFloatingPoint() {
        var classes = new ClassFileImporter().importPackages(
                "com.boutiquetravel.common.money",
                "com.boutiquetravel.common.gst",
                "com.boutiquetravel.invoice");

        List<String> offenders = new ArrayList<>();
        for (JavaClass javaClass : classes) {
            for (JavaField field : javaClass.getFields()) {
                if (FLOATING_POINT.contains(field.getRawType().getName())) {
                    offenders.add(javaClass.getName() + "#" + field.getName());
                }
            }
        }

        assertThat(offenders)
                .as("Money-bearing classes must use BigDecimal, never double/float")
                .isEmpty();
    }
}
