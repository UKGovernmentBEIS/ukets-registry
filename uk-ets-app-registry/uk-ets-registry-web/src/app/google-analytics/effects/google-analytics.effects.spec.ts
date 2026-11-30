import { TestBed } from '@angular/core/testing';
import { provideMockActions } from '@ngrx/effects/testing';
import { provideMockStore } from '@ngrx/store/testing';
import { Observable, of, Subject } from 'rxjs';
import { Location } from '@angular/common';
import {
  ActivatedRouteSnapshot,
  Event as RouterEvent,
  NavigationEnd,
  NavigationStart,
  Router,
} from '@angular/router';

import {
  GoogleAnalyticsEffects,
  routeTemplate,
} from './google-analytics.effects';
import { GaFactoryService } from '@google-analytics/services/ga-factory.service';
import { CookieService } from '@shared/services/cookie.service';
import {
  acceptAllCookies,
  cookiesExist,
} from '@registry-web/shared/shared.action';
import { IsLoggedInCheckSuccess } from '@registry-web/auth/auth.actions';
import { completedRegistration } from '@registry-web/registration/registration.actions';
import {
  completeRequest,
  createAccount,
} from '@registry-web/account-opening/account-opening.actions';
import { RequestType } from '@shared/task-and-regulator-notice-management/model';

