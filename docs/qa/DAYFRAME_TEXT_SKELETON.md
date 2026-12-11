# Dayframe text-only interface review

Owner directive: indefinite artwork lock, #325 base ed5fa6a7fa329e0f595f70710268d1829ffedbc7, reservation #108 7609002200. Scope: Dayframe presentation only. Original source blob 2a6532f5713d3d61c2915bf77e741b2c39f7388e. No assets, host, gameplay, date calculations or save authority changed. The parent PhonePanel supplies the single vertical ScrollView and back navigation.

## Screen diagram
```
PHONE HEADER (current date/location) [fixed by parent]
+--------------------------------------+
| Current weekday/date/time [output]   |
| Browsed month/year [live output]     |
| Previous month | Next month          |
| Return to today [inputs; wrap]       |
| Mon Tue Wed Thu Fri Sat Sun [output] |
| Calendar cells; today outlined       |
| Today's committed activity [output]  |
| Recent committed activity [output]   |
| Calendar limitations [output]       |
+--------------------------------------+
Parent vertical scroll; no nested scroller.
Back to phone / Back to story [parent controls]
```
No decorative placeholders needed: date cells are information, not art. Preserve artwork lock; no automatic restoration. Alternative: horizontal calendar or nested activity tabs; rejected because existing calendar is read-only and additional gestures/navigation would obscure simple information. Month title is separate from controls to reduce horizontal squeezing; wrap labeled 48dp minimum controls at narrow width, disable return when already showing current month, retain date and historical activity as read-only. Missing/malformed duration shows Unavailable instead of NaN or fabricated zero. Current committed date remains the source of today's activity regardless of browsing.

## Evidence
Executed V8 exact extracted duration function 10/10 cases; 8/8 source anchors plus no Image/asset require/nested ScrollView check. Source-level only; no JSX compilation, React Native rendering, TalkBack, Android device, large-font or persistence test. Test runner for native node: tools/check_dayframe_text_skeleton.mjs. Verify on actual selected skeleton APK: narrow portrait and enlarged text, previous/next and current-month return, calendar at min/max dates, unavailable fields, parent back and scroll, ensure browsing does not advance game clock. No build dispatch. Integrator adopt only DayframePanel and evidence paths onto current compatible M3/skeleton lineage; don't overwrite peer files. Rollback omit this scoped commit or revert only its own changes; never restore assets. Full interface audit still open.
