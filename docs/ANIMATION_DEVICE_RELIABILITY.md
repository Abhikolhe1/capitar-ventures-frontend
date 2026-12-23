# Animation and device reliability: incident and prevention guide

## 2 December 2026: Venture Debt hero wheel handoff

Reported on desktop Chrome with mouse/trackpad, leaving the live Venture Debt
hero. In automated 1440 x 900 Chrome, the chapter bar's unconditional
`data-scroll-native` bypassed Lenis when it crossed the stationary cursor. Small
40px wheel inputs stalled around the same position and switched to native 40px
steps. Removing the bypass keeps vertical gestures on Lenis; `allowNestedScroll`
still permits horizontal scrolling in the compact chapter bar.

The large SVG glow's Gaussian blur also increased frame rendering time during
the hero fade. Cache the glow using `will-change: transform`, and promote the
copy's opacity. Do not promote/isolate the entire artwork wrapper: that changes
the glass image's `lighten` blending at full opacity. An automated live-content
A/B measured 20 frames above 30ms before and 3 with the glow cached in the sampled
handoff; timing depends on hardware/load and is diagnostic, not a test threshold.

Regression coverage uses real wheel events over the chapter bar, small forward
and larger reverse deltas, OS reduce/normal/system with a legacy saved reduction,
hero fade restoration, and compact horizontal chapter scrolling. Production build
and existing desktop/mobile navigation checks passed. Native Chrome's page tree
was accessible, but its screenshot captured the foreground editor, so this does
not establish visual verification in the user's existing Chrome window. Physical
trackpad and phone checks remain pending.


Recorded: 2026-11-05. Applies to the home page, venture debt page and future screens.
This is a living incident record and implementation/verification contract for
Codex, Claude and human contributors. Root `AGENTS.md` and `CLAUDE.md` point here.

## Incident

The user reported that animations did not work in the normal Chrome window on
the same PC where automated Chrome recordings appeared to work.

There were two independent problems:

1. **Product behavior depended on the OS preference.** Chrome reported
   `prefers-reduced-motion: reduce` on the PC. Separate JS and CSS checks disabled
   venture debt's pixel reveal, desktop pinned progression, smooth scrolling and
   page-color transitions. Some other homepage reveals continued, making motion
   behavior inconsistent across the site.
2. **The verification setup masked the problem.** Automated sessions used a fixed
   viewport and `no-preference` motion emulation. Some tests also jumped directly
   to scroll positions. Their recordings showed genuine rendering in a separate
   browser session, but did not establish normal mouse-wheel behavior in the
   user's existing Chrome profile. Presenting them as that proof was incorrect.

Before the fix, a separate Chrome diagnostic with motion emulation removed and
a 1440 x 730 CSS-pixel viewport reported OS reduction, a static signal panel,
a 547px track and no Lenis smoothing. Forcing `no-preference` made the panel
sticky, the track 2810px high and enabled smoothing. After the fix, the same
real-system diagnostic retained OS reduction while the site had a sticky panel,
a 2810px track and smoothing. These are diagnostic/test results, not observation
of the user's existing normal-profile window.

## Approved product behavior

The user requested animations to work on as many devices as practical. The
explicitly approved policy for this project is:

- Full motion is the site's default even when the OS requests reduced motion.
- User update on 5 November 2026: remove the toggle and always use full motion.
- Ignore previous saved `capitar-motion` reduction choices.
- This is a site-specific policy. Do not change Windows/browser preferences or
  falsify native `matchMedia` results to make the effects or tests work.
- Phones keep native touch scrolling. At compact widths or heights, use readable
  unpinned content and card reveals rather than forcing a desktop-sized sticky panel.
- Autoplay restrictions, unsupported APIs and media errors must leave usable
  content. Do not hide essential information behind a successful animation.

This full-motion default is an explicit project decision, not a general
accessibility recommendation for other products. Changes to it need an explicit
product decision and corresponding tests/documentation updates.

## Implementation contract for every new screen

1. Use `useSiteReducedMotion()` in React effects and
   `isSiteMotionReduced()` in event callbacks from `src/hooks/use-site-motion.ts`.
   These helpers always return full motion; do not add a preference store.
2. CSS effects use `html[data-motion='full']` / `html[data-motion='reduced']`.
   CSS-in-JS can scope rules with `html[data-motion="reduced"] &`.
   Do not introduce direct `prefers-reduced-motion` gates for product effects;
   OS queries remain appropriate for diagnostics or browser-compatibility detection.
