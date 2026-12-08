package gov.uk.ets.registry.api.notification.emailgeneration;

import freemarker.template.Configuration;
import gov.uk.ets.registry.api.common.mail.MailConfiguration;
import gov.uk.ets.registry.api.notification.BankHolidaysUpdateFailedGroupNotification;
import gov.uk.ets.registry.api.notification.BankHolidaysUpdateFailedNotificationProperties;
import gov.uk.ets.registry.api.notification.NotificationProperties;
import gov.uk.ets.registry.usernotifications.GroupNotification;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import java.util.HashMap;
import java.util.Map;

@RequiredArgsConstructor
public class BankHolidaysUpdateFailedEmailGenerator extends EmailGenerator {

    private final NotificationProperties notificationProperties;
    private final BankHolidaysUpdateFailedGroupNotification notification;
    private final Configuration freemarkerConfiguration;
    private final MailConfiguration mailConfiguration;

    private static final String E2_BANK_HOLIDAYS_UPDATE_FAILED = "e2-bank-holidays-update-failed.ftl";

    @Override
    Map<String, Object> params() {
        final Map<String, Object> params = new HashMap<>();
        params.put("runDateTime", notification.getRunDateTime());
        params.put("sourceUrl", notification.getSourceUrl());
        params.put("errorMessage", notification.getErrorMessage());
        params.put("latestHolidayDate", notification.getLatestHolidayDate());

        return params;
    }

    @Override
    String htmlTemplate() {
        return mailConfiguration.getHtmlTemplatesFolder() + E2_BANK_HOLIDAYS_UPDATE_FAILED;
    }

    @Override
    String textTemplate() {
        return mailConfiguration.getTextTemplatesFolder() + E2_BANK_HOLIDAYS_UPDATE_FAILED;
    }

    @Override
    Configuration freemarkerConfiguration() {
        return freemarkerConfiguration;
    }

    @Override
    public GroupNotification generate() {
        @Valid BankHolidaysUpdateFailedNotificationProperties bankHolidaysUpdateFailedNotificationProperties =
                notificationProperties.getBankHolidaysUpdateFailed();

        this.subject(new EmailSentence(bankHolidaysUpdateFailedNotificationProperties.getSubject(), notification.getSubjectPrefix())
        );
        return notification.enrichWithEmailContext(super.generate());
    }
}
