# Browser support

**6.0.0-rc.5 is a local release candidate.** The last verified public package was 5.50.0. Check Settings → About & credits for the running version. The [release checklist](browser-release-checklist.md) distinguishes local acceptance from public verification.

| Surface | Target for 6.0 |
| --- | --- |
| Current Windows Chrome and Edge, keyboard and mouse | Primary target. Verify a complete run on an ordinary laptop and a high-refresh desktop, including fullscreen and focus changes. |
| Firefox on Windows | Check the same core controls, load, audio, backup and replay. Clip export depends on browser support. |
| Controller, touch, small frames | Additional controls. Verify on physical hardware before advertising support. Prefer fullscreen and landscape. |
| Screen readers | Menus, prompts and status have text equivalents in places. The action canvas still relies on vision. |

## Start here

Play → Campaign starts with the Service pistol. Move with A and D, jump with Space, aim with the mouse and fire downward while airborne. Use H for current controls and Esc to pause. Try Learn to play or the title's melee drills without committing a run. Reduce effects and adjust sound, bindings and controller settings in Settings.

## Protect your progress

If a New Game+ run disappeared on an earlier build, keep that tab and any old backup. Try the same site, browser and profile on the corrected release before starting another Campaign. The current reader accepts completed and skipped first-shift hunts during Overtime. A checkpoint that has already been overwritten cannot be recreated from its seed.

- Campaign, Daily and Quick Shift have separate attempts. Continue restarts the current room. A saved Daily keeps its original UTC date. A new attempt in the same slot asks before replacing it.
- Progress is local to the browser, profile and site. itch.io and Pages keep separate copies. Private sessions, blocked storage or clearing site data can prevent recovery.
- In the original browser, choose Settings → Progress → Export backup before updating. Keep it. In the destination choose Import backup, check the preview, confirm and verify Continue. The import limit is 2 MiB in UTF-8. Undo import can restore the previous profile.
- If a warning appears, keep the tab open and export first. For a conflict save both tabs' backups separately before reloading. Importing replaces a profile. It does not merge two branches of progress. Older builds may reject profiles with new slots.
- A startup error has Reload and Get help. Check the connection or try a fresh tab. Avoid clearing site data. A failed optional view has its own retry.

## Privacy and support

Game progress and preferences use local storage. Backup files include your progress. Treat them as private. Share links can carry seeds, loadouts, route choices and challenge rules. Review copied reports and replay clips before sending. No gameplay analytics endpoint was found in the game client. Hosting platforms have their own policies.

Report reproducible problems through [GitHub Issues](https://github.com/Caleb-Guyer/recoil-foundry/issues). Include version, browser, site, input, mode, seed, room, tool, actions, expected result and actual result. Omit private files. Settings → Report an issue can draft a report.

## Historical measurements

The following table and performance limitations belong to earlier releases. The [5.6.0 publication record](validation/itch-5.6.0-publication.md) and earlier physical reports retain their original scope.

| Browser or input                 | Status                                                                                                                                                                                                                                |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Microsoft Edge on Windows        | Most thoroughly checked: owner-supplied Quick, twelve-minute Soak and Reduced effects reports, replay export/playback, keyboard/mouse, focus/fullscreen and basic run transitions. The inspected installed version was 153.0.4234.32. |
| Google Chrome on Windows         | Owner confirmed basic gameplay, Quick-test completion and replay export/playback. The inspected installed version was 153.0.8010.50. Longer measurements and individual lifecycle checks were waived.                                 |
| Firefox on Windows               | Owner confirmed basic gameplay. The running version was not provided. Longer measurements, replay export/playback and individual lifecycle checks were waived.                                                                        |
| Controllers and rumble           | Implemented, with automated input/failure/reconnection checks. Physical hardware verification was unavailable; treat this as experimental support.                                                                                    |
| Touchscreens and mobile browsers | Controls exist, but real-device acceptance was not completed. Experimental; not an advertised mobile release.                                                                                                                         |
| Safari, macOS and Linux          | Not verified for this release.                                                                                                                                                                                                        |

Browser versions above came from installed executables, not independently inspected About screens. Owner reports and agent-controlled embedded-browser measurements are distinguished in the [performance report](performance-stability-2.96.0.md), [Chrome receipt](qa/performance-2.96.1/chrome-owner-check.json) and [gameplay confirmation](qa/performance-2.96.1/browser-owner-gameplay-check.json).

## Hardware and performance

The measured Windows laptop has an Intel Core Ultra 9 275HX, about 31.4 GiB RAM and NVIDIA RTX 5080 Laptop GPU plus Intel graphics. The browser's active GPU was not identified. These are **test-machine specifications, not minimum requirements**. No representative lower-end laptop was available, and no minimum specification or universal 60 fps guarantee is published.

Reduced effects is available in Settings. It reduces camera shake, cosmetic particles and hit flashes while preserving attack warnings and physics. If performance is poor, try it and close other resource-heavy applications.

## Known limitations

- External first-time-player observations, human balance/duration acceptance and physical headphone/laptop-speaker listening remain unverified. They are accepted release limitations under the owner's best-effort final-release direction, with optional future feedback welcome. See the [release closeout](browser-release-closeout-2.98.0.md).
- The Edge stress reports contain occasional frame stalls, including a 141.7 ms maximum in the Soak run. Reduced effects did not remove every hitch. These remain known performance limitations, not fixed results.
- Extended tests in the embedded browser developed severe frame-delivery slowdowns. Their cause remains unresolved. The independently supplied Edge Soak did not reproduce that one-frame-per-second pattern. See the [investigation](stability-follow-up-2026-09-20.md).
- Physical controller reconnect/rumble behavior and low-end performance remain unverified. Additional browser stress and lifecycle tests were waived by the owner; unavailable hardware checks were deferred during [item 5 closeout](performance-closeout-2.96.1.md).
- Replay export depends on browser capabilities. Where export is unavailable, the game keeps replay viewing available when image decoding works and shows an unavailable message. Firefox exported-video playback has not been confirmed.

For a reproducible problem, [open an issue](https://github.com/Caleb-Guyer/recoil-foundry/issues/new) with the browser/version, game version, mode, seed, room and steps to reproduce. Reports are submitted manually; the game does not upload diagnostic data automatically.