3. Dispose/rebuild timelines, observers, listeners and animation frames when the
   site choice or content changes. Explicit reduction must reveal content rather
   than freeze a hidden heading, card or canvas overlay.
4. Match JS and CSS breakpoints. Venture debt currently pins only at widths of
   at least 900px and heights of at least 640px. A compact layout is expected;
   a missing reveal, inaccessible row or blank image is not.
5. Reuse the compatibility bootstrap and existing visibility/image-loading
   safeguards. Keep canvas pixel ratio bounded, handle source/viewport changes,
   and do not consume a reveal before its image arrives.
6. Test user input paths: wheel, reverse scroll, touch selection, keyboard/anchor
   navigation as relevant. Programmatic scroll-position tests complement these;
   they cannot replace them.

## Validation before reporting success

Blog listing note (18 November 2026): use a full-viewport hero (`min-height:
100svh`, with a 100vh fallback), as requested for consistency with the site's
other pages. Do not use the fixed 602px Figma authoring-frame height as the
responsive page height. A short hero can otherwise trigger the shared color
handoff at scroll zero. The blog now uses the existing shared timing without
special overrides. Verify the hero's viewport coverage and wrapper opacity
at scroll zero, not just a child heading's own opacity.

For changes affecting motion or layout, select meaningful checks from this matrix.
For text-only changes, do not add redundant animation tests.

| Condition | Required evidence |
| --- | --- |
| OS normal and reduced motion | Full site motion remains available under both, without faking native preference queries |
| Site reduced/full choice | Live updates, no hidden content, saved choice, restore full motion |
| Real system preference | Use `page.emulateMedia({ reducedMotion: null })`; default Playwright contexts can emulate normal motion |
| Desktop wheel and reverse scroll | Active card/step changes; pixel reveal reaches completion |
| Narrow phone / touch / short landscape | Native scrolling, usable rows, card reveal and no horizontal overflow |
| Current Chrome, Firefox and WebKit | Record actual engine coverage and skips; WebKit on Windows is not an iPhone |
| Blocked storage / media or optional API failure | Site loads, controls work where possible, content stays readable |
| User's existing browser, if reported broken | Inspect that exact local URL/profile/window and reproduce with normal input |

Representative sizes: 390 x 844, 768 x 1024, 1366 x 600, 1440 x 730 and
1440 x 900 CSS pixels. Include the reported device size, zoom and input type;
these examples are not a universal device list.

Start the frontend and CMS using the README instructions. Then, as appropriate:

```sh
npm run build
npx playwright test tests/site-motion.spec.ts
npx playwright test tests/animation-preferences.spec.ts tests/venture-debt.spec.ts tests/venture-debt-devices.spec.ts tests/motion-refinements.spec.ts tests/page-color-flow.spec.ts
npx playwright test --config playwright.motion.config.ts
```

Install the required test engines with `npx playwright install firefox webkit`
if missing. The Chrome project uses installed Google Chrome. The dedicated
motion config records automated Chrome clips under ignored `test-results/`.
Those clips are labeled automated test evidence. Firefox's mobile-context
emulation is unsupported and is explicitly skipped; other Firefox checks run.

Set `PLAYWRIGHT_BASE_URL` when validating a different local/public origin. Verify
that requests and media load from the intended CMS too. A successful HTTP response
alone does not verify animation.

## Local-browser recording rules

When the user requests a recording of their device/local browser:

1. Use the existing requested Chrome window/profile and actual localhost or
   supplied tunnel URL. Do not silently replace it with a clean test profile.
2. Record the visible browser window/tab with a local recorder. Show enough
   browser context to identify the origin; avoid unrelated windows and private data.
3. Scroll slowly in small native wheel/touch increments, pause to show reveals,
   and reverse direction. Do not use `scrollTo` jumps, force motion preferences,
   or present an earlier/different session as the current local recording.
4. Inspect the saved video for visible content, understandable pace, actual
   animation and successful playback before handing it over.
5. If the window is minimized, permissions are pending, or the tool stops,
   report that exact limitation. Keep the requested local recording **pending**.
   Never substitute automated footage without the user's agreement.

## Verification status and remaining work

