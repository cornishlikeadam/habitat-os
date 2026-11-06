# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Prospective student residents evaluating whether a housing space can support their needs, routines, preferences, and accessibility requirements. Secondary audiences are SCADhome stakeholders, portfolio reviewers, and future contributors extending the shared room engine.

## Product Purpose

Habitat OS makes a student dorm understandable as an interactive, accessibility-centered digital twin. Success means a visitor can explore the documented Chatham room, compare spatial choices, and understand potential benefits or obstructions without the project overstating measurement certainty or accessibility compliance.

## Positioning

Unlike a passive virtual tour, Habitat OS uses one shared room and state model so that interaction, furniture layout, circulation, illustrative clearance checks, and narrative explanations respond to the same spatial changes.

## Operating Context

The first experience is a web-based Chatham dorm case study. It begins with a minimal onboarding moment, then puts the visitor inside a procedural 3D room. The implementation uses the existing-condition documents in `docs/reference/` and the decisions in `PROJECT_BRIEF.md`.

## Capabilities and Constraints

- Next.js App Router, TypeScript, Tailwind CSS, React Three Fiber, Drei, Zustand, and JSON-driven spatial data.
- One procedural room model with documented walls, openings, fixed elements, and major as-found furniture.
- Orbit and first-person pointer-lock navigation.
- Room dimensions, geometry, and layouts must be editable without changing rendering component code.
- Future layouts operate on the same stable object IDs and scene.
- Optional, user-enabled webcam hand tracking complements mouse and keyboard controls.
- Production accuracy awaits tape verification of dimensions called out in `PROJECT_BRIEF.md`.

## Brand Commitments

- Product name: Habitat OS.
- Experience title: Chatham Dorm - Adaptive Living Experience.
- The interface must label measured, inferred, and illustrative information honestly.
- The existing-conditions package is the visual and evidentiary reference for this first surface.

## Evidence on Hand

- `docs/reference/Chatham_existing_conditions_package2.pdf`: LiDAR-derived existing conditions and as-found furniture plan.
- `docs/reference/Residential future.pdf`: product vision, accessibility scenarios, and delivery priorities.
- `PROJECT_BRIEF.md`: approved source of truth for dimensions, layout behavior, assumptions, and release requirements.
- No verified accessibility audit or user-research findings are available and none may be fabricated.

## Product Principles

- Demonstrate a resident benefit with every feature.
- Keep evidence confidence visible.
- Use one shared spatial model rather than disconnected demos.
- Prefer reliable interaction over decorative complexity.
- Show spatial conflicts honestly instead of forcing a passing result.

## Accessibility & Inclusion

The experience must support keyboard operation outside pointer lock, visible focus, reduced-motion preferences, text equivalents for spatial controls, and selectable mobility, sensory, and limited-dexterity scenarios as they are added. Clearance overlays are educational targets only until verified against site data and applicable requirements.
