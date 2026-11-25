package com.ainnovaq.crm;

import com.ainnovaq.crm.contractedservices.ContractedServiceService;
import com.ainnovaq.crm.contractedservices.dto.ContractedServiceResponse;
import com.ainnovaq.crm.contractedservices.dto.CreateContractedServiceRequest;
import com.ainnovaq.crm.shared.TimeConfig;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.JdbcTemplate;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Proves that business dates come from the injected Clock (Lima), not from the server's own
 * clock/zone. Runs against the dev database, so the row it creates is deleted afterwards.
 */
@SpringBootTest
class BusinessClockTests {

    private static final ZoneId LIMA = ZoneId.of("America/Lima");

    /**
     * Friday 9 Oct 2026, 8 p.m. in Lima = Saturday 10 Oct, 01:00 in UTC.
     * The "wrong" calendar day (UTC) and the right one (Lima) are different days.
     */
    @TestConfiguration
    static class FixedClockConfig {
        @Bean
        @Primary
        Clock fixedClock() {
            return Clock.fixed(Instant.parse("2026-10-10T01:00:00Z"), LIMA);
        }
    }

    @Autowired
    private ContractedServiceService contractedServiceService;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private Long createdServiceId;

    @AfterEach
    void cleanUp() {
        if (createdServiceId != null) {
            jdbcTemplate.update("DELETE FROM contracted_services WHERE id = ?", createdServiceId);
        }
    }

    @Test
    void serviceDeadlineAndCodeYearUseTheInjectedClock() {
        ContractedServiceResponse created = contractedServiceService.create(
                new CreateContractedServiceRequest(2L, "Business clock test service", 1));
        createdServiceId = created.id();

        // 1 business day after Friday 9 Oct is Saturday 10 Oct (Saturdays count).
        // If the code had used the UTC date (Saturday), the result would be Monday 12 Oct.
        assertThat(created.promisedDate()).isEqualTo(LocalDate.of(2026, 10, 10));
        assertThat(created.code()).startsWith("SRV-2026-");
    }

    @Test
    void businessClockBeanUsesTheConfiguredZone() {
        Clock clock = new TimeConfig().businessClock("America/Lima");

        assertThat(clock.getZone()).isEqualTo(LIMA);
    }
}