| Item | Status as of 2026-11-05 |
| --- | --- |
| Shared site motion policy and control | Implemented |
| Production build | Passed; existing unused-import and bundle-size warnings |
| Chrome regression run | 26 passed |
| Focused Chrome preference/touch/storage run | 7 passed |
| Chrome/Firefox/WebKit motion run | 15 passed, 1 unsupported Firefox mobile emulation skipped |
| Public tunnel real-system/native-wheel check | Passed in a separate automated Chrome session |
| Automated Chrome wheel reveal completion with no motion emulation | Passed; generated a separate approximately 6-second clip |
| Slow-scroll recording of the user's existing Chrome window | **Pending**: window was minimized and no such recording was captured |
| Physical iPhone/iPad and lower-powered Android validation | **Pending** |

Do not mark the pending rows complete from these automated results. Do not
claim support for every device. Build targets (Chrome 64+, Firefox 60+,
Safari/iOS 12+, Chromium Edge 79+) are compatibility targets, not certification
of those historical browser versions, physical hardware or GPU performance.

## Keep this record current

For each new device-specific issue, append: date, affected screen, local/public
URL type, browser/OS/version, CSS viewport and zoom, input type, native and site
motion preferences, reproduction steps, cause, fix, exact checks/results and
remaining physical-browser checks. Record no secrets or private browsing data.

## 5 November 2026: separate signal background and foreground

Four Signals now keeps the navy/glow card background fixed and animates only
transparent foreground artwork. Confirmed sequence: shield/network, capital
chart, target, repayment calendar. Figma sources: `2134:752`, `2295:2785`,
`2295:2782`, `2295:2788`, `2295:2789`. Original PNGs are retained with the
Figma image-fill crops; no screenshot is used as a runtime asset.

The reveal draws image tiles onto a transparent foreground canvas and returns
to the image after completion. It preserves the 250 ms start delay and
image-loading/resize safeguards. Per-signal CMS images remain supported; missing
CMS images use the corresponding local artwork, rather than repeating the first.
Compact layouts retain native scrolling and their existing active-row behavior.

## 6 November 2026: prevent raw signal artwork flashing before reveal

The user reported the next full foreground image appearing before its pixel
animation. The image previously rendered with default opacity, reset in a passive
effect, and became visible again during effect cleanup. Source/index changes could
therefore expose it before the next reveal initialized. PixelReveal now renders
the foreground hidden and initializes/reset paints in a layout effect, before
browser paint. Cleanup only disposes resources. The raw image becomes visible at
reveal completion; a missing or throwing canvas context still exposes the fallback
image. The fixed background and 250 ms start delay are preserved.

Validation at localhost:3041: automated desktop wheel progression through all
four signals and reverse scrolling, sampling every animation frame with OS reduce,
no-preference and real-system preference; saved reduction choice remains ignored.
Existing desktop/phone layered-artwork completion checks also pass. These are
automated browser checks, not physical-device certification.

Figma comment numbering was confirmed by the user after the connector reached
its tool-call limit; local-browser access was unavailable. Physical-device
validation remains pending as described above.

## 12 November 2026: About Us section discovery

The About Us page nested every below-hero section inside a div. The shared color-flow hook selects main > section, so it could discover only the hero and footer. Keep About sections directly under main; MainLayout now accepts an optional main ref/class for page-scoped reveals. The page-specific hook reuses createDirectionalReveal for larger text, heading-child and original-artwork entrances and rebuilds after CMS updates. No OS preference gates, toggle, scroll pinning or replacement artwork were added.

Observed intermediate and settled text/artwork entrances and section-color handoffs using normal wheel input in the user's existing Windows Chrome window at localhost:3039/about-us. Automated tests separately sample intermediate artwork opacity/transform and canvas colors under OS reduce, no-preference and real-system preferences; they wait for the lazy-loaded page before recording frames. This does not certify physical mobile hardware.

## 12 November 2026: blend About artwork with the canvas

The first About reveal moved full-bleed source artwork down 56px independently of the scroll color canvas. The opaque image fills and clipped SVG then exposed rectangular top/side edges during handoffs. About background layers now stay fixed in section-sized artwork surfaces. The shared color-flow hook grades these opt-in surfaces by their source section color, smoothly removing opaque backgrounds while the canvas changes tone and restoring them in both scroll directions. Source-edge masks follow the Homepage background treatment; light and dark source layers use multiply/lighten compositing. Text and card directional reveals remain separate. Original Figma files, source crops, CMS media and native touch scrolling are retained.

Regression checks sample fixed surface transforms, intermediate opacity/color values, and light-blue handoffs for every section at desktop and phone widths. Existing normal-profile Chrome wheel verification complements automated engine coverage.

## 14 November 2026: mobile Four Signals sticky progression

