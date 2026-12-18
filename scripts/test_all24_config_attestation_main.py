#!/usr/bin/env python3
"""Config validation checks that do not depend on historical build artifacts."""
import importlib.util
from pathlib import Path
import unittest

SOURCE = Path(__file__).with_name('all24_config_attestation_main.py')
spec = importlib.util.spec_from_file_location('all24_config_attestation_tested', SOURCE)
config = importlib.util.module_from_spec(spec)
spec.loader.exec_module(config)


class ConfigAttestationTests(unittest.TestCase):
    def test_duplicate_json_key_rejected(self):
        with self.assertRaisesRegex(ValueError, 'Duplicate JSON key'):
            config.strict_json(b'{"enabled":true,"enabled":false}')

    def test_unrecognized_semantic_exception_rejected(self):
        with self.assertRaisesRegex(ValueError, 'Unknown changed config path'):
            config.equivalent('new-mod/settings.toml', None, b'a = 1\n', b'a = 2\n')


if __name__ == '__main__':
    unittest.main()