describe('GoogleAnalyticsEffects', () => {
  let actions$: Observable<any>;
  let effects: GoogleAnalyticsEffects;
  let ga: GaFactoryService;
  let cookieService: CookieService;
  let routerEvents: Subject<RouterEvent>;
  let locationPath: string;
  let snapshotRoot: Partial<ActivatedRouteSnapshot>;

  // a snapshot chain built from route config paths, as the router activates them
  const chain = (...paths: string[]): Partial<ActivatedRouteSnapshot> => {
    let child: Partial<ActivatedRouteSnapshot> | null = null;
    for (const path of paths.slice().reverse()) {
      child = {
        routeConfig: { path },
        firstChild: child as ActivatedRouteSnapshot,
      };
    }
    return { routeConfig: null, firstChild: child as ActivatedRouteSnapshot };
  };

  const initialState = {
    shared: {
      configurationRegistry: [{ 'google.tag.manager.id': 'GTM-TEST' }],
    },
    accountOpening: { accountType: 'TRADING_ACCOUNT' },
  };

  const signedIn = IsLoggedInCheckSuccess({
    authenticated: true,
    idmId: 'idm-id',
    urid: 'UK123',
    username: 'user',
    roles: ['offline_access', 'authorized-representative'],
    firstName: 'First',
    lastName: 'Last',
    knownAs: null,
  });

  beforeEach(() => {
    routerEvents = new Subject<RouterEvent>();
    locationPath = '/dashboard';
    snapshotRoot = chain('dashboard');
    TestBed.configureTestingModule({
      providers: [
        GoogleAnalyticsEffects,
        provideMockStore({ initialState }),
        provideMockActions(() => actions$),
        {
          provide: Router,
          useValue: {
            events: routerEvents.asObservable(),
            routerState: {
              get snapshot() {
                return { root: snapshotRoot };
              },
            },
          },
        },
        { provide: Location, useValue: { path: () => locationPath } },
      ],
    });

    effects = TestBed.inject(GoogleAnalyticsEffects);
    ga = TestBed.inject(GaFactoryService);
    cookieService = TestBed.inject(CookieService);
    jest.spyOn(ga, 'initTagManager').mockImplementation(() => undefined);
    jest.spyOn(ga, 'push').mockImplementation(() => undefined);
  });

  it('should be created', () => {
    expect(effects).toBeTruthy();
  });

  it('should not load Tag Manager on start without analytics consent', (done) => {
    jest.spyOn(cookieService, 'analyticsAccepted').mockReturnValue(false);
    actions$ = of(cookiesExist());
    effects.loadTagManagerOnStart$.subscribe({
      complete: () => {
        expect(ga.initTagManager).not.toHaveBeenCalled();
        done();
      },
    });
  });

  it('should load Tag Manager on start with analytics consent', (done) => {
    jest.spyOn(cookieService, 'analyticsAccepted').mockReturnValue(true);
    actions$ = of(cookiesExist());
    effects.loadTagManagerOnStart$.subscribe({
      complete: () => {
        expect(ga.initTagManager).toHaveBeenCalledWith('GTM-TEST');
        done();
      },
    });
  });

  it('should load Tag Manager when all cookies are accepted on the banner', (done) => {
    actions$ = of(acceptAllCookies({ expirationTime: '365' }));
    effects.loadTagManagerOnAccept$.subscribe({
      complete: () => {
        expect(ga.initTagManager).toHaveBeenCalledWith('GTM-TEST');
        done();
      },
    });
  });

  it('should push service_context once per page load for a signed-in user', (done) => {
    jest.spyOn(ga, 'consumeSignInStarted').mockReturnValue(true);
    actions$ = of(signedIn, signedIn);
    effects.serviceContext$.subscribe({
      complete: () => {
        expect(ga.push).toHaveBeenCalledTimes(1);
        expect(ga.push).toHaveBeenCalledWith({
          event: 'service_context',
          user_type: 'authorized-representative',
          login: true,
        });
        done();
      },
    });
  });

  it('should push service_context without login when no sign-in was started', (done) => {
    jest.spyOn(ga, 'consumeSignInStarted').mockReturnValue(false);
    actions$ = of(signedIn);
    effects.serviceContext$.subscribe({
      complete: () => {
        expect(ga.push).toHaveBeenCalledWith({
          event: 'service_context',
          user_type: 'authorized-representative',
        });
        done();
      },
    });
  });

  it('should push a journey_outcome when a registration completes', (done) => {
    actions$ = of(completedRegistration());
    effects.registrationCompleted$.subscribe({
      complete: () => {
        expect(ga.push).toHaveBeenCalledWith({
          event: 'journey_outcome',
          journey_id: 'J_002',
          task_name: 'new_user_registration',
          task_outcome: 'submitted',
        });
        done();
      },
    });
  });

  it('should push a journey_outcome with the account type read when the request was sent', (done) => {
    actions$ = of(
      createAccount(),
      completeRequest({
        requestID: 1,
        taskType: RequestType.ACCOUNT_OPENING_REQUEST,
      })
    );
    effects.rememberAccountType$.subscribe();
    effects.accountOpeningCompleted$.subscribe({
      complete: () => {
        expect(ga.push).toHaveBeenCalledWith({
          event: 'journey_outcome',
          journey_id: 'J_014',
          task_name: 'create_account',
          task_outcome: 'submitted',
          account_type: 'TRADING_ACCOUNT',
        });
        done();
      },
    });
  });

  describe('route_view', () => {
    const navigate = (
      id: number,
      url: string,
      trigger: 'imperative' | 'popstate' = 'imperative'
    ) => {
      routerEvents.next(new NavigationStart(id, url, trigger));
      routerEvents.next(new NavigationEnd(id, url, url));
    };

    it('should build the route template from the activated route, with parameters replaced', () => {
      expect(
        routeTemplate(
          chain(
            'account',
            ':accountId/transactions',
            'select-unit-types-quantity'
          ) as ActivatedRouteSnapshot
        )
      ).toBe('/account/{id}/transactions/select-unit-types-quantity');
      expect(
        routeTemplate(
          chain('registration', 'emailConfirm/:token') as ActivatedRouteSnapshot
        )
      ).toBe('/registration/emailConfirm/{other}');
      expect(
        routeTemplate(
          chain(
            'registration',
            'emailVerify/:submittedEmail'
          ) as ActivatedRouteSnapshot
        )
      ).toBe('/registration/emailVerify/{other}');
      expect(routeTemplate(chain('**') as ActivatedRouteSnapshot)).toBe(
        '/{other}'
      );
      expect(routeTemplate(chain() as ActivatedRouteSnapshot)).toBe('/');
    });

    it('should push route_view with navigation_type load on the first navigation', () => {
      const sub = effects.routeView$.subscribe();
      navigate(1, '/dashboard');
      expect(ga.push).toHaveBeenCalledWith({
        event: 'route_view',
        route_path: '/dashboard',
        page_path: '/dashboard',
        location_changed: true,
        navigation_type: 'load',
      });
      sub.unsubscribe();
    });

    it('should keep page_path on a skipLocationChange navigation and tell popstate apart', () => {
      const sub = effects.routeView$.subscribe();
      snapshotRoot = chain('account', ':accountId/transactions', '');
      locationPath = '/account/50000123/transactions';
      navigate(1, '/account/50000123/transactions');
      // the quantity step: the router moves, the address bar does not
      snapshotRoot = chain(
        'account',
        ':accountId/transactions',
        'select-unit-types-quantity'
      );
      navigate(2, '/account/50000123/transactions/select-unit-types-quantity');
      expect(ga.push).toHaveBeenLastCalledWith({
        event: 'route_view',
        route_path: '/account/{id}/transactions/select-unit-types-quantity',
        page_path: '/account/{id}/transactions',
        location_changed: false,
        navigation_type: 'route',
      });
      // browser Back to the account page
      snapshotRoot = chain('account', ':accountId');
      locationPath = '/account/50000123';
      navigate(3, '/account/50000123', 'popstate');
      expect(ga.push).toHaveBeenLastCalledWith({
        event: 'route_view',
        route_path: '/account/{id}',
        page_path: '/account/{id}',
        location_changed: true,
        navigation_type: 'popstate',
      });
      expect(ga.push).toHaveBeenCalledTimes(3);
      sub.unsubscribe();
    });
  });
});
