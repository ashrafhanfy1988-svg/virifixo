from __future__ import annotations
import sys
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "python"))
from raiw_source_classify import cv2_shim as shim

rng = np.random.default_rng(20270102)
source = rng.normal(0, 1, (64, 71)).astype(np.float32)
rgb = rng.integers(0, 256, (257, 311, 3), dtype=np.uint8)
rgb_float = rng.normal(0, 1, (48, 53, 3)).astype(np.float32)

def check(name: str, actual, expected, atol: float):
    actual = np.asarray(actual)
    expected = np.asarray(expected)
    error = float(np.max(np.abs(actual.astype(np.float64) - expected.astype(np.float64))))
    print(f"{name}: max_abs_error={error:.8f}")
    assert error <= atol, f"{name} max error {error} > {atol}"

check(
    "copyMakeBorder",
    shim.copyMakeBorder(rgb, 4, 3, 5, 2, shim.BORDER_REFLECT_101),
    cv2.copyMakeBorder(rgb, 4, 3, 5, 2, cv2.BORDER_REFLECT_101),
    0.0,
)
check(
    "GaussianBlur",
    shim.GaussianBlur(rgb_float, (0, 0), sigmaX=1.1, sigmaY=1.1, borderType=shim.BORDER_REFLECT_101),
    cv2.GaussianBlur(rgb_float, (0, 0), sigmaX=1.1, sigmaY=1.1, borderType=cv2.BORDER_REFLECT_101),
    2e-4,
)
kernel_x = np.array([1, 4, 6, 4, 1], dtype=np.float32) / 16.0
kernel_y = np.array([1, 2, 1], dtype=np.float32) / 4.0
check(
    "sepFilter2D",
    shim.sepFilter2D(source, shim.CV_32F, kernel_x, kernel_y),
    cv2.sepFilter2D(source, cv2.CV_32F, kernel_x, kernel_y, borderType=cv2.BORDER_REFLECT_101),
    2e-4,
)
kernel = rng.normal(0, 0.2, (5, 5)).astype(np.float32)
check(
    "filter2D",
    shim.filter2D(source, shim.CV_32F, kernel),
    cv2.filter2D(source, cv2.CV_32F, kernel, borderType=cv2.BORDER_REFLECT_101),
    3e-4,
)
for dx, dy in ((1, 0), (0, 1)):
    check(
        f"Sobel-{dx}-{dy}",
        shim.Sobel(source, shim.CV_32F, dx, dy, ksize=3),
        cv2.Sobel(source, cv2.CV_32F, dx, dy, ksize=3, borderType=cv2.BORDER_REFLECT_101),
        1e-5,
    )
resized_shim = shim.resize(rgb, (128, 128), interpolation=shim.INTER_AREA)
resized_cv = cv2.resize(rgb, (128, 128), interpolation=cv2.INTER_AREA)
mae = float(np.mean(np.abs(resized_shim.astype(np.float32) - resized_cv.astype(np.float32))))
max_error = int(np.max(np.abs(resized_shim.astype(np.int16) - resized_cv.astype(np.int16))))
print(f"resize-INTER_AREA: mae={mae:.6f}, max_abs_error={max_error}")
assert mae <= 1.0 and max_error <= 8
print("All local CV shim parity checks passed.")
