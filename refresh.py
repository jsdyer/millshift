"""Build a monthly, long-format extract of Statistics Canada table 16-10-0017-01."""
import csv
import io
import re
import zipfile
from decimal import Decimal

URL = 'https://www150.statcan.gc.ca/n1/tbl/csv/16100017-eng.zip'
NAME = 'lumber'
PERIOD = 'month'

def normalize(data):
    result = []
    seen = set()
    with zipfile.ZipFile(io.BytesIO(data)) as z, z.open('16100017.csv') as handle:
        for r in csv.DictReader(io.TextIOWrapper(handle, encoding='utf-8-sig')):
            label = r['North American Product Classification System (NAPCS)']
            match = re.fullmatch(r'(.+), (production|shipments|stocks)(?: \[(\d+)\])?', label)
            if not match or (r['UOM'], r['SCALAR_FACTOR']) != ('Cubic metres', 'thousands'):
                raise ValueError('Review source units and NAPCS categories')
            date = r['REF_DATE']
            key = date, r['VECTOR']
            if not re.fullmatch(r'\d{4}-(?:0[1-9]|1[0-2])', date) or key in seen:
                raise ValueError(f'Invalid date or duplicate observation {key}')
            seen.add(key)
            species, measure, code = match.groups()
            value = r['VALUE']
            scaled = str(Decimal(value) * 1000) if value else ''
            result.append(dict(month=date, region=r['GEO'], dguid=r['DGUID'], measure=measure,
                               category=species, napcs=code or '', value=value, unit=r['UOM'],
                               scale=r['SCALAR_FACTOR'], cubic_metres=scaled, status=r['STATUS'],
                               symbol=r['SYMBOL'], terminated=r['TERMINATED'], decimals=r['DECIMALS'],
                               vector=r['VECTOR'], coordinate=r['COORDINATE']))
    if len(result) < 54885 or len({r['region'] for r in result}) < 15:
        raise ValueError('Review a shorter release before accepting it')
    return sorted(result, key=lambda r: (r['month'], r['region'], r['measure'], r['category']))

def main():
    import argparse
    import hashlib
    import datetime as dt
    import json
    from pathlib import Path
    import subprocess
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, help='Use a saved copy of the official source')
    parser.add_argument('--out', type=Path, default=Path(__file__).resolve().parent / 'captures')
    args = parser.parse_args()
    if args.source:
        data = args.source.read_bytes()
        stamp = dt.datetime.fromtimestamp(args.source.stat().st_mtime, dt.timezone.utc)
    else:
        data = subprocess.check_output(['curl', '-fsSL', '--proto', '=https', '--max-time', '90', '--retry', '2', URL])
        stamp = dt.datetime.now(dt.timezone.utc)
    rows = normalize(data)
    buf = io.StringIO(newline='')
    writer = csv.DictWriter(buf, fieldnames=list(rows[0]), lineterminator='\n')
    writer.writeheader()
    writer.writerows(rows)
    output = buf.getvalue().encode('utf-8')
    digest = hashlib.sha256(output).hexdigest()
    raw_digest = hashlib.sha256(data).hexdigest()
    period = [r[PERIOD] for r in rows]
    meta = dict(source=URL, captured_utc=stamp.isoformat(timespec='seconds'),
                source_sha256=raw_digest, csv_sha256=digest, rows=len(rows),
                first=min(period), last=max(period))
    folder = args.out
    folder.mkdir(exist_ok=True, parents=True)
    csvfile = folder / f'{NAME}-{digest[:12]}.csv'
    meta['file'] = csvfile.name
    if csvfile.exists():
        if csvfile.read_bytes() != output:
            raise ValueError('CSV checksum mismatch. Check the existing file.')
    else:
        with csvfile.open('xb') as f:
            f.write(output)
    report = folder / ('check-' + stamp.strftime('%Y%m%dT%H%M%SZ') + '-' + raw_digest[:12] + '.json')
    if not report.exists():
        report.write_text(json.dumps(meta, indent=2) + '\n', encoding='utf-8')
    print(json.dumps(meta, indent=2))

if __name__ == '__main__':
    main()
