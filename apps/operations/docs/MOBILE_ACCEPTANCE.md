# Mobile acceptance

Use the same private hosted URL on phone and desktop. No mobile app installation is needed. The web manifest permits adding a shortcut to the home screen. There is no offline service worker, and an internet connection is required for hosted writes.

The development-only `/__qa/mobile?width=390` route renders the actual React application in a 390 × 844 iframe. Supported widths are 320, 360, 390, 412, 430 and 768 CSS pixels. This route is not included in the production Worker.

Acceptance covers:

1. Arabic RTL and English LTR navigation.
2. Bottom navigation, More menu and scrollable tools.
3. Order cards and form save, draft review and revision-specific approval.
4. File selection, order association, upload and download.
5. No horizontal page overflow. Filters may scroll within their own strip.
6. Native dialog focus, Escape/backdrop close, keyboard input, form values preserved through background refresh.
7. Readable 16px form inputs, 44px minimum main touch targets and safe-area bottom padding.

Browser viewport checks are not a physical-device hardware test. Keyboard behavior, browser zoom, Samsung Internet and Chrome on the user's actual handset still need a device check.
