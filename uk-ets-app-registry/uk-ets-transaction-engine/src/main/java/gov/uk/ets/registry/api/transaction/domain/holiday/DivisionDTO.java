package gov.uk.ets.registry.api.transaction.domain.holiday;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DivisionDTO {

    private String division;
    private List<BankHolidayEventDTO> events;
}
