# [Mill Shift](https://coolcode.ca/millshift/)

By Jeffrey Dyer

Are sawmills making more lumber or just shipping more? Compare production, shipments and stocks by region since 2014.

<!-- coolcode:guide -->
Choose British Columbia and compare September with the same month a year earlier. Stocks measure lumber on hand. Production and shipments measure flows during a month.
<!-- /coolcode:guide -->

## Sources and interpretation

Source and credit — Adapted from Statistics Canada, Monthly Sawmills Survey, [table 16-10-0017-01](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1610001701), [full CSV ZIP](https://www150.statcan.gc.ca/n1/tbl/csv/16100017-eng.zip), accessed December 24, 2026. Used under the [Statistics Canada Open Licence](https://www.statcan.gc.ca/en/reference/licence). This independent adaptation has no implied endorsement.

The first capture spans January 2014 through September 2026. It preserves 54,885 cells across 15 geographies, 405 vectors and 153 months. Of these, 36,137 have numeric values. Use month and vector as the key within each edition. The original value is in thousands of cubic metres. The derived cubic_metres column scales that value by 1,000. It does not increase measurement precision.

Keep blank observations and source flags. In particular, x means confidential, F means too unreliable to publish, E requires caution and .. means unavailable. A through D indicate data quality. Even reported zeroes can reflect rounding. The estimates from 2014 through 2018 are modelled and methods changed in 2019. Canada, provinces and B.C. subregions overlap. The northern interior also includes Yukon, the Northwest Territories and Nunavut. Avoid adding total categories to their components or adding stocks across months. Output movements alone cannot establish a mill closure, layoff or cause.

Run `python3 refresh.py` monthly using Python 3.10 or later, Python standard library and curl. Each check records UTC time, source ZIP SHA-256 and CSV SHA-256 in `captures/`. Changed editions receive new filenames. To reproduce a capture from the matching source ZIP run `python3 refresh.py --source 16100017-eng.zip --out replay`. Offline mode uses the file modification time. Recheck source notes before accepting survey changes.

## Extending the archive

Run `python3 build.py` offline after each successful refresh. Keep all distinct editions and check manifests. The browser uses the newest checked dataset and records changes to existing vectors since the preceding distinct release. The modern source is monthly. Annual comparisons use the same month and require a positive, published prior value. Inspect source flags before interpreting changes. Missing months break the chart. Update the category validation and unit assumptions in refresh.py whenever the survey changes its classification.

For historical context, captures/16100045-eng.zip stores the entire inactive Statistics Canada [table 16-10-0045-01](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1610004501), including its table metadata, with 22,356 source rows for 2003–2018. The archive manifest retains the source address, capture date and checksum. The separate historical display filters to 2,232 monthly softwood production cells under the earlier Standard Classification of Goods. Avoid splicing the overlap with the current table.

Selected British Columbia mill announcements link directly to the company or news report. These are reviewed examples, separate from the regional data. Add further events to the events list in index.html with an announcement date, attributed source, location and type of action. Do not convert an announcement into an effective closure date without checking.


## Expand or customize

The website runs locally in the visitor's browser. Public files live in web/. The site's shared navigation and anonymous aggregate counters receive no selected values. The [public dataset](https://coolcode.ca/millshift/data.json) is a JSON export of the same values used for the display. See [the last successful check](https://coolcode.ca/millshift/status.json) for the UTC check time. Observation dates and report editions are separate.

Use Python 3.12 on Linux with curl, zoneinfo, Node 24 and the packages in requirements.txt if present. From a clean checkout run the following commands.

```sh
if test -f requirements.txt; then python3 -m pip install -r requirements.txt; fi
python3 scripts/sources.py
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m pip install -r tests/browser-requirements.txt
python3 -m playwright install chromium
python3 tests/browser_smoke.py
python3 -m http.server 8000 --directory dist
```

For an offline build use the committed evidence and run only python3 scripts/build.py. To add a source, extend the appropriate parser and its domain checks, register a new program in collection.json if necessary, and update build.py and web/app.js to handle both the older and expanded data. Run scripts/sources.py to validate the extraction and rebuild the export. Do not edit saved editions. Review new classifications and suppression flags, inspect the diff, run the tests and commit the validated data with the code.

The refresh workflow checks weekly at the UTC schedule in .github/workflows/refresh.yml. Its manual dispatch repeats the same check. Each validated run adds a dated receipt in checks/. An unrecognized edition, download error or failed test stops the workflow before the archive commit or Pages upload. The separate guard covers the collector and its own schedule. Update the hub operations inventory alongside any schedule change. Push main for GitHub Pages with Actions as the source. PRs only build and check. Never commit dist/.
