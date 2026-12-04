# Wabi-sabi.click homepage guide

This document describes the homepage implemented in the repository as of December 2026. It is a guide to the current code and intended interactions; browser behaviour should be checked after changes, especially on mobile and when scrolling quickly.

## Purpose and design

Wabi-sabi.click is a digital studio offering custom websites, applications and connected systems. Its message is “We Make Business Faster”: less waiting and manual work, with faster applications, signups, conversions and operations.

The homepage uses an ivory background, near-black panels, olive and lime accents, gold details, large typography, a bonsai logo and illustrations of digital business workflows. Several sections are driven by page scroll: a section stays visually in place while its animation progresses, then the rest of the page continues. Reversing scroll generally reverses the animation.

## Page structure

The route is `app/page.tsx`, which renders `WabiLanding` and imports `app/landing.css`. The homepage sections, in order, are:

1. Navigation and hero.
2. Our Expertise: scrolling title and service carousel.
3. Faster business statement, inside the expertise panel.
4. Selected Work portfolio.
5. How It Works.
6. Our Specialities / Why Us.
7. Team.
8. Footer and legal dialogs.

The primary composition, section content, hero effect and scroll progress for the expertise panel are in `components/landing/WabiLanding.tsx`.

## Navigation

The sticky header contains the bonsai wordmark and links for Home (`#home`), What we build (`/what-we-build`), Work (`#work`), About (`#about`), and Get Started (email). It hides while scrolling down and reappears when scrolling up, near the top, or when focus is inside it. On mobile, a menu button reveals the same links; Escape closes the menu. A skip link leads to the hero heading.

## Hero

The headline is “We Make Business Faster.” Supporting copy describes faster applications, signups, conversions and operations. The composition includes a bonsai embedded in the headline, illustrations for applications and management systems, decorative stars, a short philosophy statement and a Scroll down link to `#services`.

When the visitor scrolls, the hero is intended to remain sticky while an image opens outward from the circle at the bonsai's position. The circular window moves toward the centre and expands until the management-systems image fills the viewport. The image scales back as it opens; the original hero content fades, and an overlay of the heading appears in white inside the image before fading. Page scrolling then continues into the expertise section. The effect uses native page scroll rather than blocking wheel input. With reduced motion, the expanding image and extra scroll distance are disabled.

## Our Expertise

This section introduces the six services: Fast Applications, Fast Funnels, Fast Signups, Instant Quotations, Business Automation and Management Systems. Each carousel card has a title, description, illustration and an email enquiry link with the service in the subject line.

The section is approximately seven viewport heights long. Its inner screen is sticky while scrolling: oversized repeating “Our Expertise” text moves horizontally behind the carousel, then the carousel fades into view. Continued scrolling moves its position smoothly from the first service to the last; after the final service the visitor continues down the page. The carousel also offers dragging, arrow keys, dots and navigation buttons. Its automatic rotation is disabled in this scroll-driven use. With reduced motion, the section shows the title and carousel without the long pinned sequence.

Implementation: `Expertise` and `serviceSlides` in `components/landing/WabiLanding.tsx`; carousel in `components/ui/3d-curved-carousel.tsx`; styling in `app/landing.css`.

## Faster business statement

Directly below the carousel, within the same dark expertise panel, is a large statement: “Faster applications. Faster signups. Faster conversions. Faster operations.” A bonsai emblem, connector line, “06 Core services. One goal.” and explanatory paragraph appear alongside it.

The statement remains sticky over a longer scroll area. The seven visual lines on the left are revealed in sequence as the visitor scrolls, then the page continues. Scrolling back reverses the reveal. Reduced motion displays all lines without the pinned animation. The scroll progress is calculated in `Expertise`; styles are in `app/landing.css`.

## Selected Work portfolio

The portfolio starts with the centred text ?Selected Work. Scroll to Explore.? The introduction fades and moves away as the visitor scrolls. Project screenshots then fly in from the lower corners, curl and settle into a grid. A lime glow grows behind the images; the section itself has no large dark background. On desktop the grid uses four columns; on phones the images use one column and pan upward through the long section. Scrolling continues after the sequence.

Projects come from `components/swiper-data` and use the existing laptop images under `public/popup-intro-imgs/`. The current implementation presents the images as an animated, non-interactive showcase: the separate project-name buttons were removed, and the image grid does not currently open project details. A project dialog implementation still exists elsewhere in `WabiLanding.tsx`, but the current portfolio does not trigger it.

The animation lives in `components/ui/card-deal.tsx`. Reduced-motion users get a static image grid. Keep the green glow if changing the section background; they are separate layers.

## How It Works

This section explains the studio's process in five steps:

1. Quick Intro: learn about the business.
2. Scope Check: define the right solution.
3. One Lead: one person guides the project.
4. Your Tools: work with tools the business uses.
5. Ready to Grow: put the solution to work.

“How It Works” moves horizontally behind a stack of cards. As the visitor scrolls, the screen stays sticky and the steps rise one at a time, curling and flattening onto the stack. They temporarily fill with a light tint before returning to their normal appearance. An olive glow remains behind the stack; there is no large dark background. The visitor continues down after the last step. Reduced motion replaces the animation with a readable static list.

Implementation: `Process` and `processSteps` in `components/landing/WabiLanding.tsx`; animation in `components/ui/step-stack.tsx`.

## Our Specialities / Why Us

This dark panel explains the studio's focus on custom digital solutions and includes cards showing the number of real projects, six core services and the “One Clear Goal: Faster” message.

An interactive values area contains ten labelled pills, including Customer focus, Collaboration, Less waiting, Custom solutions and Useful automation. They enter when the area comes into view. Visitors can drag them, and they spring back; keyboard users can focus a pill and use arrow keys. Reduced-motion settings simplify the movement. The project count is derived from the portfolio data and the service count from the services list.

Implementation: `components/landing/StudioValues.tsx`.

## Team

“The people behind the work” and “Small team. Faster business.” introduce Theo (Developer), Riegal (Manager) and Cyriel (Developer). They appear as interactive hanging badges. Badges can be moved and flipped to reveal a short bio and a “Say hello” email link; narrow screens use a carousel-style layout. Automatic badge flipping is off by default.

Implementation: `components/landing/TeamSection.tsx` and `components/ui/team-lanyard-rail.tsx`.

## Footer and dialogs

The footer provides navigation, Instagram and X links, an email address, a telephone link, a large wordmark, copyright, and buttons for Terms & Conditions and Privacy Policy. The legal buttons open dialogs. Dialogs close with the close button, Escape or a click on the backdrop; they lock background scrolling while open and restore focus when closed.

## Shared behaviour and maintenance notes

- `useHomepageEntrances` in `WabiLanding.tsx` applies entry animations to selected elements as they approach the viewport, except when reduced motion is requested. These are separate from the long scroll-driven effects.
- `app/landing.css` holds the homepage styling, breakpoints and reduced-motion overrides. Shared styles in `app/globals.css` also apply.
- The old `components/ui/tumble-deck-showcase.tsx` exists in the repository but is no longer used by the homepage portfolio. The current portfolio uses `card-deal.tsx`.
- Preserve native scrolling, keyboard access, readable reduced-motion alternatives and the ordering of sections when changing these effects.
- The description above records implementation and intent; it does not assert that every animation has been visually verified in every browser or device.
