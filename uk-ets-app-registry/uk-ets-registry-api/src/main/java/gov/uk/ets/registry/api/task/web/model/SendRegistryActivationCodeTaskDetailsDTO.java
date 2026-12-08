package gov.uk.ets.registry.api.task.web.model;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class SendRegistryActivationCodeTaskDetailsDTO extends TaskDetailsDTO {

    private String email;
    private String activationCode;

    public SendRegistryActivationCodeTaskDetailsDTO(TaskDetailsDTO taskDetailsDTO) {
        super(taskDetailsDTO);
    }
}
