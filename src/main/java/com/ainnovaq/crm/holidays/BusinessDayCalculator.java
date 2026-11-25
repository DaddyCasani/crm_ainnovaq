package com.ainnovaq.crm.holidays;

import org.springframework.stereotype.Component;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.Set;

/**
 * Reusable business-day arithmetic, exposed for other modules (e.g. a future
 * Despacho module) to depend on directly. Lives in this module's base
 * package on purpose, so it counts as public API under Spring Modulith.
 */
@Component
public class BusinessDayCalculator {

    private final HolidayRepository holidayRepository;

    public BusinessDayCalculator(HolidayRepository holidayRepository) {
        this.holidayRepository = holidayRepository;
    }

    /**
     * Counts forward from the day AFTER startDate, skipping Sundays and
     * holidays, until businessDays valid days have been counted. Saturdays
     * count as business days.
     */
    public LocalDate calculateDueDate(LocalDate startDate, int businessDays) {
        Set<LocalDate> holidays = new HashSet<>(holidayRepository.findAllDates());

        LocalDate date = startDate;
        int counted = 0;
        while (counted < businessDays) {
            date = date.plusDays(1);
            if (date.getDayOfWeek() != DayOfWeek.SUNDAY && !holidays.contains(date)) {
                counted++;
            }
        }
        return date;
    }
}
