package gov.uk.ets.registry.api.transaction.domain.holiday;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BankHolidayResponseDTO {

    @JsonProperty("england-and-wales")
    private DivisionDTO englandAndWales;
}
