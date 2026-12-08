package gov.uk.ets.registry.api.user.notification;

import gov.uk.ets.registry.api.notification.GroupNotificationClient;
import gov.uk.ets.registry.api.notification.SendRegistryActivationCodeCompletedGroupNotification;
import gov.uk.ets.registry.api.task.web.model.SendRegistryActivationCodeTaskDetailsDTO;
import gov.uk.ets.registry.usernotifications.EmitsGroupNotifications;
import gov.uk.ets.registry.usernotifications.GroupNotificationType;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.aspectj.lang.JoinPoint;
import org.aspectj.lang.annotation.AfterReturning;
import org.aspectj.lang.annotation.Aspect;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.Set;

@Component
@Aspect
@Order(2)
@RequiredArgsConstructor
public class SendRegistryActivationCodeCompletedAppliance {

    private final GroupNotificationClient groupNotificationClient;

    /**
     * This aspect processing method is responsible for applying business logic if the underlying conditions are met.
     * <ul>
     *     <li>Method was annotated with {@link EmitsGroupNotifications}</li>
     *     <li>One of the following {@link GroupNotificationType} were
     *     used:<br> {@link GroupNotificationType#SEND_REGISTRY_ACTIVATION_CODE_COMPLETED}</li>
     * </ul>
     *
     * @param joinPoint                         the joint point
     * @param emitsGroupNotificationsAnnotation the annotation
     * @param result                            the result of the intercepted method
     */

    @AfterReturning(
            value = "@annotation(emitsGroupNotificationsAnnotation)",
            returning = "result")
    public void apply(JoinPoint joinPoint,
                      @NotNull EmitsGroupNotifications emitsGroupNotificationsAnnotation,
                      Object result) {

        for (GroupNotificationType groupNotificationType : emitsGroupNotificationsAnnotation.value()) {
            if (GroupNotificationType.SEND_REGISTRY_ACTIVATION_CODE_COMPLETED.equals(groupNotificationType)
                    && gov.uk.ets.registry.api.transaction.domain.type.TaskOutcome.APPROVED.equals(joinPoint.getArgs()[1])) {
                SendRegistryActivationCodeTaskDetailsDTO taskDetailsDTO =
                        (SendRegistryActivationCodeTaskDetailsDTO) joinPoint.getArgs()[0];
                final SendRegistryActivationCodeCompletedGroupNotification notification =
                        SendRegistryActivationCodeCompletedGroupNotification.builder()
                                .recipients(Set.of(taskDetailsDTO.getEmail()))
                                .type(groupNotificationType)
                                .userFullName(createUserFullName(taskDetailsDTO))
                                .completedDate(taskDetailsDTO.getCompletedDate())
                                .activationCode(taskDetailsDTO.getActivationCode())
                                .build();
                groupNotificationClient.emitGroupNotification(notification);
            }
        }
    }

    private String createUserFullName(SendRegistryActivationCodeTaskDetailsDTO taskDetailsDTO) {
        return taskDetailsDTO.getReferredUserFirstName() + ' ' + taskDetailsDTO.getReferredUserLastName();
    }
}