The user requested the desktop-style scroll sequence on mobile while preserving
all four signal titles and the matching artwork in view. Four Signals now opts
into a compact sticky panel below 900px wide at viewport heights of at least
600px. Only the active description expands, and native page scroll advances the
existing foreground-art reveal in both directions. Selecting a title also moves
to its scroll interval. No wheel/touch interception was added. Shorter viewports
retain expanded native document flow; desktop and the process panel retain
their existing layout and behavior. This is a user-authorized mobile exception
to the earlier unpinned compact-layout guidance, sized for the mobile viewport.

Validation uses localhost:3039: TypeScript, targeted ESLint and production build;
Chrome mobile layout checks at 320x600, 390x844 and 768x1024; scroll progression,
reverse scrolling and title selection under OS reduce, no-preference and system
preferences; and short-screen/desktop layout regression. Native touch input was
also emulated at 390x844 under OS reduce, observing artwork indices 0, 1, 2, 3
without Lenis on the coarse pointer. Saved first/last states were visually
inspected. These checks do not certify physical phones or historical browsers.

Firefox and WebKit mobile checks cover the same three OS preferences, viewport
fits and short-screen/desktop resize behavior. Initial runs exposed test waits
that started before deferred CMS/fallback content was ready under concurrent
build/browser load; tests now await the page's aria-busy=false state. The affected
cases passed on retry. Existing six Venture Debt device regressions passed
(including the deferred-content wait retry). Production build reports the
existing app unused-import and large-chunk warnings.
Firefox's synthetic native wheel inertia also continued after the reverse-scroll
assertion reached signal zero, racing a subsequent automated title click. The
selection check now waits for scroll position to settle before beginning that
separate interaction; its retry passed. No runtime wheel interception was added.

Mobile spacing follow-up: the viewport-height Signals panel centered a compact
content group, leaving excessive blank space above and below. Its mobile-only
alignment now places text and artwork together at the top with 8px internal
padding, and lets artwork grow to 350px on taller screens (short-screen sizing
is retained). Desktop CSS and scroll progression are unchanged.

Mobile ratio refinement: the user requested 60% for signal text and 40% for
artwork. The mobile sticky panel now uses 3fr/2fr grid rows, preserving the
original artwork aspect ratio inside its row. Text keeps a min-content floor
on short screens so all four choices remain readable. Desktop is unchanged.

16 November follow-up: adjusted the mobile allocation to 65% text / 35% artwork
at the user's request for a slightly shorter image. The text min-content floor,
artwork aspect ratio and desktop layout remain unchanged.

## 16 November 2026: With Capitar mobile sticky steps

At the user's request, With Capitar now opts into the same native-scroll mobile
progression as Four Signals below 900px wide and at least 600px tall. Its own
compact panel keeps the heading, introduction and all four step titles within
one screen; only the active description expands. The existing decorative SVG
curves are retained. CSS is scoped to mobile; desktop layout/progression are
unchanged. Shorter viewports retain the original expanded document flow. The
shared hook's opt-in parameter is named mobileEnabled to cover both panels.

Validation at localhost:3039: TypeScript and targeted ESLint passed. Twelve
Playwright checks passed, including forward/reverse wheel progression under OS
reduce, no-preference and system settings, 320x600/390x844/768x1024 panel fits,
and existing Venture Debt desktop/compact-width regressions. Chrome touch
emulation at 390x844 under OS reduce traversed steps 0 through 3 with no Lenis
on the coarse pointer. First/last mobile screenshots were visually inspected.
These are emulated checks, not certification on physical mobile hardware.

## 16 November 2026: keep inactive mobile process descriptions closed

The compact-layout fallback explicitly expanded every With Capitar description
below 600px tall, while taller pinned panels inherited a delayed visibility
transition on outgoing text. The user requested desktop-style active-only copy
on all mobile heights. Inactive mobile descriptions now collapse to zero height
and hide immediately, including short native-flow layouts. The active step still
uses the existing reveal; scroll tracking, native touch and desktop CSS are
unchanged. Added short/tall mobile regression coverage checks all three inactive
descriptions have zero height while stepping forward and back.

## 19 November 2026: CMS team portraits cropped after fallback replacement

React can retain an empty style attribute after removing the fallback portrait's
inline crop. The img:not([style]) selector then stops matching CMS photos, leaving
them at intrinsic size and showing a corner instead of the face. CMS portrait
sizing now uses an explicit data-cms-portrait marker, independent of inline style
attributes. Original Figma fallback crops and the motion policy remain intact.
Portrait alt text uses the member's name, role and Capitar Ventures. Verification
must inspect fitted image bounds after asynchronous CMS replacement and scroll
reveals, rather than treating a successful image load as proof of correct display.

