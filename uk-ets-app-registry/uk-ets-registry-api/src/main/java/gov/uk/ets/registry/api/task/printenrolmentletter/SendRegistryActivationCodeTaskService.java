package gov.uk.ets.registry.api.task.printenrolmentletter;

import gov.uk.ets.registry.api.authz.ruleengine.Protected;
import gov.uk.ets.registry.api.authz.ruleengine.features.task.rules.assign.OnlySeniorOrJuniorRegistryAdminCanBeAssignedTaskRule;
import gov.uk.ets.registry.api.authz.ruleengine.features.task.rules.claim.OnlySeniorOrJuniorCanClaimTaskRule;
import gov.uk.ets.registry.api.authz.ruleengine.features.task.rules.complete.OnlyRegistryAdminCanCompleteTaskRule;
import gov.uk.ets.registry.api.common.model.services.PersistenceService;
import gov.uk.ets.registry.api.task.domain.Task;
import gov.uk.ets.registry.api.task.domain.types.RequestStateEnum;
import gov.uk.ets.registry.api.task.domain.types.RequestType;
import gov.uk.ets.registry.api.task.service.TaskEventService;
import gov.uk.ets.registry.api.task.service.TaskTypeService;
import gov.uk.ets.registry.api.task.web.model.SendRegistryActivationCodeTaskDetailsDTO;
import gov.uk.ets.registry.api.task.web.model.TaskCompleteResponse;
import gov.uk.ets.registry.api.task.web.model.TaskDetailsDTO;
import gov.uk.ets.registry.api.transaction.domain.type.TaskOutcome;
import gov.uk.ets.registry.api.user.domain.User;
import gov.uk.ets.registry.api.user.repository.UserRepository;
import gov.uk.ets.registry.usernotifications.EmitsGroupNotifications;
import gov.uk.ets.registry.usernotifications.GroupNotificationType;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Date;
import java.util.Set;

/**
 * Service for sending the registry activation code.
 */
@Service
@AllArgsConstructor
public class SendRegistryActivationCodeTaskService implements TaskTypeService<SendRegistryActivationCodeTaskDetailsDTO> {

    private final PersistenceService persistenceService;
    private final UserRepository userRepository;
    private final TaskEventService taskEventService;

    @Override
    public Set<RequestType> appliesFor() {
        return Set.of(RequestType.SEND_REGISTRY_ACTIVATION_CODE);
    }

    @Override
    public SendRegistryActivationCodeTaskDetailsDTO getDetails(TaskDetailsDTO taskDetailsDTO) {
        SendRegistryActivationCodeTaskDetailsDTO result = new SendRegistryActivationCodeTaskDetailsDTO(taskDetailsDTO);
        final User user = userRepository.findByUrid(taskDetailsDTO.getReferredUserURID());
        result.setEmail(user.getEmail());
        result.setActivationCode(user.getEnrolmentKey());
        return result;
    }

    @Protected({
            OnlyRegistryAdminCanCompleteTaskRule.class
    })
    @Override
    @Transactional
    @EmitsGroupNotifications({GroupNotificationType.SEND_REGISTRY_ACTIVATION_CODE_COMPLETED})
    public TaskCompleteResponse complete(SendRegistryActivationCodeTaskDetailsDTO taskDTO, TaskOutcome taskOutcome, String comment) {
        return defaultResponseBuilder(taskDTO).build();
    }

    @Protected({
            OnlySeniorOrJuniorCanClaimTaskRule.class
    })
    @Override
    public void checkForInvalidClaimantPermissions() {

    }

    @Protected({
            OnlySeniorOrJuniorRegistryAdminCanBeAssignedTaskRule.class,
    })
    @Override
    public void checkForInvalidAssignPermissions() {

    }

    @Transactional
    public Task create(User user, User initiator, Task parent) {
        Task task = new Task();
        Date initiationDate = new Date();
        task.setRequestId(persistenceService.getNextBusinessIdentifier(Task.class));
        task.setType(RequestType.SEND_REGISTRY_ACTIVATION_CODE);
        task.setInitiatedBy(initiator);
        task.setInitiatedDate(initiationDate);
        task.setUser(user);
        task.setStatus(RequestStateEnum.SUBMITTED_NOT_YET_APPROVED);
        task.setParentTask(parent);

        persistenceService.save(task);
        taskEventService.createAndPublishTaskAndAccountRequestEvent(task, initiator.getUrid());

        return task;
    }
}
