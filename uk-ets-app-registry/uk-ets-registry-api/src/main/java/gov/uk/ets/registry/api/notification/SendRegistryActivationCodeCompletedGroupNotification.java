package gov.uk.ets.registry.api.notification;

import gov.uk.ets.registry.usernotifications.GroupNotificationType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.Date;
import java.util.Set;

@EqualsAndHashCode(callSuper = true)
@NoArgsConstructor
@AllArgsConstructor
@Getter
@Setter
public class SendRegistryActivationCodeCompletedGroupNotification extends EmailNotification {

    private String userFullName;
    private Date completedDate;
    private String activationCode;

    @Builder
    public SendRegistryActivationCodeCompletedGroupNotification(Set<String> recipients,
                                                                GroupNotificationType type,
                                                                String userFullName,
                                                                Date completedDate,
                                                                String activationCode) {
        super(recipients, type, null, null, null);
        this.userFullName = userFullName;
        this.completedDate = completedDate;
        this.activationCode = activationCode;
    }
}
