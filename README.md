# Downwind

A deer and duck hunting map for the phone: pins, wind by stand, a 7-day sit forecast, legal light, a hunt log and maps saved for no signal.

There is no account and no server. Pins, traced land and the log stay in the browser on the device that made them.

Maps come from USGS and USDA, the survey grid from the Bureau of Land Management, and the forecast from the National Weather Service. It uses Leaflet, SunCalc and the National Park typeface (licenses in `vendor/`).

Property lines and owner names come from Oklahoma's public OKMaps service, viewed live and not saved. They come from county tax maps and won't settle a boundary. Section, quarter and 40-acre lines are survey guides, not property lines. Check season dates with the Wildlife Department before you hunt.

Duck dates, limits and shooting hours were read from the Oklahoma Wildlife Department for 2026-27 and stop showing when that season is over. They are a summary, not the law.

Flight, the duck score, is an estimate. Sources and what was left out are in `duck.js`.

Stir, the deer movement score, is an estimate from published GPS collar studies. Sources and what was left out are in `lib.js`.

Each script does one job, and the first line of each says what. `app.js` starts everything.
