package gov.uk.ets.registry.api.notification.emailgeneration;

import freemarker.template.Configuration;
import gov.uk.ets.registry.api.common.mail.MailConfiguration;
import gov.uk.ets.registry.api.notification.BankHolidaysAddedGroupNotification;
import gov.uk.ets.registry.api.notification.BankHolidaysAddedNotificationProperties;
import gov.uk.ets.registry.api.notification.NotificationProperties;
import gov.uk.ets.registry.usernotifications.GroupNotification;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import java.util.HashMap;
import java.util.Map;

@RequiredArgsConstructor
public class BankHolidaysAddedEmailGenerator extends EmailGenerator {

    private final NotificationProperties notificationProperties;
    private final BankHolidaysAddedGroupNotification notification;
    private final Configuration freemarkerConfiguration;
    private final MailConfiguration mailConfiguration;

    private static final String E1_NEW_BANK_HOLIDAYS_ADDED = "e1-new-bank-holidays-added.ftl";

    @Override
    Map<String, Object> params() {
        final Map<String, Object> params = new HashMap<>();
        params.put("runDateTime", notification.getRunDateTime());
        params.put("sourceUrl", notification.getSourceUrl());
        params.put("addedCount", notification.getAddedCount());
        params.put("holidays", notification.getHolidays());
        params.put("latestHolidayDate", notification.getLatestHolidayDate());

        return params;
    }

    @Override
    String htmlTemplate() {
        return mailConfiguration.getHtmlTemplatesFolder() + E1_NEW_BANK_HOLIDAYS_ADDED;
    }

    @Override
    String textTemplate() {
        return mailConfiguration.getTextTemplatesFolder() + E1_NEW_BANK_HOLIDAYS_ADDED;
    }

    @Override
    Configuration freemarkerConfiguration() {
        return freemarkerConfiguration;
    }

    @Override
    public GroupNotification generate() {
        @Valid BankHolidaysAddedNotificationProperties bankHolidaysAddedNotificationProperties =
                notificationProperties.getBankHolidaysAdded();

        this.subject(new EmailSentence(bankHolidaysAddedNotificationProperties.getSubject(), notification.getSubjectPrefix())
        );
        return notification.enrichWithEmailContext(super.generate());
    }
}
