/*
 * Google Tag Manager for the sign-in pages.
 *
 * The container is loaded only when the user has accepted cookies that measure
 * website use: "usage" in the cookies policy that cookies.js writes, shared with
 * the registry application on the same host. It loads on page load when that
 * choice already exists, or when the user presses "Accept all cookies" here.
 * The container id comes from the GTM_CONTAINER_ID environment variable through
 * theme.properties and the data-gtm-container-id attribute on <body>.
 * Nothing is pushed to the data layer from these pages; the container reads the
 * page itself.
 */
const GTM_URL = 'https://www.googletagmanager.com/gtm.js?id=';
let tagManagerLoaded = false;

function analyticsAccepted() {
  try {
    const policy = JSON.parse(getCookie(COOKIES_POLICY));
    return policy !== null && policy.usage === true;
  } catch (e) {
    return false;
  }
}

function loadTagManager() {
  const containerId = document.body.getAttribute('data-gtm-container-id');
  if (tagManagerLoaded || !containerId || !navigator.cookieEnabled) {
    return;
  }
  tagManagerLoaded = true;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
  const script = document.createElement('script');
  script.async = true;
  script.src = GTM_URL + containerId;
  document.head.appendChild(script);
}

if (analyticsAccepted()) {
  loadTagManager();
}

if (document.getElementById('acceptAllCookiesBtn')) {
  document
    .getElementById('acceptAllCookiesBtn')
    .addEventListener('click', loadTagManager);
}
