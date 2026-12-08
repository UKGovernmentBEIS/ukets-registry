package gov.uk.ets.registry.api.notification.emailgeneration;

import freemarker.template.Configuration;
import gov.uk.ets.registry.api.common.DateUtils;
import gov.uk.ets.registry.api.common.mail.MailConfiguration;
import gov.uk.ets.registry.api.notification.NotificationProperties;
import gov.uk.ets.registry.api.notification.SendRegistryActivationCodeCompletedGroupNotification;
import gov.uk.ets.registry.api.notification.SendRegistryActivationCodeCompletedNotificationProperties;
import gov.uk.ets.registry.usernotifications.GroupNotification;
import lombok.RequiredArgsConstructor;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@RequiredArgsConstructor
public class SendRegistryActivationCodeCompletedEmailGenerator extends EmailGenerator {

    private final NotificationProperties notificationProperties;
    private final SendRegistryActivationCodeCompletedGroupNotification notification;
    private final Configuration freemarkerConfiguration;
    private final MailConfiguration mailConfiguration;

    private static final String TEMPLATE = "send-registry-activation-code-completed.ftl";

    @Override
    Map<String, Object> params() {
        final Map<String, Object> params = new HashMap<>();
        params.put("etrAddress", mailConfiguration.getEtrAddress());
        params.put("completedDate", Optional.ofNullable(notification.getCompletedDate()).map(DateUtils::prettyCalendarDate).orElse(""));
        params.put("userFullName", notification.getUserFullName());
        params.put("activationCode", notification.getActivationCode());
        params.put("applicationUrl", mailConfiguration.getApplicationUrl());

        return params;
    }

    @Override
    String htmlTemplate() {
        return mailConfiguration.getHtmlTemplatesFolder() + TEMPLATE;
    }

    @Override
    String textTemplate() {
        return mailConfiguration.getTextTemplatesFolder() + TEMPLATE;
    }

    @Override
    Configuration freemarkerConfiguration() {
        return freemarkerConfiguration;
    }

    @Override
    public GroupNotification generate() {
        SendRegistryActivationCodeCompletedNotificationProperties notificationProperties =
                this.notificationProperties.getSendRegistryActivationCodeCompleted();

        this.subject(new EmailSentence(notificationProperties.getSubject()));
        return notification.enrichWithEmailContext(super.generate());
    }
}
