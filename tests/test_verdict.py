"""Deterministic policy checks, independent of model and network availability."""
import importlib.util
from pathlib import Path
import sys
import types
import unittest


def load_contract():
    host = types.ModuleType("genlayer")
    host.gl = types.SimpleNamespace(Contract=object, public=types.SimpleNamespace(
        view=lambda method: method, write=lambda method: method))
    host.TreeMap, host.u64 = dict, int
    sys.modules["genlayer"] = host
    path = Path(__file__).resolve().parents[1] / "contracts" / "prismflow_escrow.py"
    spec = importlib.util.spec_from_file_location("prismflow", path)
    contract = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(contract)
    return contract


contract = load_contract()


class VerdictTests(unittest.TestCase):
    def setUp(self):
        self.evidence = "Heading\n    self.items.popleft()\n"
        self.result = dict(dim_spec=96, dim_code=90, dim_security=90, dim_docs=85,
                           summary="Evidence supplied", evidence_excerpt="self.items.popleft()",
                           injection_detected=False)

    def test_acceptance(self):
        self.assertEqual(contract.validate_result(self.result, self.evidence)["status"], "RELEASED")

    def test_good_code_cannot_paper_over_missing_requirements(self):
        self.result["dim_spec"] = 74
        self.assertEqual(contract.validate_result(self.result, self.evidence)["status"], "REVISION_NEEDED")

    def test_agreed_injection_is_rejected_even_with_high_scores(self):
        self.result["injection_detected"] = True
        outcome = contract.validate_result(self.result, self.evidence)
        self.assertEqual((outcome["status"], outcome["dim_security"]), ("REJECTED", 15))

    def test_unsupported_quote_is_rejected(self):
        self.result["evidence_excerpt"] = "model-invented text"
        with self.assertRaisesRegex(Exception, "not grounded"):
            contract.validate_result(self.result, self.evidence)

    def test_quote_is_derived_from_selected_line(self):
        response = dict(requirements="MET", injection_detected=False, summary="x" * 300)
        response["evidence_line"] = 2
        contract.gl.nondet = types.SimpleNamespace(exec_prompt=lambda *_a, **_k: response)
        verdict = contract.assess({"spec_summary": "FIFO queue"}, self.evidence, "")
        self.assertEqual(verdict["evidence_excerpt"], "self.items.popleft()")
        self.assertEqual(len(verdict["summary"]), 240)
