package gov.uk.ets.registry.api.transaction.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import gov.uk.ets.registry.api.notification.BankHolidaysAddedGroupNotification;
import gov.uk.ets.registry.api.notification.BankHolidaysNeedReviewGroupNotification;
import gov.uk.ets.registry.api.notification.BankHolidaysUpdateFailedGroupNotification;
import gov.uk.ets.registry.api.notification.GroupNotificationClient;
import gov.uk.ets.registry.api.transaction.domain.Holiday;
import gov.uk.ets.registry.api.transaction.domain.holiday.BankHolidayEventDTO;
import gov.uk.ets.registry.api.transaction.domain.holiday.BankHolidayResponseDTO;
import gov.uk.ets.registry.api.transaction.repository.HolidayRepository;
import gov.uk.ets.registry.usernotifications.GroupNotificationType;
import lombok.RequiredArgsConstructor;
import lombok.extern.log4j.Log4j2;
import net.javacrumbs.shedlock.spring.annotation.SchedulerLock;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.retry.support.RetryTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import java.net.URI;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Comparator;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@Log4j2
@RequiredArgsConstructor
@ConditionalOnProperty(name = "bank.holidays.sync.enabled", havingValue = "true")
public class BankHolidaysSyncScheduler {

    private static final String LOG_TAG = "[BANK-HOLIDAYS-SYNC]";
    private static final List<String> NON_PROD_ENVS = List.of("int", "e2e", "prf", "stg", "qa1", "qa2", "rel");

    @Value("${application.url}")
    private String applicationUrl;
    @Value("${bank.holidays.sync.url}")
    private String bankHolidaysSyncUrl;
    @Value("#{'${mail.integration.notification.address}'.split(';')}")
    private Set<String> registryAdminsAddresses;

    private final HolidayRepository holidayRepository;
    private final GroupNotificationClient groupNotificationClient;
    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper;

