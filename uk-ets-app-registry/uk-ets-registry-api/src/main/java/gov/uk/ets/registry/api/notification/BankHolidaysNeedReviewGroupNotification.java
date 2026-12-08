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
import java.util.List;
import java.util.Set;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(callSuper = true)
public class BankHolidaysNeedReviewGroupNotification extends EmailNotification {

    private LocalDateTime runDateTime;
    private String sourceUrl;
    private List<LocalDate> holidays;
    private String subjectPrefix;

    @Builder
    public BankHolidaysNeedReviewGroupNotification(Set<String> recipients, GroupNotificationType type, LocalDateTime runDateTime,
                                                   String sourceUrl, List<LocalDate> holidays, String subjectPrefix) {
        super(recipients, type, null, null, null);
        this.runDateTime = runDateTime;
        this.sourceUrl = sourceUrl;
        this.holidays = holidays;
        this.subjectPrefix = subjectPrefix;
    }
}
