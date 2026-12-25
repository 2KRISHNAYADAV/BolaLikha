"""Evaluate BolaLikha's real verdict pipeline on the 40 labelled claim-passage pairs.

Runs the REAL deterministic Python number check + REAL Sarvam Prism (/v2/systemone)
+ REAL evidence safety gates (zero mocks!). Reports:
- Overall accuracy
- Precision & recall for 'contradicted'
- Confusion matrix
- Every mismatch so the student can review labels and tune thresholds honestly.

Usage (from repo root):
    python backend/scripts/eval_40.py
"""

from collections import Counter
from datetime import datetime, timezone
import json
from pathlib import Path
import sys

REPO_ROOT = Path(__file__).resolve().parents[2]
BACKEND_ROOT = REPO_ROOT / "backend"
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.core.config import get_settings
from app.core.evidence import apply_safety_gates
from app.core.numbers import compare_claim_and_passage
from app.models.schemas import Claim, Passage
from app.sarvam.http import SarvamHTTPClient
from app.sarvam.prism import SarvamPrismClient

LABELS = ["written", "contradicted", "not_found", "unclear"]


def main() -> None:
    dataset_path = REPO_ROOT / "sample_data" / "eval_pairs_40.json"
    out_path = REPO_ROOT / "sample_data" / "eval_results_latest.json"
    data = json.loads(dataset_path.read_text(encoding="utf-8"))
    pairs = data["pairs"]

    settings = get_settings()
    api_key = settings.require_api_key()

    correct = 0
    tp_contra = 0
    fp_contra = 0
    fn_contra = 0
    confusion: dict[tuple[str, str], int] = Counter()
    rows: list[dict] = []

    with SarvamHTTPClient(
        api_key=api_key,
        base_url=settings.sarvam_base_url,
        timeout_seconds=settings.sarvam_timeout_seconds,
        max_retries=settings.sarvam_max_retries,
        retry_base_seconds=settings.sarvam_retry_base_seconds,
    ) as http:
        prism = SarvamPrismClient(http, model=settings.sarvam_prism_model)
        for pair in pairs:
            claim = Claim(
                id=f"eval_{pair['id']}",
                text_original=pair["claim"],
                text_english=pair["claim"],
                type=pair["claim_type"],
                numbers=pair.get("numbers", []),
                source="memory",
            )
            passage = Passage(id=f"ep_{pair['id']}", page_num=1, text=pair["passage"])
            num_check = compare_claim_and_passage(claim.text_english, claim.numbers, passage.text)
            decision = prism.decide_verdict(claim, [passage], number_check=num_check)
            final_verdict, reason, _ = apply_safety_gates(
                prism_verdict=decision.verdict,
                prism_probability=decision.probability,
                selected_passage=passage,
                page_full_text=passage.text,
                claim_text=claim.text_english,
                claim_numbers=claim.numbers,
                number_check=num_check,
                audio_source="memory",
                audio_language_probability=None,
            )

            expected = pair["expected"]
            is_ok = final_verdict == expected
            if is_ok:
                correct += 1
            if final_verdict == "contradicted" and expected == "contradicted":
                tp_contra += 1
            elif final_verdict == "contradicted" and expected != "contradicted":
                fp_contra += 1
            elif final_verdict != "contradicted" and expected == "contradicted":
                fn_contra += 1

            confusion[(expected, final_verdict)] += 1
            rows.append(
                {
                    "id": pair["id"],
                    "expected": expected,
                    "predicted": final_verdict,
                    "prism_raw": decision.verdict,
                    "prism_prob": decision.probability,
                    "prism_conf": decision.confidence,
                    "number_check": num_check.status,
                    "correct": is_ok,
                    "reason": reason,
                    "claim": pair["claim"],
                }
            )
            mark = "OK  " if is_ok else "MISS"
            print(
                f"[{mark}] #{pair['id']:02d} exp={expected:12s} pred={final_verdict:12s} "
                f"(prism={decision.verdict}:{decision.probability:.2f}, num={num_check.status})"
            )

    total = len(pairs)
    accuracy = correct / total if total else 0.0
    precision_contra = tp_contra / (tp_contra + fp_contra) if (tp_contra + fp_contra) else 0.0
    recall_contra = tp_contra / (tp_contra + fn_contra) if (tp_contra + fn_contra) else 0.0

    print("\n=== Measured Results (Real Sarvam Prism + Python Gates) ===")
    print(f"Total pairs                  : {total}")
    print(f"Accuracy                     : {correct}/{total} ({accuracy:.1%})")
    print(f"Precision ('contradicted')   : {tp_contra}/{tp_contra + fp_contra} ({precision_contra:.1%})")
    print(f"Recall ('contradicted')      : {tp_contra}/{tp_contra + fn_contra} ({recall_contra:.1%})")

    print("\nConfusion Matrix (rows=expected, cols=predicted):")
    header = "expected\\pred  " + " ".join(f"{lbl:12s}" for lbl in LABELS)
    print(header)
    for exp in LABELS:
        counts = " ".join(f"{confusion[(exp, pred)]:<12d}" for pred in LABELS)
        print(f"{exp:14s} {counts}")

    summary = {
        "measured_at_utc": datetime.now(timezone.utc).isoformat(),
        "model": settings.sarvam_prism_model,
        "dataset": "sample_data/eval_pairs_40.json",
        "review_status": data["metadata"]["review_status"],
        "total": total,
        "correct": correct,
        "accuracy": round(accuracy, 4),
        "contradicted_tp": tp_contra,
        "contradicted_fp": fp_contra,
        "contradicted_fn": fn_contra,
        "contradicted_precision": round(precision_contra, 4),
        "contradicted_recall": round(recall_contra, 4),
        "rows": rows,
    }
    out_path.write_text(json.dumps(summary, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\nSaved full report to {out_path}")


if __name__ == "__main__":
    main()