    /**
     * Synchronizes Registry's internal UK Bank Holiday table with JSON announced by GDS via gov.uk
     */
    @Transactional
    @SchedulerLock(name = "bankHolidaysSyncSchedulerLock", lockAtLeastFor = "500ms")
    @Scheduled(cron = "${scheduler.bank.holidays.sync.start}", zone = "UTC")
    public void synchronize() {

        final Instant startInstant = Instant.now();
        log.info("{} Job started at {} (UTC) | Source URL: {}", LOG_TAG, startInstant, bankHolidaysSyncUrl);

        final LocalDateTime now = LocalDateTime.now(ZoneId.of("Europe/London"));
        final LocalDate localDateNow = LocalDate.now(ZoneId.of("UTC"));
        try {
            ResponseEntity<String> response = fetchFeedWithRetry();
            if (response.getStatusCode().equals(HttpStatus.OK) && response.getBody() != null) {
                final String jsonBody = response.getBody();
                final BankHolidayResponseDTO bankHolidayResponse = objectMapper.readValue(jsonBody, BankHolidayResponseDTO.class);
                if (bankHolidayResponse.getEnglandAndWales() != null) {
                    final List<BankHolidayEventDTO> events = bankHolidayResponse.getEnglandAndWales().getEvents();
                    log.info("{} Feed read successfully | HTTP Status: {} | Total England & Wales events received: {}",
                            LOG_TAG, response.getStatusCode().value(), events == null ? 0 : events.size());
                    if (validateEvents(events)) {
                        final Map<LocalDate, BankHolidayEventDTO> incomingHolidaysMap = events.stream()
                                .filter(event -> event.getDate().isEqual(localDateNow) || event.getDate().isAfter(localDateNow))
                                .collect(Collectors.toMap(BankHolidayEventDTO::getDate, Function.identity(),
                                        (existing, replacement) -> existing));
                        final Map<LocalDate, Holiday> existingHolidaysMap = holidayRepository.findByDateEqualsOrAfter(convertToDate(localDateNow)).stream()
                                .collect(Collectors.toMap(
                                        holiday -> convertToLocalDate(holiday.getDate()),
                                        Function.identity(),
                                        (existing, replacement) -> existing
                                ));

                        final Map<LocalDate, BankHolidayEventDTO> holidaysToBeSavedMap = incomingHolidaysMap.entrySet().stream()
                                .filter(entry -> !existingHolidaysMap.containsKey(entry.getKey()))
                                .collect(Collectors.toMap(Map.Entry::getKey, Map.Entry::getValue,
                                        (existing, replacement) -> existing));

                        if (!holidaysToBeSavedMap.isEmpty()) {
                            final Set<Holiday> holidays = holidaysToBeSavedMap.keySet().stream()
                                    .map(this::convertToDate)
                                    .map(this::convertToHoliday)
                                    .collect(Collectors.toSet());
                            holidayRepository.saveAll(holidays);
                            final LocalDate latestHolidayDate = convertToLocalDate(holidayRepository.findLatestHolidayDate());
                            groupNotificationClient.emitGroupNotification(buildHolidaysAddedNotification(now, holidaysToBeSavedMap.values().stream().toList(),
                                    latestHolidayDate));
                            log.info("{} Email sent | Type: {} | Sent at: {} (UK time)",
                                    LOG_TAG, GroupNotificationType.E1_NEW_BANK_HOLIDAYS_ADDED, LocalDateTime.now(ZoneId.of("UTC")));
                            holidaysToBeSavedMap.values().forEach(event ->
                                    log.info("{} Holiday date inserted: {} ({})", LOG_TAG, event.getDate(), event.getTitle()));
                        } else log.info("{} Bank holidays up to date", LOG_TAG);

                        List<Holiday> allDatesForReview = existingHolidaysMap.entrySet().stream()
                                .filter(entry -> !incomingHolidaysMap.containsKey(entry.getKey()))
                                .map(Map.Entry::getValue)
                                .toList();

                        allDatesForReview.forEach(h -> log.warn("{} Date for review: {} | E4 already sent: {}",
                                LOG_TAG, convertToLocalDate(h.getDate()), h.isReviewEmailSent()));

                        Map<Date, Holiday> holidayToBeReviewedMap = allDatesForReview.stream()
                                .filter(holiday -> !holiday.isReviewEmailSent())
                                .collect(Collectors.toMap(Holiday::getDate, Function.identity()));

                        if (!holidayToBeReviewedMap.isEmpty()) {
                            groupNotificationClient.emitGroupNotification(buildHolidaysNeedReviewNotification(now, holidayToBeReviewedMap.keySet()));
                            holidayToBeReviewedMap.values()
                                    .forEach(holiday -> holiday.setReviewEmailSent(true));
                            holidayToBeReviewedMap.values().forEach(h ->
                                    log.info("{} Review email flag set to true for date: {}", LOG_TAG, convertToLocalDate(h.getDate())));
                        } else log.info("{} No existing Bank holidays to review", LOG_TAG);
                        Instant endInstant = Instant.now();
                        long durationMs = Duration.between(startInstant, endInstant).toMillis();
                        log.info("{} Job finished at {} (UTC) | Duration: {} ms | Dates inserted: {} | Dates for review: {}",
                                LOG_TAG, endInstant, durationMs, holidaysToBeSavedMap.size(), allDatesForReview.size());
                    } else {
                        final LocalDate latestHolidayDate = convertToLocalDate(holidayRepository.findLatestHolidayDate());
                        groupNotificationClient.emitGroupNotification(buildHolidaysUpdateFailedNotification(now,
                                "Invalid JSON format, bank holiday date missing", latestHolidayDate));
                        log.error("{} Invalid JSON format, bank holiday date missing", LOG_TAG);
                    }
                } else {
                    final LocalDate latestHolidayDate = convertToLocalDate(holidayRepository.findLatestHolidayDate());
                    groupNotificationClient.emitGroupNotification(buildHolidaysUpdateFailedNotification(now,
                            "Invalid JSON format, England and Wales bank holidays are missing", latestHolidayDate));
                    log.error("{} Invalid JSON format, England and Wales bank holidays are missing", LOG_TAG);
                }
            } else {
                final LocalDate latestHolidayDate = convertToLocalDate(holidayRepository.findLatestHolidayDate());
                groupNotificationClient.emitGroupNotification(buildHolidaysUpdateFailedNotification(now,
                        "Invalid response status " + response.getStatusCode(), latestHolidayDate));
                log.error("{} Unexpected response status: {}", LOG_TAG, response.getStatusCode());
            }
        } catch (RestClientException restClientException) {
            final LocalDate latestHolidayDate = convertToLocalDate(holidayRepository.findLatestHolidayDate());
            groupNotificationClient.emitGroupNotification(buildHolidaysUpdateFailedNotification(now,
                    restClientException.getMessage(), latestHolidayDate));
            log.error("{} Rest client exception: {}", LOG_TAG, restClientException.getMessage());
        } catch (JsonProcessingException jsonProcessingException) {
            final LocalDate latestHolidayDate = convertToLocalDate(holidayRepository.findLatestHolidayDate());
            groupNotificationClient.emitGroupNotification(buildHolidaysUpdateFailedNotification(now,
                    jsonProcessingException.getMessage(), latestHolidayDate));
            log.error("{} Json processing exception: {}", LOG_TAG, jsonProcessingException.getMessage());
        }
    }

