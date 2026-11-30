import { Injectable } from '@angular/core';
import { Location } from '@angular/common';
import {
  ActivatedRouteSnapshot,
  NavigationEnd,
  NavigationStart,
  Router,
} from '@angular/router';
import { Store } from '@ngrx/store';
import { Actions, createEffect, ofType } from '@ngrx/effects';
import { concatLatestFrom } from '@ngrx/operators';
import { filter, map, tap } from 'rxjs/operators';

import {
  DataLayerEvent,
  GaFactoryService,
} from '@google-analytics/services/ga-factory.service';
import { CookieService } from '@shared/services/cookie.service';
import {
  acceptAllCookies,
  cookiesExist,
} from '@registry-web/shared/shared.action';
import { selectRegistryConfigurationProperty } from '@shared/shared.selector';
import { IsLoggedInCheckSuccess } from '@registry-web/auth/auth.actions';
import { RegistrationActionTypes } from '@registry-web/registration/registration.actions';
import {
  completeRequest,
  createAccount,
} from '@registry-web/account-opening/account-opening.actions';
import { selectAccountType } from '@registry-web/account-opening/account-opening.selector';
import { AccountType } from '@shared/model/account/account-type.enum';
import { TransactionProposalActions } from '@registry-web/transaction-proposal/actions';
import { selectTransactionType } from '@registry-web/transaction-proposal/reducers';
import { AuthorisedRepresentativesActions } from '@registry-web/account-management/account/authorised-representatives/actions';
import { selectUpdateType as selectAuthorisedRepresentativesUpdateType } from '@registry-web/account-management/account/authorised-representatives/reducers';
import { TrustedAccountListActions } from '@registry-web/account-management/account/trusted-account-list/actions';
import { selectUpdateType as selectTrustedAccountListUpdateType } from '@registry-web/account-management/account/trusted-account-list/reducers';
import { AccountHolderDetailsWizardActions } from '@registry-web/account-management/account/account-holder-details-wizard/actions';
import { selectUpdateType as selectAccountHolderUpdateType } from '@registry-web/account-management/account/account-holder-details-wizard/reducers';
import { submitAccountDetailsUpdateSuccess } from '@registry-web/account-management/account/account-details/account.actions';
import {
  TaskDetailsActions,
  TaskDetailsApiActions,
} from '@registry-web/task-management/task-details/actions';

/**
 * Registry roles that identify the type of user, most specific first. Any other
 * role (for example Keycloak's default roles) is not sent.
 */
export const REGISTRY_USER_TYPES = [
  'senior-registry-administrator',
  'junior-registry-administrator',
  'readonly-administrator',
  'system-administrator',
  'authority-user',
  'verifier',
  'authorized-representative',
];

/**
 * Journeys in the analytics backlog that a transaction proposal completes, by
 * transaction type. Other types are still reported, with journey_id 'n/a'.
 */
const TRANSACTION_JOURNEYS: { [type: string]: string } = {
  SurrenderAllowances: 'J_004',
  TransferAllowances: 'J_005',
};

/**
 * Route parameters whose values are a token or an email address become
 * '{other}' in the route template; every other parameter becomes '{id}'.
 */
const OTHER_PARAMS = /token|email|key/i;

/**
 * The template of the activated route: the matched route paths joined, with
 * every parameter replaced, so that no identifier, token or email address
 * leaves the application. For example /account/{id}/transactions/select-unit-types-quantity.
 */
export function routeTemplate(root: ActivatedRouteSnapshot): string {
  const segments: string[] = [];
  let route: ActivatedRouteSnapshot | null = root;
  while (route) {
    const path = route.routeConfig?.path;
    if (path) {
      for (const segment of path.split('/')) {
        if (segment === '**') {
          segments.push('{other}');
        } else if (segment.startsWith(':')) {
          segments.push(OTHER_PARAMS.test(segment) ? '{other}' : '{id}');
        } else if (segment) {
          segments.push(segment);
        }
      }
    }
    route = route.firstChild;
  }
  return '/' + segments.join('/');
}

