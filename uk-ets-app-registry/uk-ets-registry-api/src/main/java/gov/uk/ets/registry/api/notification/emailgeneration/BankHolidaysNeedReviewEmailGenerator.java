package gov.uk.ets.registry.api.notification.emailgeneration;

import freemarker.template.Configuration;
import gov.uk.ets.registry.api.common.mail.MailConfiguration;
import gov.uk.ets.registry.api.notification.BankHolidaysNeedReviewGroupNotification;
import gov.uk.ets.registry.api.notification.BankHolidaysNeedReviewNotificationProperties;
import gov.uk.ets.registry.api.notification.NotificationProperties;
import gov.uk.ets.registry.usernotifications.GroupNotification;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

import java.util.HashMap;
import java.util.Map;

@RequiredArgsConstructor
public class BankHolidaysNeedReviewEmailGenerator extends EmailGenerator {

    private final NotificationProperties notificationProperties;
    private final BankHolidaysNeedReviewGroupNotification notification;
    private final Configuration freemarkerConfiguration;
    private final MailConfiguration mailConfiguration;

    private static final String E4_BANK_HOLIDAYS_NEED_REVIEW = "e4-bank-holidays-need-review.ftl";

    @Override
    Map<String, Object> params() {
        final Map<String, Object> params = new HashMap<>();
        params.put("runDateTime", notification.getRunDateTime());
        params.put("sourceUrl", notification.getSourceUrl());
        params.put("holidays", notification.getHolidays());

        return params;
    }

    @Override
    String htmlTemplate() {
        return mailConfiguration.getHtmlTemplatesFolder() + E4_BANK_HOLIDAYS_NEED_REVIEW;
    }

    @Override
    String textTemplate() {
        return mailConfiguration.getTextTemplatesFolder() + E4_BANK_HOLIDAYS_NEED_REVIEW;
    }

    @Override
    Configuration freemarkerConfiguration() {
        return freemarkerConfiguration;
    }

    @Override
    public GroupNotification generate() {
        @Valid BankHolidaysNeedReviewNotificationProperties bankHolidaysNeedReviewNotificationProperties =
                notificationProperties.getBankHolidaysNeedReview();

        this.subject(new EmailSentence(bankHolidaysNeedReviewNotificationProperties.getSubject(), notification.getSubjectPrefix())
        );
        return notification.enrichWithEmailContext(super.generate());
    }
}
