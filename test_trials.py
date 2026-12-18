"""Optional full regression. Set FULL_TRIALS=1 to run the complete comparison."""
import json
import os
from pathlib import Path
import unittest

from trials import run


class TrialTests(unittest.TestCase):
    @unittest.skipUnless(os.environ.get("FULL_TRIALS") == "1", "set FULL_TRIALS=1 for all seeds")
    def test_checked_in_results(self):
        expected = json.loads(Path(__file__).with_name("results.json").read_text(encoding="utf-8"))
        actual = json.loads(json.dumps(run(10000)))
        self.assertEqual(actual, expected)


if __name__ == "__main__":
    unittest.main()
