import { inject } from '@angular/core';
import { ResolveFn } from '@angular/router';
import { Store } from '@ngrx/store';
import { ErrorSummary } from '@shared/error-summary';
import { errors } from '@shared/shared.action';
import { filter, take, catchError, of } from 'rxjs';
import { loadCandidateRAContacts } from '@account-management/account/account-details/account.actions';
import { selectCandidateRAContactsLoaded } from '@account-management/account/account-details/account.selector';
import { isSeniorOrJuniorAdmin } from '@registry-web/auth/auth.selector';

/**
 * Data resolver for candidate RA contacts.
 */
export const initCandidateRAContactsResolver: ResolveFn<boolean> = (
  route,
  state
) => {
  const store = inject(Store);

  const isAdmin = store.selectSignal(isSeniorOrJuniorAdmin);

  if (!isAdmin()) {
    return of(true);
  }

  store.dispatch(loadCandidateRAContacts());

  return store.select(selectCandidateRAContactsLoaded).pipe(
    filter((loaded) => loaded),
    take(1),
    catchError((e) => {
      const summary: ErrorSummary = {
        errors: e?.error?.errors || [],
      };
      store.dispatch(errors({ errorSummary: summary }));
      return of(false);
    })
  );
};