/** The path of a router URL, without matrix parameters, query string or fragment. */
export function pathOf(url: string): string {
  return (url || '/').split(/[?#;]/)[0] || '/';
}

@Injectable()
export class GoogleAnalyticsEffects {
  private contextPushed = false;
  private pendingAccountType: string | null = null;
  private navigationTrigger = 'imperative';
  private firstNavigation = true;
  private pagePath: string | null = null;

  /**
   * Loads Tag Manager on start-up when the user has already accepted cookies
   * that measure website use. cookiesExist is dispatched once the registry
   * configuration, and with it the container id, has loaded.
   */
  loadTagManagerOnStart$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(cookiesExist),
        filter(() => this.cookieService.analyticsAccepted()),
        concatLatestFrom(() =>
          this.store.select(selectRegistryConfigurationProperty, {
            property: 'google.tag.manager.id',
          })
        ),
        map(([, containerId]) => this.ga.initTagManager(containerId))
      ),
    { dispatch: false }
  );

  /**
   * Loads Tag Manager as soon as the user accepts all cookies on the banner.
   */
  loadTagManagerOnAccept$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(acceptAllCookies),
        concatLatestFrom(() =>
          this.store.select(selectRegistryConfigurationProperty, {
            property: 'google.tag.manager.id',
          })
        ),
        map(([, containerId]) => this.ga.initTagManager(containerId))
      ),
    { dispatch: false }
  );

  /**
   * route_view: one push per completed router navigation, carrying the matched
   * route template rather than the address. Most wizard steps navigate with
   * skipLocationChange, so the address bar does not tell the pages apart; the
   * route template does, and it never carries a parameter value (section 5).
   * page_path is the template of the address shown in the address bar: the
   * route of the last navigation that changed it.
   */
  routeView$ = createEffect(
    () =>
      this.router.events.pipe(
        tap((event) => {
          if (event instanceof NavigationStart) {
            this.navigationTrigger = event.navigationTrigger;
          }
        }),
        filter(
          (event): event is NavigationEnd => event instanceof NavigationEnd
        ),
        map((event) => {
          const routePath = routeTemplate(
            this.router.routerState.snapshot.root
          );
          const locationChanged =
            pathOf(event.urlAfterRedirects) === pathOf(this.location.path());
          if (locationChanged || this.pagePath === null) {
            this.pagePath = routePath;
          }
          const navigationType = this.firstNavigation
            ? 'load'
            : this.navigationTrigger === 'popstate'
              ? 'popstate'
              : 'route';
          this.firstNavigation = false;
          this.ga.push({
            event: 'route_view',
            route_path: routePath,
            page_path: this.pagePath,
            location_changed: locationChanged,
            navigation_type: navigationType,
          });
        })
      ),
    { dispatch: false }
  );

  /**
   * service_context: the type of the signed-in user, once per page load, with
   * login: true on the page load that completed a sign-in the user started.
   * The logged-in check can run more than once on a page (for example after
   * returning from the payment provider), so the push is made only the first
   * time. Signed-out pages push nothing.
   */
  serviceContext$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(IsLoggedInCheckSuccess),
        filter((response) => response.authenticated && !this.contextPushed),
        map((response) => {
          this.contextPushed = true;
          const roles = response.roles || [];
          this.ga.push({
            event: 'service_context',
            user_type:
              REGISTRY_USER_TYPES.find((role) => roles.includes(role)) ||
              'unknown',
            ...(this.ga.consumeSignInStarted() ? { login: true } : {}),
          });
        })
      ),
    { dispatch: false }
  );

  /**
   * J_002 new_user_registration: the registration was accepted by the API.
   */
  registrationCompleted$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(RegistrationActionTypes.COMPLETED),
        map(() => this.pushOutcome('J_002', 'new_user_registration'))
      ),
    { dispatch: false }
  );

  /**
   * J_014 create_trading_account: the account type is read when the request is
   * sent, because the completeRequest reducer resets the account opening state
   * (account type included) before this effect sees that action.
   */
  rememberAccountType$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(createAccount),
        concatLatestFrom(() => this.store.select(selectAccountType)),
        map(([, accountType]) => {
          this.pendingAccountType = accountType || null;
        })
      ),
    { dispatch: false }
  );

  /**
   * J_014 create_trading_account: an account opening request was created.
   * Other account types are reported with journey_id 'n/a'.
   */
  accountOpeningCompleted$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(completeRequest),
        map(() => {
          const accountType = this.pendingAccountType || 'unknown';
          this.pendingAccountType = null;
          this.pushOutcome(
            accountType === AccountType.TRADING_ACCOUNT ? 'J_014' : 'n/a',
            'create_account',
            { account_type: accountType }
          );
        })
      ),
    { dispatch: false }
  );

  /**
   * J_004 allowance_surrender and J_005 allowance_transfer: a transaction
   * proposal was accepted by the API.
   */
  transactionProposalSubmitted$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(
          TransactionProposalActions.submitProposalSuccess,
          TransactionProposalActions.submitReturnExcessAllocationProposalSuccess
        ),
        concatLatestFrom(() => this.store.select(selectTransactionType)),
        map(([, transactionType]) => {
          const type = transactionType?.type || 'unknown';
          this.pushOutcome(
            TRANSACTION_JOURNEYS[type] || 'n/a',
            'transaction_proposal',
            { transaction_type: type }
          );
        })
      ),
    { dispatch: false }
  );

  /**
   * J_006 update_authorised_reps: an authorised representative update request
   * was submitted.
   */
  authorisedRepresentativesUpdated$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(AuthorisedRepresentativesActions.submitUpdateRequestSuccess),
        concatLatestFrom(() =>
          this.store.select(selectAuthorisedRepresentativesUpdateType)
        ),
        map(([, updateType]) =>
          this.pushOutcome('J_006', 'update_authorised_reps', {
            update_type: updateType || 'unknown',
          })
        )
      ),
    { dispatch: false }
  );

  /**
   * J_007 update_account_details: the account details update was accepted.
   */
  accountDetailsUpdated$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(submitAccountDetailsUpdateSuccess),
        map(() => this.pushOutcome('J_007', 'update_account_details'))
      ),
    { dispatch: false }
  );

  /**
   * J_008 update_account_holder_information: an account holder update request
   * was submitted.
   */
  accountHolderUpdated$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(AccountHolderDetailsWizardActions.submitUpdateRequestSuccess),
        concatLatestFrom(() =>
          this.store.select(selectAccountHolderUpdateType)
        ),
        map(([, updateType]) =>
          this.pushOutcome('J_008', 'update_account_holder', {
            update_type: updateType || 'unknown',
          })
        )
      ),
    { dispatch: false }
  );

  /**
   * J_009 manage_trusted_accounts: a trusted account list update request was
   * submitted.
   */
  trustedAccountsUpdated$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(TrustedAccountListActions.submitUpdateRequestSuccess),
        concatLatestFrom(() =>
          this.store.select(selectTrustedAccountListUpdateType)
        ),
        map(([, updateType]) =>
          this.pushOutcome('J_009', 'manage_trusted_accounts', {
            update_type: updateType || 'unknown',
          })
        )
      ),
    { dispatch: false }
  );

  /**
   * J_010 complete_payment: a card, digital wallet or payment link payment,
   * as confirmed by the payment provider.
   */
  paymentCompleted$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(
          TaskDetailsApiActions.fetchPaymentCompleteResponseWithExternalServiceSuccess,
          TaskDetailsApiActions.fetchPaymentViaWebLinkCompleteResponseWithExternalServiceSuccess
        ),
        map((action) => {
          const details = action.taskCompleteResponse?.taskDetailsDTO;
          const status = details?.paymentStatus || 'unknown';
          this.pushOutcome(
            'J_010',
            'complete_payment',
            {
              payment_method_type: details?.paymentMethod || 'unknown',
              payment_status: status,
            },
            status === 'SUCCESS' ? 'submitted' : 'error'
          );
        })
      ),
    { dispatch: false }
  );

  /**
   * J_010 complete_payment: a bank transfer (BACS) payment confirmed by the
   * user.
   */
  bacsPaymentCompleted$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(TaskDetailsActions.bacsPaymentCompleteSuccess),
        map(() =>
          this.pushOutcome('J_010', 'complete_payment', {
            payment_method_type: 'BACS',
            payment_status: 'SUBMITTED',
          })
        )
      ),
    { dispatch: false }
  );

  /**
   * J_015 complete_assigned_tasks: a claimed task was completed with an
   * approval or a rejection. task_type tells the task types apart, including
   * the submit-documents and payment tasks of the onboarding journey.
   */
  taskCompleted$ = createEffect(
    () =>
      this.actions$.pipe(
        ofType(
          TaskDetailsApiActions.completeTaskWithApprovalSuccess,
          TaskDetailsApiActions.completeTaskWithRejectionSuccess
        ),
        map((action) => {
          const approved =
            action.type ===
            TaskDetailsApiActions.completeTaskWithApprovalSuccess.type;
          this.pushOutcome(
            'J_015',
            'complete_assigned_task',
            {
              task_type:
                action.taskCompleteResponse?.taskDetailsDTO?.taskType ||
                'unknown',
              proposal_decision: approved ? 'approve' : 'reject',
            },
            approved ? 'submitted' : 'rejected'
          );
        })
      ),
    { dispatch: false }
  );

  constructor(
    private actions$: Actions,
    private store: Store,
    private ga: GaFactoryService,
    private cookieService: CookieService,
    private router: Router,
    private location: Location
  ) {}

  /**
   * journey_outcome: a result confirmed by the API for a journey in the
   * analytics backlog. Only fixed-list values are pushed: never request,
   * account or user identifiers, quantities or free text.
   */
  private pushOutcome(
    journeyId: string,
    taskName: string,
    extra: DataLayerEvent = {},
    taskOutcome = 'submitted'
  ): void {
    this.ga.push({
      event: 'journey_outcome',
      journey_id: journeyId,
      task_name: taskName,
      task_outcome: taskOutcome,
      ...extra,
    });
  }
}
