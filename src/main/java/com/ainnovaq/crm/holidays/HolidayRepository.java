package com.ainnovaq.crm.holidays;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;
import java.util.List;

public interface HolidayRepository extends JpaRepository<Holiday, Long> {

    /**
     * Only the dates, in a single query. BusinessDayCalculator loads this once
     * per calculation and checks membership in memory, instead of running one
     * query per candidate day.
     */
    @Query("select h.date from Holiday h")
    List<LocalDate> findAllDates();
}
