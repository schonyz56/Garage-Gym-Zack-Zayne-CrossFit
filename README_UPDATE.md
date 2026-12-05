# Garage Gym: Woodcrest Programming Engine Update

## Deployment
Upload the files and `data` directory from this ZIP to the root of the existing GitHub repository, replacing files with the same names. Keep `data/movements.js` and `data/workouts.js` in the `data` directory. GitHub Pages should continue serving `index.html`.

## What changed
- New `engine.js` supplies 3-, 4-, and 5-day coordinated weekly schedules and four primary lifts.
- Four-week conservative training-max prescriptions with an easier fourth week; optional 1RM, 3RM, or 5RM records saved in existing browser-local storage.
- Secondary exercise suggestions, day-specific WOD format options, movement-fatigue checks, and a visible View Week panel.
- Strength-focused and aerobic days use lower-intensity finishers instead of automatically demanding WODs.
- Existing movement library, named WOD catalog, equipment manager, and general interface remain.
- Additional Node tests cover weekly schedules, strength prescriptions, and fatigue checks.

## Important limitations of this first implementation
- Strength cycle week is selected manually; no automatic advancement or attendance tracking.
- The week is a repeating template, not a dated calendar plan; no automatic missed-session rescheduling.
- Training max changes are not automated; enter updated best lifts when appropriate.
- Movement compatibility uses approximate name/category heuristics, not comprehensive movement metadata.
- Generated WOD time targets are estimates, not athlete-calibrated completion predictions.
- Manual format selection can override the automatic day's preferred format.
- No athlete profiles, cloud sync, integrated timer, or coach mode.

## Testing
From the project root, run `npm test` (Node required). Tests validate 178 movement records and basic planning/strength/fatigue logic. Test the live interface and equipment customization before relying on the update.
