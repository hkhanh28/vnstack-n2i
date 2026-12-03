import json
import shutil
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

from validate_data import validate_data


class IntegrityTests(unittest.TestCase):
    def test_project_catalogue(self):
        errors, _ = validate_data()
        self.assertEqual(errors, [])

    def test_bad_reference_and_warning(self):
        with TemporaryDirectory() as tmp:
            base = Path(tmp)
            data = base / "data"
            shutil.copytree(Path(__file__).resolve().parents[1] / "data", data)
            quiz_file = data / "quiz.json"
            quiz = json.loads(quiz_file.read_text(encoding="utf-8"))
            quiz[0]["exhibit_id"] = "missing"
            quiz_file.write_text(json.dumps(quiz), encoding="utf-8")
            errors, warnings = validate_data(data, base / "public")
            self.assertTrue(any("unknown exhibit 'missing'" in error for error in errors))
            self.assertEqual(len(warnings), 36)
