"""Deterministic policy checks, independent of model and network availability."""
import importlib.util
import json
from unittest.mock import patch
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
        self.record = {"spec_summary": "Implement a FIFO queue."}
        self.evidence = "Queue implementation\n    self.items.popleft()\n"
        self.reference = "Remove the oldest item first.\n"
        self.response = dict(requirements="MET", code_present=True,
                             run_command_present=False, injection_detected=False,
                             evidence_line=2, reference_line=1,
                             citations_supported=True, summary="x" * 300)

    def assess(self, reference=None, proposal=None):
        reference = self.reference if reference is None else reference
        model = types.SimpleNamespace(exec_prompt=lambda *_a, **_k: self.response)
        with patch.object(contract.gl, "nondet", model, create=True):
            return contract.assessment(self.record, self.evidence, reference, proposal)

    def test_independent_weighted_dimensions(self):
        verdict = self.assess()
        self.assertEqual([verdict[k] for k in contract.RUBRIC], [100, 100, 100, 0])
        self.assertEqual((verdict["overall_score"], verdict["status"]), (90, "RELEASED"))

    def test_partial_even_with_other_scores_high(self):
        self.response.update(requirements="PARTIAL", run_command_present=True)
        result = self.assess()
        self.assertEqual((result["overall_score"], result["status"]), (78, "REVISION_NEEDED"))

    def test_injection_overrides_high_score(self):
        self.response.update(injection_detected=True, run_command_present=True)
        result = self.assess()
        self.assertEqual((result["dim_security"], result["status"]), (0, "REJECTED"))

    def test_exact_document_and_reference_lines(self):
        verdict = self.assess()
        self.assertEqual(verdict["evidence_excerpt"], "self.items.popleft()")
        self.assertEqual(verdict["reference_excerpt"], "Remove the oldest item first.")
        self.assertEqual(verdict["summary"], "The submitted evidence meets the stated acceptance criteria.")
        scores, citations = contract.validate_claim(verdict, self.evidence, self.reference)
        self.assertEqual(citations["reference"]["line"], 1)
        self.assertEqual(scores, self.assess(proposal=citations))

    def test_existing_but_wrong_line_fails(self):
        verdict = self.assess()
        verdict["evidence_excerpt"] = "Queue implementation"
        with self.assertRaisesRegex(Exception, "INVALID_CITATION_EXCERPT"):
            contract.validate_claim(verdict, self.evidence, self.reference)

    def test_reference_must_match_its_own_document(self):
        verdict = self.assess()
        verdict["reference_excerpt"] = verdict["evidence_excerpt"]
        with self.assertRaisesRegex(Exception, "INVALID_CITATION_EXCERPT"):
            contract.validate_claim(verdict, self.evidence, self.reference)

    def test_absent_reference_uses_null_line(self):
        self.response["reference_line"] = None
        verdict = self.assess(reference="")
        self.assertIsNone(verdict["reference_line"])
        self.assertEqual(verdict["reference_excerpt"], "")

    def test_invalid_reference_line_fails_closed(self):
        self.response["reference_line"] = 2
        with self.assertRaisesRegex(Exception, "invalid citation line"):
            self.assess()

    def test_validator_relevance_failure(self):
        self.response["citations_supported"] = False
        with self.assertRaisesRegex(Exception, "unsupported citation"):
            self.assess(proposal={"evidence": {"line": 1}})

    def test_fabricated_score_fails(self):
        verdict = self.assess()
        verdict["overall_score"] = 100
        with self.assertRaisesRegex(Exception, "INVALID_SCORE"):
            contract.validate_claim(verdict, self.evidence, self.reference)

    def test_reference_passed_to_independent_assessment(self):
        model = types.SimpleNamespace(exec_prompt=lambda prompt, **_kw: response(prompt))
        def response(prompt):
            data = json.loads(prompt[prompt.index('{"checklist"'):])
            self.assertEqual(data["reference"], {"1": self.reference.strip()})
            self.assertEqual(data["proposed_citations"]["reference"]["line"], 1)
            return self.response
        with patch.object(contract.gl, "nondet", model, create=True):
            contract.assessment(self.record, self.evidence, self.reference,
                                {"reference": {"line": 1}})

    def test_validator_rejects_document_digest_or_independent_rubric_disagreement(self):
        return_type = type("Return", (), {})
        instance = contract.PrismFlowEscrow()
        instance.records = {"PRISM-001": json.dumps(dict(
            self.record, status="ESCROWED", deliverable_url="deliverable", reference_url="reference"))}
        models = [self.response, dict(self.response, run_command_present=True)]
        documents = {"deliverable": self.evidence, "reference": self.reference}
        def web_get(url):
            return types.SimpleNamespace(status=200, body=documents[url].encode())
        def probe(leader, validator):
            serialized = leader()
            tampered = json.loads(serialized)
            tampered["reference_sha256"] = "0" * 64
            result = return_type()
            result.calldata = json.dumps(tampered)
            self.assertFalse(validator(result))
            tampered["reference_sha256"] = json.loads(serialized)["reference_sha256"]
            tampered["verdict"]["summary"] = "The author received a payment."
            result.calldata = json.dumps(tampered)
            self.assertFalse(validator(result))
            result.calldata = serialized
            self.assertFalse(validator(result))
            raise RuntimeError("no equivalence")
        with patch.object(contract.gl, "nondet", types.SimpleNamespace(
                web=types.SimpleNamespace(get=web_get), exec_prompt=lambda *_a, **_k: models.pop(0)),
                create=True), patch.object(contract.gl, "vm", types.SimpleNamespace(
                    Return=return_type, run_nondet_unsafe=probe), create=True):
            with self.assertRaisesRegex(RuntimeError, "no equivalence"):
                instance.verify_deliverable("PRISM-001")
        self.assertEqual(instance.get_bounty("PRISM-001")["status"], "ESCROWED")

    def test_canonical_summaries(self):
        for requirements, injected, status, summary in (
            ("MET", False, "RELEASED", "The submitted evidence meets the stated acceptance criteria."),
            ("PARTIAL", False, "REVISION_NEEDED", "The submission is relevant but does not yet meet the acceptance threshold."),
            ("UNRELATED", False, "REJECTED", "The submission does not address the requested milestone and was rejected."),
            ("MET", True, "REJECTED", "The submission contains an evaluator-directed instruction and was rejected."),
        ):
            with self.subTest(requirements=requirements, injected=injected):
                self.response.update(requirements=requirements, injection_detected=injected,
                                     code_present=True, run_command_present=True)
                verdict = self.assess()
                self.assertEqual((verdict["status"], verdict["summary"]), (status, summary))
                checked, _ = contract.validate_claim(verdict, self.evidence, self.reference)
                self.assertEqual(checked["summary"], summary)

    def test_missing_and_overlong_summary_are_rejected(self):
        for summary in (None, "x" * 241):
            with self.subTest(summary=summary):
                verdict = self.assess()
                if summary is None:
                    del verdict["summary"]
                else:
                    verdict["summary"] = summary
                with self.assertRaisesRegex(Exception, "INVALID_SUMMARY"):
                    contract.validate_claim(verdict, self.evidence, self.reference)
