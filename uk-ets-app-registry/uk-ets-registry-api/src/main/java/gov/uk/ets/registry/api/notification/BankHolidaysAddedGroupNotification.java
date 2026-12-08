package gov.uk.ets.registry.api.notification;

import gov.uk.ets.registry.api.transaction.domain.holiday.BankHolidayEventDTO;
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
public class BankHolidaysAddedGroupNotification extends EmailNotification {

    private LocalDateTime runDateTime;
    private String sourceUrl;
    private Long addedCount;
    private LocalDate latestHolidayDate;
    private List<BankHolidayEventDTO> holidays;
    private String subjectPrefix;

    @Builder
    public BankHolidaysAddedGroupNotification(Set<String> recipients, GroupNotificationType type, LocalDateTime runDateTime,
                                              String sourceUrl, Long addedCount, LocalDate latestHolidayDate,
                                              List<BankHolidayEventDTO> holidays, String subjectPrefix) {
        super(recipients, type, null, null, null);
        this.runDateTime = runDateTime;
        this.sourceUrl = sourceUrl;
        this.addedCount = addedCount;
        this.latestHolidayDate = latestHolidayDate;
        this.holidays = holidays;
        this.subjectPrefix = subjectPrefix;
    }
}
