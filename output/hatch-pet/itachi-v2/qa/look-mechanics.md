# Itachi Look Mechanics

Itachi is a rigid humanoid with a strong front-facing identity, long straight hair, and a cloak that should stay mostly body-locked. The look loop should read as attention and head orientation, not as a full-body turntable.

## Motion plan

- Anchor the feet, lower body, and centered cloak mass in place.
- Let the eyes lead first, then the head and neck follow, with only mild shoulder participation.
- Keep the hands together and mostly stable; do not invent prop motion.
- Let the hair fringe and side strands lag slightly behind the head turn.
- Use eyelid shape and eye direction for the strongest directional cue.
- Preserve facial proportions; do not warp or stretch the skull or cloak to force direction.

## Cardinal families

- `000` up: chin lifts, eyes track upward, hair fringe opens slightly around the face, body remains centered and calm.
- `090` screen-right: head turns right, right cheek becomes more visible, left side recedes, eyes clearly aim right, hair trails left a touch.
- `180` down: chin tucks, eyes look down, upper fringe overlaps the eyes a little more, shoulders settle lower.
- `270` screen-left: head turns left, left cheek becomes more visible, right side recedes, eyes clearly aim left, hair trails right a touch.

## Continuity notes

- Treat the cloak and hands as mostly rigid, with only slight follow-through from the torso turn.
- Keep the silhouette compact and readable in every direction.
- Intermediate poses should interpolate smoothly between the four cardinals without any whole-sprite rotation.
