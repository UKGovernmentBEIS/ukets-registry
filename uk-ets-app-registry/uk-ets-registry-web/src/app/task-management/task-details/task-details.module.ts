import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { SharedModule } from '@shared/shared.module';
import { NgModule } from '@angular/core';
import {
  AccountHolderContactsDetailsComponent,
  AccountHolderContactSummaryComponent,
  AccountHolderContactUpdateDetailsContainerComponent,
  AccountHolderMultipleOwnershipComponent,
  AccountHolderUpdateDetailsContainerComponent,
  AccountOpeningTaskDetailsComponent,
  AccountOpeningTaskDetailsContainerComponent,
  AllocationRequestTaskDetailsComponent,
  AllocationTableApprovalConfirmationComponent,
  AllocationTableUploadTaskDetailsComponent,
  AuthorisedRepresentativesUpdateTaskDetailsComponent,
  AuthorisedRepresentativesUpdateTaskDetailsContainerComponent,
  ChangeTokenTaskDetailsComponent,
  CompleteTaskComponent,
  CompleteTaskContainerComponent,
  EmailChangeTaskDetailsComponent,
  EmissionsTableUploadTaskDetailsComponent,
  EnrolmentLetterTaskDetailsComponent,
  SendRegistryActivationCodeTaskDetailsComponent,
  GenericTaskDetailsConfirmationComponent,
  GenericTransactionTaskDetailsComponent,
  HistoryContainerComponent,
  IssueAllowancesTaskDetailsComponent,
  IssueKpUnitsTaskDetailsComponent,
  LostTokenTaskDetailsComponent,
  RequestAllocationTaskApprovalConfirmationComponent,
  RequestedDocumentsFormComponent,
  RequestedDocumentsFormContainerComponent,
  RequestedDocumentsTaskDetailsComponent,
  TaskApprovalConfirmationComponent,
  TaskCompletionPendingConfirmationComponent,
  TaskApprovalConfirmationContainerComponent,
  TaskCompletionPendingConfirmationContainerComponent,
  TaskDetailsComponent,
  TaskDetailsContainerComponent,
  TaskHeaderComponent,
  TaskUserDetailsContainerComponent,
  TransactionApprovalConfirmationComponent,
  TransactionRulesUpdateTaskDetailsComponent,
  TransactionTaskDetailsComponent,
  TrustedAccountRequestTaskDetailsComponent,
  AccountClosureApprovalConfirmationComponent,
  RequestPaymentTaskDetailsComponent,
  PaymentSelectMethodComponent,
  PaymentSelectMethodContainerComponent,
  PaymentConfirmationComponent,
  PaymentConfirmationContainerComponent,
  PaymentBacsDetailsComponent,
  PaymentBacsDetailsContainerComponent,
  PaymentBacsConfirmContainerComponent,
  PaymentBacsCancelContainerComponent,
  PaymentWeblinkErrorComponent,
  PaymentWeblinkErrorContainerComponent,
} from '@task-details/components';
import { StoreModule } from '@ngrx/store';
import { EffectsModule } from '@ngrx/effects';
import { ExportFileService } from '@shared/export-file/export-file.service';
import { TaskDetailsRoutingModule } from '@registry-web/task-management/task-details/task-details-routing.module';
import * as fromTaskDetails from '@registry-web/task-management/task-details/reducers/task-details.reducer';
import {
  TaskDetailsEffects,
  TaskDetailsNavigationEffects,
} from '@task-details/effects';
import { AccountOpeningModule } from '@account-opening/account-opening.module';
import { UserDetailsModule } from '@user-management/user-details/user-details.module';
import { TaskHeaderGuard } from '@task-management/guards/task-header.guard';
import {
  DocumentNamePipe,
  TrustedAccountTaskDescriptionPipe,
  UploadedFilePipe,
} from '@task-management/pipes';
// TODO this should go either into the shared module, or extract from shared everything transaction related to a shared
// transaction module. We are importing a whole module here for a pipe
import { IssueKpUnitsModule } from '@issue-kp-units/issue-kp-units.module';
import { TaskUserDetailsResolver } from '@task-details/task-user-details.resolver';
import { RequestDocumentsModule } from '@request-documents/request-documents.module';
import { RequestPaymentModule } from '@request-payment/request-payment.module';
import { SigningModule } from '@signing/signing.module';
import { AccountHolderUpdateService } from '@account-management/account/account-holder-details-wizard/services';
import { OperatorUpdateTaskDetailsComponent } from '@task-details/components/operator-update-task-details';
import { AccountTransferSharedModule } from '@account-transfer-shared/account-transfer-shared.module';
import { AccountTransferTaskDetailsComponent } from '@task-details/components/account-transfer-task-details';
import { OperatorModule } from '@account-opening/operator/operator.module';
import { UserDetailsUpdateTaskDetailsComponent } from './components/user-details-update-task-details/user-details-update-task-details.component';
import { UserDeactivationTaskDetailsComponent } from './components/user-deactivation-task-details/user-deactivation-task-details.component';
import { AccountClosureTaskDetailsComponent } from '@task-details/components/account-closure-task-details';
import {
  IndividualFullNamePipe,
  IndividualPipe,
  OrganisationPipe,
} from '@shared/pipes';
import { TransferringAccountHolderTaskDetailsComponent } from '@task-details/components/transferring-account-holder-task-details';
import { CancelChangeTaskDeadlineContainerComponent } from './components/change-task-deadline/cancel-change-task-deadline-container.component';
import { ChangeTaskDeadlineContainerComponent } from './components/change-task-deadline/change-task-deadline-container.component';
import { ChangeDeadlineSuccessComponent } from './components/change-task-deadline/change-deadline-success/change-deadline-success.component';
import { ChangeDeadlineCheckAndSubmitContainerComponent } from './components/change-task-deadline/change-deadline-check-and-submit/change-deadline-check-and-submit-container.component';
import { ChangeDeadlineCheckAndSubmitComponent } from './components/change-task-deadline/change-deadline-check-and-submit/change-deadline-check-and-submit.component';
import { TaskDetailsTabsNavigationComponent } from './components/task-details-tabs-navigation/task-details-tabs-navigation.component';
import { PaymentBacsCancelComponent } from './components/payment-bacs-cancel/payment-bacs-cancel.component';
import { ChangeAccountHolderTaskDetailsComponent } from '@task-details/components/change-account-holder-task-details/change-account-holder-task-details.component';
import { AccountHolderSharedModule } from '@registry-web/account-shared/account-holder-shared.module';
import { DeleteOrphanAccountHolderOverviewComponent } from '@registry-web/account-management/account/change-account-holder-wizard/components/delete-orphan-account-holder-overview';
import { HistoryCommentsFormComponent } from '@registry-web/shared/components/history-comments-form';
import {
  TASK_NOTES_PARENT_DETAILS_PATH_TOKEN,
  TaskNotesEffects,
  taskNotesFeature,
} from '@registry-web/notes/task-notes';
import { TASK_DETAILS_PATH } from './task-details.const';

