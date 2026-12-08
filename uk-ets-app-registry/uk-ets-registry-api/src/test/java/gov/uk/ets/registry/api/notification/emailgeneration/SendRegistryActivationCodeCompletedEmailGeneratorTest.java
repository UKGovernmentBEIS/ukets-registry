package gov.uk.ets.registry.api.notification.emailgeneration;

import static org.assertj.core.api.Assertions.assertThat;

import freemarker.template.Configuration;
import gov.uk.ets.registry.api.common.mail.MailConfiguration;
import gov.uk.ets.registry.api.notification.NotificationProperties;
import gov.uk.ets.registry.api.notification.SendRegistryActivationCodeCompletedGroupNotification;
import gov.uk.ets.registry.usernotifications.GroupNotification;
import gov.uk.ets.registry.usernotifications.GroupNotificationType;
import java.util.Date;
import java.util.Set;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.test.context.ContextConfiguration;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.junit.jupiter.SpringExtension;
import org.springframework.ui.freemarker.FreeMarkerConfigurationFactoryBean;

@ExtendWith(SpringExtension.class)
@EnableConfigurationProperties(value = NotificationProperties.class)
@ContextConfiguration(classes = {MailConfiguration.class, FreeMarkerConfigurationFactoryBean.class,
    NotificationProperties.class})
@TestPropertySource(locations = "classpath:/mail.properties",
    properties = "application.url=https://registry.example.test")
class SendRegistryActivationCodeCompletedEmailGeneratorTest {

    private static final String APPLICATION_URL = "https://registry.example.test";
    private static final String OLD_HARD_CODED_URL = "https://view-emissions-trading-registry.service.gov.uk/";
    private static final String ACTIVATION_CODE = "ABCD-EFGH-IJKL-MNOP-QRST";
    private static final String USER_FULL_NAME = "Jane Example";

    @Autowired
    NotificationProperties notificationProperties;

    @Autowired
    Configuration freemarkerConfiguration;

    @Autowired
    MailConfiguration mailConfiguration;

    @BeforeEach
    void setup() {
        freemarkerConfiguration.setClassLoaderForTemplateLoading(getClass().getClassLoader(), "/templates/email");
    }

    @Test
    void htmlLinksToTheConfiguredApplicationUrl() {
        GroupNotification email = generate(new Date());

        assertThat(email.bodyHtml())
            .contains("<a href=\"" + APPLICATION_URL + "\">UK Emissions Trading Registry - GOV.UK</a>")
            .doesNotContain(OLD_HARD_CODED_URL);
    }

    @Test
    void emailContainsSubjectNameCodeAndHelpdesk() {
        GroupNotification email = generate(new Date());

        assertThat(email.subject()).isEqualTo("UK ETS Registry - Your Registry Activation Code (RAC)");
        assertThat(email.bodyHtml())
            .contains("Dear " + USER_FULL_NAME + ",")
            .contains("<strong>" + ACTIVATION_CODE + "</strong>")
            .contains("mailto: " + mailConfiguration.getEtrAddress());
        assertThat(email.bodyPlain())
            .contains("Dear " + USER_FULL_NAME + ",")
            .contains("Enter your 20-digit code: " + ACTIVATION_CODE)
            .contains(mailConfiguration.getEtrAddress());
    }

    @Test
    void missingCompletedDateRendersEmptyDate() {
        GroupNotification email = generate(null);

        assertThat(email.bodyHtml()).contains("<p><strong>Date:</strong> </p>");
        assertThat(email.bodyPlain()).containsPattern("Date: \\r?\\n").doesNotContain("null");
    }

    private GroupNotification generate(Date completedDate) {
        SendRegistryActivationCodeCompletedGroupNotification notification =
            SendRegistryActivationCodeCompletedGroupNotification.builder()
                .recipients(Set.of("recipient@example.com"))
                .type(GroupNotificationType.SEND_REGISTRY_ACTIVATION_CODE_COMPLETED)
                .userFullName(USER_FULL_NAME)
                .completedDate(completedDate)
                .activationCode(ACTIVATION_CODE)
                .build();

        return new SendRegistryActivationCodeCompletedEmailGenerator(notificationProperties, notification,
            freemarkerConfiguration, mailConfiguration).generate();
    }
}
