# Snip Visual Language

A dark, minimal interface with a warm hero glow and a chat-like input centerpiece.

## Tokens

- Background: `--snip-bg: #0a0a0f`
- Surface: `--snip-surface: #101119`
- Surface (input shell): `--snip-surface-soft: #151727`
- Text: `--snip-text: #f6f6fa`
- Muted text: `--snip-muted: #a8acbd`
- Strong muted/link-secondary: `--snip-muted-strong: #c8cde2`
- Link accent: `--snip-link: #ffc2ab`
- Border: `--snip-border: rgba(255,255,255,0.12)`
- Border emphasis: `--snip-border-strong: rgba(255,186,156,0.36)`
- Accent gradient: `--snip-accent-gradient: linear-gradient(95deg, #ff9d7f 0%, #ff7aa8 48%, #ffb770 100%)`
- Radii: `--snip-radius-sm: 14px`, `--snip-radius-lg: 22px`
- Shadow: `--snip-shadow-soft: 0 12px 36px rgba(0,0,0,0.35)`

## Typography

- Font stack: `"Sora", "Avenir Next", "Segoe UI", sans-serif`
- Hero headline: `clamp(2rem, 4.2vw, 3.2rem)`, weight `700`, tight tracking
- Body/captions: neutral sans with muted contrast for secondary copy

## Spacing

- Page top breathing room: large vertical offset before hero
- Content width: centered, max ~980px
- Card and table spacing: comfortable, readable row rhythm

## Glow + Atmosphere

- Fixed top glow band (`position: fixed; left: 0; right: 0; pointer-events: none`)
- Layered warm radial gradients (coral/pink/orange)
- Glow sits behind content and spans full viewport width

## Component Mapping

- Header becomes hero: centered headline + short muted subline
- URL form becomes a chat-style pill shell with attached gradient action button
- Success/error messages become subtle rounded notices
- Links list stays in a rounded surface card with quiet borders and muted headers