## 23 November 2026: About Us Belief pins like With Capitar

The user reported The Belief section did not stay sticky while scrolling. Its
hook only pinned at `(min-width: 900px) and (min-height: 700px) and (pointer: fine)`
and also gave up when the content was taller than the viewport, so touch-capable
laptops, windows under 700px tall and all phones never pinned. Belief now uses
Venture Debt's With Capitar breakpoints in both JS (`beliefStickyMedia`) and CSS:
desktop pins at >=900x640 (68px offset), and mobile opts into a compact panel at
<900px wide and >=600px tall (62px offset, 58px at <=700px wide). Desktop sizes
scale with `svh` clamps. Mobile shows the intro and every principle title, and
only the active description expands. Phones up to 720px tall get tighter spacing.
The ScrollTrigger start now reads the stage's CSS `top`. Native scrolling only;
no wheel or touch interception was added.

Validation used a fresh Vite server at 127.0.0.1:3042, because 3039 was serving
an unrelated app. TypeScript and ESLint passed. Seven Belief Playwright checks
passed in Chrome: wheel forward/reverse under OS reduce, no-preference and system
settings, plus panel-fit and progression at 1366x640, 768x1024, 390x844 and 320x600.
Screenshots at 1440x730, 390x844 and 320x600 were inspected. These are automated
Chrome results only. Firefox/WebKit, the user's own browser and physical phones
are pending. Unrelated: other About Us specs failed because the live CMS response
had no Mission section, so they timed out waiting for `#mission` or found 2 of 3
artwork surfaces.


## 1 December 2026: Venture Debt uses click-only accordions

The user replaced the earlier desktop/mobile pinned progression requirement.
First Principles signals and Solve With Us steps now use local selection state,
with no pinned track or scroll-driven selection. Both sections remain in normal
document flow at every viewport height. Clicking or keyboard-activating a title
changes the active description and retains the existing signal artwork reveal.
Before You Decide places its description below the heading across the container.

The uploaded square CMS PNG contains large transparent margins. Header, mobile
drawer and footer share alpha-bound cropping at original resolution, cached per
source. SVGs pass through unchanged; canvas/CORS failures retain the source image.

Validation: local automated Chrome checks cover 1440x900, 390x844 and 1366x600,
OS reduce/no-preference/system preferences, old saved reduction choices, wheel
and reverse wheel preserving selection, keyboard selection, description width,
and the actual uploaded PNG as a local fixture. Physical device checks remain
pending; automated results do not certify the existing user browser/profile.

## 1 December 2026: PNG logo downsampling

The supplied `Capitar logo-02.png` has a 4167px square artboard and approximately
3889px-wide visible artwork. Cropping alone still left the browser shrinking that
artwork to a 121.5px slot. BrandImage now progressively downsamples with high-quality
canvas filtering and supplies prepared 1x–4x PNG sources. The desktop/footer slot
uses a whole 122px width; the mobile header retains its 112px width. Original file,
transparent padding detection, CMS replacement support and unavailable-canvas/CORS
fallback are retained. SVGs remain unchanged.

Automated Chrome verification covers desktop/mobile layout at device pixel ratios
1, 2 and 3, plus existing footer alignment and click-flow checks under normal,
reduced and real-system OS preferences. Compared before/after logo crops visually.
These results do not establish physical-device or existing-profile behavior.

## 23 December 2026: accessible content reveals

The Capitar accessibility request updates the earlier full-motion policy for content
entrance and directional scroll reveals. These now use opacity and transform only,
reveal immediately when focused, and show immediately under the OS reduced-motion
preference. Use the shared `reducedRevealMotionQuery` for these effects. The hero
video, logo marquee and other site motion retain the earlier policy. Legacy saved
choices are still ignored. Check both normal and reduced motion, preference changes,
and keyboard navigation when editing or adding reveals.
Local automated Chrome verification with bundled fallback content: zero reveal
wrappers with hidden visibility on Home, About Us, Venture Debt and Portfolio;
all checked reveal wrappers fully opaque under OS reduce. The audit's broad hidden
text query also counts intentionally collapsed controls (inactive case-study
captions, team biographies and Venture Debt signal details). Check reveal targets
separately from these interactive panels. Live CMS and deployed-site checks remain
pending.