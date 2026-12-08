import { Component, OnDestroy, OnInit } from '@angular/core';
import { IUkOfficialCountry } from '@shared/countries/country.interface';
import {
  Account,
  AccountDetails,
  AccountRAContact,
  AccountType,
  AccountTypeMap,
} from '@shared/model/account';
import { Store } from '@ngrx/store';
import { Observable, Subscription } from 'rxjs';
import {
  selectAccount,
  selectUpdateAccountDetails,
} from '@account-management/account/account-details/account.selector';
import { selectCountries } from '@registry-web/registration/check-answers-and-submit/check-answers-and-submit.selectors';
import {
  cancelUpdateAccountDetails,
  submitAccountDetailsUpdate,
} from '@account-management/account/account-details/account.actions';
import { canGoBack, errors } from '@shared/shared.action';
import { ActivatedRoute } from '@angular/router';
import { ErrorDetail, ErrorSummary } from '@shared/error-summary';
import { empty } from '@shared/shared.util';
import { isAdmin } from '@registry-web/auth/auth.selector';

@Component({
  selector: 'app-confirm-account-details-update',
  templateUrl: './confirm-account-details-update-container.component.html',
})
export class ConfirmAccountDetailsUpdateContainerComponent
  implements OnInit, OnDestroy
{
  account$: Observable<Account>;
  updatedDetails$: Observable<AccountDetails>;
  countries$: Observable<IUkOfficialCountry[]>;
  isAdmin$: Observable<boolean>;

  title: string;
  private subscriptionAccount: Subscription;
  private subscriptionUpdatedDetails: Subscription;

  private accountType: AccountType;
  private accountDetails: AccountDetails;
  private updatedAccountDetails: AccountDetails;

  private currentAccountName: string;
  private updatedAccountName: string;

  private currentRAContact: AccountRAContact;
  private updatedRAContact: AccountRAContact;

  // In case of trading/person holding accounts, the account details contain also the billing address and the billing emails
  private currentAddress: any;
  private updatedAddress: any;

  private currentBillingContactDetails: any;
  private updatedBillingContactDetails: any;

  private currentSalesContactDetails: any;
  private updatedSalesContactDetails: any;

  constructor(
    private store: Store,
    private activatedRoute: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.account$ = this.store.select(selectAccount);
    this.updatedDetails$ = this.store.select(selectUpdateAccountDetails);
    this.subscriptionAccount = this.account$.subscribe(
      (t) => (
        (this.accountDetails = t?.accountDetails),
        (this.accountType = t?.accountType),
        (this.currentAccountName = t?.accountDetails?.name),
        (this.currentRAContact = t?.accountDetails?.raContact),
        (this.currentAddress = t?.accountDetails?.address),
        (this.currentBillingContactDetails =
          t?.accountDetails?.billingContactDetails),
        (this.currentSalesContactDetails =
          t?.accountDetails?.salesContactDetails),
        (this.title =
          this.accountType === AccountType.MARITIME_OPERATOR_HOLDING_ACCOUNT
            ? 'Request to update the ' +
              AccountTypeMap[this.accountType].label +
              ' details'
            : 'Request to update the account details')
      )
    );
    this.subscriptionUpdatedDetails = this.updatedDetails$.subscribe(
      (t) => (
        (this.updatedAccountDetails = t),
        (this.updatedAccountName = t?.name),
        (this.updatedRAContact = t?.raContact),
        (this.updatedAddress = t?.address),
        (this.updatedBillingContactDetails = t?.billingContactDetails),
        (this.updatedSalesContactDetails = t?.salesContactDetails)
      )
    );
    this.countries$ = this.store.select(selectCountries);
    this.isAdmin$ = this.store.select(isAdmin);
    this.store.dispatch(
      canGoBack({
        goBackRoute: `/account/${this.activatedRoute.snapshot.paramMap.get(
          'accountId'
        )}/edit`,
        extras: { skipLocationChange: true },
      })
    );
  }

  onCancel() {
    this.store.dispatch(
      cancelUpdateAccountDetails({
        currentRoute: this.activatedRoute.snapshot['_routerState'].url,
      })
    );
  }

  submitChanges() {
    const isOHAChanged =
      this.accountType === AccountType.OPERATOR_HOLDING_ACCOUNT &&
      (this.currentAccountName !== this.updatedAccountName ||
        this.currentRAContact?.urid !== this.updatedRAContact?.urid ||
        this.salesDetailsChanged(
          this.currentSalesContactDetails,
          this.updatedSalesContactDetails
        ));

    const isAOHAChanged =
      this.accountType === AccountType.AIRCRAFT_OPERATOR_HOLDING_ACCOUNT &&
      (this.currentAccountName !== this.updatedAccountName ||
        this.currentRAContact?.urid !== this.updatedRAContact?.urid ||
        this.salesDetailsChanged(
          this.currentSalesContactDetails,
          this.updatedSalesContactDetails
        ));

    const isTradingChanged =
      this.accountType === AccountType.TRADING_ACCOUNT &&
      (this.currentAccountName !== this.updatedAccountName ||
        this.currentRAContact?.urid !== this.updatedRAContact?.urid ||
        this.salesDetailsChanged(
          this.currentSalesContactDetails,
          this.updatedSalesContactDetails
        ) ||
        this.billingDetailsChanged(
          this.currentBillingContactDetails,
          this.updatedBillingContactDetails
        ) ||
        this.addressChanged(this.currentAddress, this.updatedAddress));

    const isOtherChanged =
      this.accountType !== AccountType.OPERATOR_HOLDING_ACCOUNT &&
      this.accountType !== AccountType.AIRCRAFT_OPERATOR_HOLDING_ACCOUNT &&
      this.accountType !== AccountType.TRADING_ACCOUNT &&
      this.accountType !== AccountType.PERSON_HOLDING_ACCOUNT &&
      JSON.stringify(this.accountDetails) !==
        JSON.stringify(this.updatedAccountDetails);

    if (
      !(isOHAChanged || isAOHAChanged || isTradingChanged || isOtherChanged)
    ) {
      const summary: ErrorSummary = {
        errors: [
          new ErrorDetail(
            null,
            'You can not make a request without any changes.'
          ),
        ],
      };
      this.store.dispatch(errors({ errorSummary: summary }));
    } else {
      this.store.dispatch(submitAccountDetailsUpdate());
    }
  }

  ngOnDestroy(): void {
    this.subscriptionAccount?.unsubscribe();
    this.subscriptionUpdatedDetails?.unsubscribe();
  }

  addressChanged(initial, changed): boolean {
    if (
      initial.buildingAndStreet === changed.buildingAndStreet &&
      (initial.buildingAndStreet2 === changed.buildingAndStreet2 ||
        (empty(initial.buildingAndStreet2) &&
          empty(changed.buildingAndStreet2))) &&
      (initial.buildingAndStreet3 === changed.buildingAndStreet3 ||
        (empty(initial.buildingAndStreet3) &&
          empty(changed.buildingAndStreet3))) &&
      initial.townOrCity === changed.townOrCity &&
      (initial.stateOrProvince === changed.stateOrProvince ||
        (empty(initial.stateOrProvince) && empty(changed.stateOrProvince))) &&
      initial.country === changed.country &&
      (initial.postCode === changed.postCode ||
        (empty(initial.postCode) && empty(changed.postCode)))
    ) {
      return false;
    } else {
      return true;
    }
  }

  billingDetailsChanged(initial, changed): boolean {
    if (
      initial.contactName === changed.contactName &&
      initial.phoneNumberCountryCode === changed.phoneNumberCountryCode &&
      initial.phoneNumber === changed.phoneNumber &&
      initial.email === changed.email &&
      initial.sopCustomerId === changed.sopCustomerId
    ) {
      return false;
    } else {
      return true;
    }
  }

  salesDetailsChanged(
    _initial: AccountDetails['salesContactDetails'],
    changed: AccountDetails['salesContactDetails']
  ): boolean {
    const normalize = (sales?: AccountDetails['salesContactDetails']) => ({
      phoneNumberCountryCode: sales?.phoneNumberCountryCode || null,
      phoneNumber: sales?.phoneNumber || null,
      emailAddress: sales?.emailAddress?.emailAddress || null,
      uka1To99: !!sales?.uka1To99,
      uka100To999: !!sales?.uka100To999,
      uka1000Plus: !!sales?.uka1000Plus,
    });

    const initial = normalize(_initial);
    const current = normalize(changed);

    return (
      initial.phoneNumberCountryCode !== current.phoneNumberCountryCode ||
      initial.phoneNumber !== current.phoneNumber ||
      initial.emailAddress !== current.emailAddress ||
      initial.uka1To99 !== current.uka1To99 ||
      initial.uka100To999 !== current.uka100To999 ||
      initial.uka1000Plus !== current.uka1000Plus
    );
  }

  protected readonly AccountType = AccountType;
  protected readonly AccountTypeMap = AccountTypeMap;
}