@NgModule({
  declarations: [
    TaskDetailsContainerComponent,
    TaskDetailsComponent,
    EnrolmentLetterTaskDetailsComponent,
    SendRegistryActivationCodeTaskDetailsComponent,
    AccountHolderContactsDetailsComponent,
    CompleteTaskContainerComponent,
    CompleteTaskComponent,
    TransactionTaskDetailsComponent,
    HistoryContainerComponent,
    IssueKpUnitsTaskDetailsComponent,
    IssueAllowancesTaskDetailsComponent,
    GenericTransactionTaskDetailsComponent,
    AccountHolderContactSummaryComponent,
    TaskApprovalConfirmationComponent,
    TaskCompletionPendingConfirmationComponent,
    TaskApprovalConfirmationContainerComponent,
    TaskCompletionPendingConfirmationContainerComponent,
    TransactionApprovalConfirmationComponent,
    TrustedAccountRequestTaskDetailsComponent,
    TransactionRulesUpdateTaskDetailsComponent,
    AuthorisedRepresentativesUpdateTaskDetailsComponent,
    TrustedAccountTaskDescriptionPipe,
    UploadedFilePipe,
    DocumentNamePipe,
    AuthorisedRepresentativesUpdateTaskDetailsContainerComponent,
    AllocationTableUploadTaskDetailsComponent,
    AllocationTableApprovalConfirmationComponent,
    AllocationRequestTaskDetailsComponent,
    RequestAllocationTaskApprovalConfirmationComponent,
    RequestedDocumentsTaskDetailsComponent,
    RequestedDocumentsFormContainerComponent,
    RequestedDocumentsFormComponent,
    AccountHolderUpdateDetailsContainerComponent,
    AccountHolderMultipleOwnershipComponent,
    AccountHolderContactUpdateDetailsContainerComponent,
    AccountHolderMultipleOwnershipComponent,
    ChangeTokenTaskDetailsComponent,
    LostTokenTaskDetailsComponent,
    EmailChangeTaskDetailsComponent,
    GenericTaskDetailsConfirmationComponent,
    TaskUserDetailsContainerComponent,
    AccountOpeningTaskDetailsContainerComponent,
    AccountOpeningTaskDetailsComponent,
    OperatorUpdateTaskDetailsComponent,
    AccountTransferTaskDetailsComponent,
    UserDetailsUpdateTaskDetailsComponent,
    UserDeactivationTaskDetailsComponent,
    EmissionsTableUploadTaskDetailsComponent,
    AccountClosureTaskDetailsComponent,
    AccountClosureApprovalConfirmationComponent,
    TransferringAccountHolderTaskDetailsComponent,
    ChangeTaskDeadlineContainerComponent,
    CancelChangeTaskDeadlineContainerComponent,
    ChangeDeadlineCheckAndSubmitContainerComponent,
    ChangeDeadlineCheckAndSubmitComponent,
    ChangeDeadlineSuccessComponent,
    RequestPaymentTaskDetailsComponent,
    PaymentSelectMethodComponent,
    PaymentConfirmationComponent,
    PaymentSelectMethodContainerComponent,
    PaymentConfirmationContainerComponent,
    PaymentBacsDetailsComponent,
    PaymentBacsDetailsContainerComponent,
    PaymentBacsConfirmContainerComponent,
    PaymentBacsCancelContainerComponent,
    PaymentBacsCancelComponent,
    PaymentWeblinkErrorComponent,
    PaymentWeblinkErrorContainerComponent,
    ChangeAccountHolderTaskDetailsComponent,
  ],
  imports: [
    TaskDetailsRoutingModule,
    CommonModule,
    FormsModule,
    SharedModule,
    ReactiveFormsModule,
    TaskDetailsTabsNavigationComponent,
    TaskHeaderComponent,
    StoreModule.forFeature(taskNotesFeature),
    EffectsModule.forFeature([TaskNotesEffects]),
    StoreModule.forFeature(
      fromTaskDetails.taskDetailsFeatureKey,
      fromTaskDetails.reducer
    ),
    EffectsModule.forFeature([
      TaskDetailsEffects,
      TaskDetailsNavigationEffects,
    ]),
    AccountOpeningModule,
    RequestDocumentsModule,
    RequestPaymentModule,
    UserDetailsModule,
    IssueKpUnitsModule,
    SigningModule,
    AccountTransferSharedModule,
    OperatorModule,
    AccountHolderSharedModule,
    DeleteOrphanAccountHolderOverviewComponent,
    HistoryCommentsFormComponent,
  ],
  providers: [
    ExportFileService,
    AccountHolderUpdateService,
    TaskHeaderGuard,
    TaskUserDetailsResolver,
    IndividualPipe,
    IndividualFullNamePipe,
    OrganisationPipe,
    {
      provide: TASK_NOTES_PARENT_DETAILS_PATH_TOKEN,
      useValue: TASK_DETAILS_PATH,
    },
  ],
})
export class TaskDetailsModule {}
