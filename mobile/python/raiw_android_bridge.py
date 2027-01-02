"""VIRIFIXO local-only adapter for the RAIW source-pipeline image classifier."""
from __future__ import annotations
import hashlib
import json
from pathlib import Path

EXPECTED_MODEL_SHA256 = "ea7cae972b4bd300653692a9a2ace5a88e6bd896a473c2424bf70cfdf2d53a77"
_classifier = None
_classifier_path = None

def runtime_probe():
    from raiw_source_classify import cv2_shim
    import numpy as np
    from PIL import Image
    import onnxruntime
    from raiw_source_classify import SourceClassifier
    result = onnxruntime.runtime_probe()
    result.update({
        "numpy": np.__version__,
        "opencv_compat_layer": "numpy-pillow-cv2-shim",
        "pillow": getattr(Image, "__version__", "available"),
        "raiw_package": "imported",
        "classifier": SourceClassifier.__name__,
    })
    return json.dumps(result, sort_keys=True)

def _sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()

def classify_local(image_path: str, weights_path: str) -> str:
    global _classifier, _classifier_path
    image = Path(image_path)
    weights = Path(weights_path)
    if not image.is_file() or not weights.is_file():
        raise FileNotFoundError("Selected image or local detector weights are unavailable.")
    actual = _sha256(weights)
    if actual != EXPECTED_MODEL_SHA256:
        raise ValueError("RAIW model weight SHA-256 verification failed.")
    if _classifier is None or _classifier_path != str(weights):
        from raiw_source_classify import SourceClassifier
        _classifier = SourceClassifier(weights_path=weights)
        _classifier_path = str(weights)
    result = _classifier.classify(image)
    payload = result.to_dict()
    payload.update({
        "engine": "RAIW source-pipeline classifier",
        "engine_version": "0.13.2",
        "weights_sha256": actual,
        "processing": "on-device-local",
        "scope": "image pixel source-pipeline classification only",
        "limitations": [
            "This is a probabilistic AI source-pipeline signal, not proof of authorship.",
            "It does not verify C2PA or invisible watermarks.",
            "A negative or unknown result does not prove the image is authentic.",
            "It does not replace a separate image-manipulation localization engine."
        ]
    })
    return json.dumps(payload, sort_keys=True)
