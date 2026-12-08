package gov.uk.ets.registry.api.transaction.domain.holiday;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BankHolidayEventDTO {

    private String title;
    private LocalDate date;
    private String notes;
    private boolean bunting;
}
