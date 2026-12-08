package gov.uk.ets.registry.api.account.web.model;

import lombok.Builder;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Builder
public class AccountRAContactOptionDTO {
    private String urid;
    private String firstName;
    private String lastName;
    private String alsoKnownAs;
}
