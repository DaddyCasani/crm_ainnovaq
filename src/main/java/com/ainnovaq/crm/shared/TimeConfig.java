package com.ainnovaq.crm.shared;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;
import java.time.ZoneId;

/**
 * The single source of "what day is it" for business rules (deadlines, at-risk alerts).
 *
 * Calendar dates depend on the time zone: at 8 p.m. in Lima it is already "tomorrow" in UTC.
 * Using LocalDate.now() would take the zone of whatever server runs the app, so the same
 * dispatch could get a different deadline in development (Lima) and in a cloud server (UTC).
 * Services receive this Clock and call LocalDate.now(clock) instead.
 *
 * Not needed for Instant.now(): an Instant is an exact moment and does not depend on a zone.
 */
@Configuration
public class TimeConfig {

    @Bean
    public Clock businessClock(@Value("${app.timezone}") String timezone) {
        return Clock.system(ZoneId.of(timezone));
    }
}
