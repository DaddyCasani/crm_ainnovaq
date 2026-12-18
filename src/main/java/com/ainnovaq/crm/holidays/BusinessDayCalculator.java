package com.ainnovaq.crm.holidays;

import org.springframework.stereotype.Component;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.HashSet;
import java.util.Set;

@Component
public class BusinessDayCalculator {

    private final HolidayRepository holidayRepository;

    public BusinessDayCalculator(HolidayRepository holidayRepository) {
        this.holidayRepository = holidayRepository;
    }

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
