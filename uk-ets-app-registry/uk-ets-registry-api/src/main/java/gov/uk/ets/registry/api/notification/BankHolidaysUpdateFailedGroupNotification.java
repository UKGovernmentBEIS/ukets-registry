package gov.uk.ets.registry.api.notification;

import gov.uk.ets.registry.usernotifications.GroupNotificationType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.EqualsAndHashCode;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Set;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(callSuper = true)
public class BankHolidaysUpdateFailedGroupNotification extends EmailNotification {

    private LocalDateTime runDateTime;
    private String sourceUrl;
    private String errorMessage;
    private LocalDate latestHolidayDate;
    private String subjectPrefix;

    @Builder
    public BankHolidaysUpdateFailedGroupNotification(Set<String> recipients, GroupNotificationType type, LocalDateTime runDateTime,
                                                     String sourceUrl, String errorMessage, LocalDate latestHolidayDate, String subjectPrefix) {
        super(recipients, type, null, null, null);
        this.runDateTime = runDateTime;
        this.sourceUrl = sourceUrl;
        this.errorMessage = errorMessage;
        this.latestHolidayDate = latestHolidayDate;
        this.subjectPrefix = subjectPrefix;
    }
}
