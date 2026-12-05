package com.boutiquetravel.common;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class SlugsTest {

    @Test
    void buildsUrlFriendlyCodes() {
        assertThat(Slugs.slugify("Kerala Backwaters & Spice Hills")).isEqualTo("kerala-backwaters-spice-hills");
        assertThat(Slugs.slugify("  Ladakh -- Grand Circuit! ")).isEqualTo("ladakh-grand-circuit");
        assertThat(Slugs.slugify("Meghalaya")).isEqualTo("meghalaya");
    }

    @Test
    void fallsBackToTourForBlankInput() {
        assertThat(Slugs.slugify(null)).isEqualTo("tour");
        assertThat(Slugs.slugify("   ")).isEqualTo("tour");
        assertThat(Slugs.slugify("!!!")).isEqualTo("tour");
    }
}
