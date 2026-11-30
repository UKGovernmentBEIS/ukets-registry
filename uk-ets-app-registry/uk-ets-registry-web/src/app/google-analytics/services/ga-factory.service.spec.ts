import { TestBed } from '@angular/core/testing';

import { GaFactoryService } from './ga-factory.service';
import { CookieService } from '@shared/services/cookie.service';

const dataLayer = () =>
  (window as unknown as { dataLayer: unknown[] }).dataLayer;

describe('GaFactoryService', () => {
  let service: GaFactoryService;
  let cookieService: CookieService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(GaFactoryService);
    cookieService = TestBed.inject(CookieService);
    (window as unknown as { dataLayer: unknown[] }).dataLayer = [];
    sessionStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should push events to the data layer', () => {
    service.push({
      event: 'service_context',
      user_type: 'authorized-representative',
    });
    expect(dataLayer()).toEqual([
      { event: 'service_context', user_type: 'authorized-representative' },
    ]);
  });

  it('should load the Tag Manager container once', () => {
    service.initTagManager('GTM-TEST');
    service.initTagManager('GTM-TEST');
    const scripts = Array.from(document.querySelectorAll('script')).filter(
      (s) => s.src.includes('gtm.js?id=GTM-TEST')
    );
    expect(scripts.length).toBe(1);
    expect(dataLayer()[0]).toEqual(
      expect.objectContaining({ event: 'gtm.js' })
    );
    expect(service.isLoaded()).toBeTruthy();
  });

  it('should not load the Tag Manager container without a container id', () => {
    service.initTagManager('');
    expect(service.isLoaded()).toBeFalsy();
    expect(dataLayer()).toEqual([]);
  });

  it('should record a started sign-in only with analytics consent', () => {
    jest.spyOn(cookieService, 'analyticsAccepted').mockReturnValue(false);
    service.markSignInStarted();
    expect(service.consumeSignInStarted()).toBeFalsy();

    jest.spyOn(cookieService, 'analyticsAccepted').mockReturnValue(true);
    service.markSignInStarted();
    expect(service.consumeSignInStarted()).toBeTruthy();
    expect(service.consumeSignInStarted()).toBeFalsy();
  });
});
