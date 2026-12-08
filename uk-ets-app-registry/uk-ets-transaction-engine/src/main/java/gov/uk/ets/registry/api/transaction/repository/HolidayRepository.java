package gov.uk.ets.registry.api.transaction.repository;

import gov.uk.ets.registry.api.transaction.domain.Holiday;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Date;
import java.util.List;

/**
 * Repository for Bank Holidays.
 */
public interface HolidayRepository extends JpaRepository<Holiday, Long> {

    /**
     * Selects banks holidays that their date is after a specific date.
     * @param date is the date specified
     * @return List of bank holidays that meet the criteria.
     */
    @Query(value = "select holiday from Holiday holiday where " +
            "holiday.date >= :date")
    List<Holiday> findByDateEqualsOrAfter(@Param("date") Date date);

    @Query(value = "select max (holiday.date) from Holiday holiday ")
    Date findLatestHolidayDate();
}
