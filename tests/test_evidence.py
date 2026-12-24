"""Independent checks on the scope and units of the published data."""
from pathlib import Path
import json,unittest
class Data(unittest.TestCase):
    def test_published_values(self):
        text=(Path(__file__).resolve().parents[1]/'web/data.js').read_text()
        data=json.loads(text.split('=',1)[1].strip().removesuffix(';'))
        self.assertTrue(data)
        months=data['months']
        assert sorted(set(months))==months
        assert data['archive']
        for vector,row in data['series'].items():
            assert len(row['d'])==len(months)
            for value in row['d']:
                if value and value[1]=='x':
                    assert value[0] is None
