# cursor.com, captured from the live site

Captured on 2026-10-20 in a real browser at 1440x900 and 375x812, by reading computed styles and the site's own stylesheets. These are Cursor's real values, not estimates. Use them to understand the feel. Do not copy Cursor's brand (CursorGothic, the orange, the paintings, the cube logo). Warg's own values are in `04-DESIGN-TOKENS.md`.

## Theme tokens (from `:root`)

```
--color-theme-bg:            #f7f7f4   page background
--color-theme-fg / text:     #26251e   ink
--color-theme-text-sec:      ink at 60% (color-mix in oklab)
--color-theme-text-tertiary: ink at 40%
--color-theme-text-mid:      ink at 50%
--color-theme-accent:        #f54e00   text links only
--color-theme-card-hex:      #f2f1ed   dropdown and card surface
--color-theme-card-02-hex:   #ebeae5
--color-theme-card-03-hex:   #e6e5e0   logo tiles, feature panels
--color-theme-card-04-hex:   #e1e0db
--color-theme-card-warm-hex: #f3ede6
--color-theme-border-01:     ink at 2.5%
--color-theme-border-01-5:   ink at 5%
--color-theme-border-02:     ink at 10%
--color-theme-border-02-5:   ink at 20%   outlined button border
--color-theme-button-bg:     #26251e      filled button
--color-theme-button-hover-bg: #3b3a33
--color-theme-product-ansi-green: #1f8a65  (+52 diff counts)
--color-theme-product-ansi-red:   #cf2d56  (-0 diff counts)
--color-timeline-thinking: #dfa88f
--color-timeline-read:     #9fbbe0
--color-timeline-grep:     #9fc9a2
--color-timeline-edit:     #c0a8dd

--duration:          .14s
--duration-slow:     .25s
--default-transition-duration: .15s
--ease-out:          cubic-bezier(0, 0, .2, 1)
--ease-in-out:       cubic-bezier(.4, 0, .2, 1)
--ease-out-spring:   cubic-bezier(.25, 1, .5, 1)    used for nav, dropdowns, carets

--radius-xs: 4px   (cards, dropdowns, panels: Cursor uses 4px almost everywhere)
--radius-md: 8px
--shadow-flyout: 0 0 1rem #00000005, 0 0 .5rem #00000002   (barely visible)

spacing unit g = 10rem/16 = 10px at 16px root: g0.5=5, g1=10, g1.5=15, g2=20, g3=30
section padding block: 67.2px; hero padding-top 112px, bottom 67.2px; final CTA bottom 134.4px
container: 1300px max

type scale (rem at 16px):
  text-sm 14px  (nav, buttons)
  text-base 16px / 1.5
  text-md 22px  (feature titles AND feature descriptions, same size)
  text-md-lg 26px (hero h1)
  text-3xl 30px, text-4xl 36px (mobile menu links), text-xl 52px, text-2xl 72px (final CTA)
  product-sm 11px, product-base 12px, product-lg 13px  (inside the app mockups)
tracking: base .005em, md -.005em, md-lg -.0125em, lg -.02em, 2xl -.03em
leading: snug 1.25 (hero), snug-plus 1.3 (features), normal 1.5, product-base 1.333
```

## Header

```
<header class="bg-theme-bg px-g2 fixed top-0 left-0 z-50 w-full">
  height 52px, inner container 1300px
  background #f7f7f4, fully opaque. No backdrop-filter, no border, no shadow. Never changes on scroll.
<nav class="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">   links are centered on the viewport
```

Measured at 1440 wide: logo 96x24 at x=61; nav items 34px tall with padding 5.6px 15px, 14px text; Sign in 54x31 (padding 4px); Contact sales 110x27; Download 88x27. Gap between Contact sales and Download is 8px.

Buttons: full radius (9999px), 14px, padding 5.6px 10.5px 5.88px.
- Filled: bg #26251e, text #f7f7f4, 1px border same color; hover bg #3b3a33.
- Outlined: transparent, 1px border ink at 20%.
- Sign in: plain text.

## Nav link and dropdown CSS (verbatim rules from the site)

