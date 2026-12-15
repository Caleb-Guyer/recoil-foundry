# Browser release checks for 6.0

**6.0.0-rc.3 is for testing.** See [support](browser-support.md), [notes](releases/6.0.0-rc.3.md) and [page copy](itch-io/candidate-opening.html).

1. Build a clean checkout with Node 24 and npm ci. Use the four regular shards, all eight maximal shards, TypeScript and the production build. Verify the installed version, root index, third-party notices and every asset in the ZIP. Keep the exact-commit workflow gates.
2. Migrate old saves, resume all three modes and test failed imports, quota, competing tabs and recovery. Use a copy of the previous profile. Never overwrite the only backup.
3. Run the [Campaign proof](../scripts/finish-campaign.ts) with an output JSON path. Check real input with three new players on the same archive, a returning license run, a melee finale, all jobs and endings. Record failures as well as clears.
4. Run diagnostics on physical target hardware. Keep reports for Quick, Soak and Quick with Reduced Effects. Check keyboard, controller, touch, focus, browser-specific recording and audio through headphones and speakers.
5. Confirm game and media attribution, permissions, accessibility and store information. Keep historical release notes and the current description when merging edits. Obtain release authorization before pushing a deployment branch, tagging or replacing uploads.
6. On a release commit recheck package, tag, title, About, backup and feedback versions. Compare every published asset with the archive on both hosts. Document host changes. Test a fresh embedded playthrough, upgrade, drill, save, reload and export.
7. Archive commit, hash, public evidence and prior build. If recovery is needed, stop promotion and protect profiles before changing builds. Prefer a compatible forward fix when a previous reader rejects new slots. Retain both backups.
8. Review [issues](https://github.com/Caleb-Guyer/recoil-foundry/issues) at launch, after one day and after a week. Handle broken startup, lost progress, mandatory blockers and broken endings immediately. Group duplicates and consolidate lesser fixes.

## Historical closeout

**Closed for the 2.98.0 browser release · 20 September 2026.**

No required launch tasks remain. Completed work has been removed from this list. Future fixes and updates can continue; the Unity/Steam remake is a separate project.

The owner requested one final pass to finish the game after asking for best effort wherever tests could not be performed. Unavailable external player observations, human balance/duration acceptance and physical audio listening are **accepted release limitations**, not passed tests. Their status and the final verification evidence are preserved in the [release closeout](browser-release-closeout-2.98.0.md) and [support list](browser-support.md).

The complete browser scope is twenty rooms across five areas, 100 upgrades and branching builds, optional encounters and events, Daily runs, Overtime, Practice, Workshop, recaps/replays, Logbook, endings and cosmetic commendations. No further feature expansion is required for this release.

## Evidence archive

- Balance: [item 1](balance-closeout-2.92.0.md).
- First-session implementation and self-audit: [item 2](first-session-2.93.0.md).
- Progress, backups and recovery: [item 3](progress-recovery-2.94.0.md).
- Settings and accessibility: [item 4](settings-accessibility-2.95.0.md).
- Performance and stability within the accepted support scope: [item 5](performance-closeout-2.96.1.md).
- Presentation, endings, credits and software audio checks: [item 6](presentation-2.97.0.md).
- Launch media, reporting and release packaging: [item 7 packaging](release-packaging-2.98.0-rc.1.md), [final acceptance and publication](browser-release-closeout-2.98.0.md).

[Play](https://caleb-guyer.github.io/recoil-foundry/) · [Stable release](https://github.com/Caleb-Guyer/recoil-foundry/releases/tag/v2.98.0) · [Report a problem](https://github.com/Caleb-Guyer/recoil-foundry/issues/new?template=bug_report.md)