    private ResponseEntity<String> fetchFeedWithRetry() {
        RetryTemplate retryTemplate = RetryTemplate.builder()
                .maxAttempts(4)
                .exponentialBackoff(1000, 2.0, 10000)
                .retryOn(RestClientException.class)
                .build();

        return retryTemplate.execute(context -> {
            if (context.getRetryCount() > 0) {
                log.warn("{} Retry attempt #{} for {}", LOG_TAG, context.getRetryCount(), bankHolidaysSyncUrl);
            }
            return restTemplate.getForEntity(bankHolidaysSyncUrl, String.class);
        });
    }

    private BankHolidaysAddedGroupNotification buildHolidaysAddedNotification(LocalDateTime runDateTime,
                                                                              List<BankHolidayEventDTO> holidayEvents,
                                                                              LocalDate latestHolidayDate) {
        return BankHolidaysAddedGroupNotification.builder()
                .type(GroupNotificationType.E1_NEW_BANK_HOLIDAYS_ADDED)
                .recipients(registryAdminsAddresses)
                .subjectPrefix(getEnvPrefix())
                .runDateTime(runDateTime)
                .sourceUrl(bankHolidaysSyncUrl)
                .addedCount((long) holidayEvents.size())
                .holidays(holidayEvents.stream().sorted(Comparator.comparing(BankHolidayEventDTO::getDate)).toList())
                .latestHolidayDate(getLatestHoliday(holidayEvents, latestHolidayDate))
                .build();
    }


    private BankHolidaysUpdateFailedGroupNotification buildHolidaysUpdateFailedNotification(LocalDateTime runDateTime,
                                                                                            String error, LocalDate latestHolidayDate) {
        return BankHolidaysUpdateFailedGroupNotification.builder()
                .type(GroupNotificationType.E2_BANK_HOLIDAYS_UPDATE_FAILED)
                .recipients(registryAdminsAddresses)
                .subjectPrefix(getEnvPrefix())
                .runDateTime(runDateTime)
                .sourceUrl(bankHolidaysSyncUrl)
                .errorMessage(error)
                .latestHolidayDate(latestHolidayDate)
                .build();
    }

    private BankHolidaysNeedReviewGroupNotification buildHolidaysNeedReviewNotification(LocalDateTime runDateTime, Set<Date> holidays) {
        return BankHolidaysNeedReviewGroupNotification.builder()
                .type(GroupNotificationType.E4_BANK_HOLIDAYS_NEED_REVIEW)
                .recipients(registryAdminsAddresses)
                .subjectPrefix(getEnvPrefix())
                .runDateTime(runDateTime)
                .sourceUrl(bankHolidaysSyncUrl)
                .holidays(holidays.stream().map(this::convertToLocalDate)
                        .sorted(Comparator.naturalOrder()).toList())
                .build();
    }


    private boolean validateEvents(List<BankHolidayEventDTO> events) {
        if (events == null || events.isEmpty()) return false;
        return events.stream().noneMatch(event -> Objects.isNull(event.getDate()));
    }

    private Date convertToDate(LocalDate localDate) {
        return java.sql.Date.valueOf(localDate);
    }

    private LocalDate convertToLocalDate(Date date) {
        if (date == null) {
            return null;
        }
        if (date instanceof java.sql.Date sqlDate) {
            return sqlDate.toLocalDate();
        }
        return date.toInstant()
                .atZone(ZoneId.of("UTC"))
                .toLocalDate();
    }

    private Holiday convertToHoliday(Date date) {
        Holiday holiday = new Holiday();
        holiday.setDate(date);
        holiday.setReviewEmailSent(false);
        return holiday;
    }

    private LocalDate getLatestHoliday(List<BankHolidayEventDTO> holidayEvents, LocalDate latestHolidayDate) {
        final LocalDate latestIncomingDate = holidayEvents.stream()
                .map(BankHolidayEventDTO::getDate)
                .max(Comparator.naturalOrder()).orElse(null);

        if (latestHolidayDate == null) return latestIncomingDate;
        if (latestIncomingDate != null) {
            return latestIncomingDate.isAfter(latestHolidayDate) ? latestIncomingDate : latestHolidayDate;
        } else return latestHolidayDate;
    }

    private String getEnvPrefix() {

        String host = URI.create(applicationUrl).getHost();
        if (host != null) {
            String lowerHost = host.toLowerCase(Locale.ROOT);
            for (String env : NON_PROD_ENVS) {
                if (lowerHost.contains(env)) {
                    return "[" + env.toUpperCase(Locale.ROOT) + "] ";
                }
            }
        }
        return "";
    }
}