```css
.nav__link, .nav__btn {
  font-size: var(--text-sm);
  padding-inline: var(--spacing-g1.5);          /* 15px */
  padding-block: var(--spacing-v3/12);          /* 5.6px */
  border: 1px solid transparent;
  display: inline-flex;
}
.nav__link:hover, .nav__btn:hover,
.nav__btn[aria-expanded="true"], .nav__btn.is-active {
  color: color-mix(in oklab, var(--color-theme-fg) 75%, transparent);   /* hover = ink at 75% */
}
.nav__link:focus-visible, .nav__btn:focus-visible { outline: 2px solid var(--color-theme-fg); outline-offset: .3ch; }

.nav__btn-caret { opacity: 0; transition: opacity var(--duration) var(--ease-out-spring); }   /* small down arrow, appears on hover */
.nav__btn-caret__icon { transition: transform var(--duration) var(--ease-out-spring); }
.nav__btn-caret.is-active .nav__btn-caret__icon { transform: rotate(180deg); }

.nav__sub-nav {                                   /* positioned absolute, top: 100%, left: 0, padding-top 5.6px */
  opacity: 0; visibility: hidden;
  transform: translateY(-0.4rem);                 /* starts 6.4px ABOVE and drops into place */
  transition: opacity .14s cubic-bezier(.25,1,.5,1),
              transform .14s cubic-bezier(.25,1,.5,1),
              visibility 0s linear .14s;          /* stays visible until the fade-out ends */
}
.nav__btn[aria-expanded="true"] ~ .nav__sub-nav,
.nav__btn.is-active ~ .nav__sub-nav {
  opacity: 1; visibility: visible; transition-delay: 0s; transform: translateY(0);
}

.card--sub-nav {                                  /* the dropdown card */
  background: #f2f1ed; border-radius: 4px;
  padding: calc(10px - .15em) 15px calc(10px + .2em);
  box-shadow: var(--shadow-flyout);
}
.card--flyout::before { border-color: ink at 5%; }  /* hairline */
.nav__sub-nav__link { font-size: 14px; display: flex; }   /* rows 128x30, min-width 8rem */
.nav__sub-nav__link:hover { color: ink at 75%; }
@media (hover: hover) { .nav__sub-nav__link__icon { opacity: 0 } .nav__sub-nav__link:hover .nav__sub-nav__link__icon { opacity: 1 } }
/* external links show a small arrow that fades in on hover */
```

Product menu: one column of 8 links. Resources menu: two columns of 4. Each dropdown is a separate panel under its own button; there is no shared morphing panel.

## Logo animation

The header logo is an SVG, with a pre-rendered video (`logo-light-theme.mp4`, also .webm and .mov, 1.52 seconds) layered on top at opacity 0. When the page is first scrolled, the video fades in (`transition-opacity duration-500`), plays the cube tumbling once, and fades out, leaving the SVG. Measured: after scrolling 250px, the video went to opacity 1 at about 0.8 to 1.2 seconds, played to 1.52s, then returned to opacity 0. It did not play again on later scrolls or after returning to the top.

## Logo wall

8 equal tiles (`logo-garden-responsive-8`: 4x2 grid on mobile, 8x1 at 900px and up), tile bg #e6e5e0 family, 4px radius. Logos are monochrome (`filter: grayscale() brightness(0); opacity: .8`, hover opacity 1). The site also ships a flip variant (`.logo-flip-card-inner { transition: transform .6s ease-in-out } .flipped { transform: rotateX(180deg) }`, backface hidden, disabled under reduced motion) for cycling logos in place.

## Feature blocks

Each block: title and description are the SAME size (22px at md, `type-md`), line-height 1.3, tracking -0.005em. Title is ink. Description is ink at 60%. No bold. Below, "Learn about X →" in the accent color, 16px. The whole text block is one link. Blocks are about 715px tall (text plus product panel) with about 90px between them.

## Keyframes the site uses (selected)

```
navItemSlideIn   0% {opacity:0; translateY(-4px)}  100% {opacity:1; translateY(0)}   .25s ease-out-spring   (mobile menu items)
navItemFade      opacity 0 to 1, .25s
fadeSlideUp      0% {opacity:0; translateY(2px)}   (tiny 2px rises inside mockups)
fadeSlideRight   0% {opacity:0; translateX(-2px)}
tilePopIn        0% {opacity:0; scale(.7) translateY(3px)}  200ms ease-out
streaming-word-fade  opacity .4 to 1, 80ms ease-out   (words streaming in)
shimmer          background-position 200% to -200%, 1.6s linear infinite   (running step text)
mobile-chat-enter  opacity 0, translateY(12px) to 0, .42s cubic-bezier(.22,1,.36,1)
receipt-check    opacity 0 scale(.4) to 1, .28s cubic-bezier(.22,1,.36,1)
row-enter        opacity 0 translateX(-10px) to 0, .45s cubic-bezier(.22,1,.36,1)
fade-in          .14s cubic-bezier(.25,1,.5,1)
```

## Shimmer text (running steps)

```css
color: rgba(0,0,0,.38);
background: linear-gradient(90deg, rgba(0,0,0,.38) 0%, rgba(0,0,0,.38) 30%, rgba(36,35,28,.91) 55%, rgba(0,0,0,.38) 70%, rgba(0,0,0,.38) 100%);
background-size: 200% 100%;
-webkit-background-clip: text; background-clip: text;
animation: shimmer 1.6s linear infinite;   /* @keyframes shimmer { 0% {background-position: 200% 0} 100% {background-position: -200% 0} } */
```

## Mobile (375 wide)

- Header: logo left; "Sign in" text and a two-line menu icon right. One hero button: "Get started →".
- The product mockup is NOT scaled down. It keeps desktop size and is cropped by the right edge of its panel, so the phone shows a real-size slice of the app.
- Menu: full-screen sheet in the page background color. Close X top right. Links at 36px, tracking -0.72px, stacked (Models, Product, Enterprise, Pricing, Resources; the ones with menus expand). Items enter with `navItemSlideIn` (opacity 0, translateY(-4px), 250ms). At the bottom: full-width filled "Sign up" and outlined "Contact sales". Closing crossfades the sheet out over the page.
