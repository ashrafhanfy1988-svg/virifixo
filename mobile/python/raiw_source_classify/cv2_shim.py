"""Small NumPy/Pillow replacement for the exact OpenCV operations used by RAIW.

This keeps the Android POC free of an OpenCV native wheel. The supported surface
is intentionally narrow and must be checked against desktop OpenCV by tests.
"""
from __future__ import annotations
import numpy as np
from PIL import Image

BORDER_REFLECT_101 = 4
CV_32F = 5
INTER_AREA = 3

def _pad(src, py, px):
    if src.ndim == 2:
        return np.pad(src, ((py, py), (px, px)), mode="reflect")
    if src.ndim == 3:
        return np.pad(src, ((py, py), (px, px), (0, 0)), mode="reflect")
    raise ValueError("Only 2D and 3D image arrays are supported.")

def _correlate_1d(src, kernel, axis):
    k = np.asarray(kernel, dtype=np.float32).reshape(-1)
    radius = len(k) // 2
    pad_width = [(0, 0)] * src.ndim
    pad_width[axis] = (radius, radius)
    padded = np.pad(src, pad_width, mode="reflect")
    windows = np.lib.stride_tricks.sliding_window_view(padded, len(k), axis=axis)
    return np.tensordot(windows, k, axes=([-1], [0])).astype(np.float32, copy=False)

def _correlate_2d(src, kernel):
    arr = np.asarray(src, dtype=np.float32)
    ker = np.asarray(kernel, dtype=np.float32)
    if arr.ndim != 2 or ker.ndim != 2:
        raise ValueError("filter2D expects a 2D source and 2D kernel.")
    ry, rx = ker.shape[0] // 2, ker.shape[1] // 2
    padded = np.pad(arr, ((ry, ry), (rx, rx)), mode="reflect")
    windows = np.lib.stride_tricks.sliding_window_view(padded, ker.shape)
    return np.einsum("ijkl,kl->ij", windows, ker, optimize=True).astype(np.float32, copy=False)

def sepFilter2D(src, ddepth, kernelX, kernelY, borderType=BORDER_REFLECT_101):
    arr = np.asarray(src, dtype=np.float32)
    if arr.ndim == 2:
        return _correlate_1d(_correlate_1d(arr, kernelX, 1), kernelY, 0)
    if arr.ndim == 3:
        return np.stack([sepFilter2D(arr[:, :, i], ddepth, kernelX, kernelY, borderType) for i in range(arr.shape[2])], axis=2)
    raise ValueError("sepFilter2D expects a 2D or 3D array.")

def filter2D(src, ddepth, kernel, borderType=BORDER_REFLECT_101):
    arr = np.asarray(src)
    if arr.ndim == 2:
        return _correlate_2d(arr, kernel)
    if arr.ndim == 3:
        return np.stack([_correlate_2d(arr[:, :, i], kernel) for i in range(arr.shape[2])], axis=2)
    raise ValueError("filter2D expects a 2D or 3D array.")

def copyMakeBorder(src, top, bottom, left, right, borderType=BORDER_REFLECT_101):
    arr = np.asarray(src)
    if arr.ndim == 2:
        return np.pad(arr, ((top, bottom), (left, right)), mode="reflect")
    if arr.ndim == 3:
        return np.pad(arr, ((top, bottom), (left, right), (0, 0)), mode="reflect")
    raise ValueError("copyMakeBorder expects a 2D or 3D array.")

def _gaussian_kernel(sigma):
    sigma = float(sigma)
    if sigma <= 0:
        return np.array([1.0], dtype=np.float32)
    ksize = int(round(sigma * 6.0 + 1.0)) | 1
    radius = ksize // 2
    x = np.arange(-radius, radius + 1, dtype=np.float64)
    k = np.exp(-(x * x) / (2.0 * sigma * sigma))
    k /= k.sum()
    return k.astype(np.float32)

def GaussianBlur(src, ksize, sigmaX, sigmaY=0, borderType=BORDER_REFLECT_101):
    sx = float(sigmaX)
    sy = float(sigmaY) if sigmaY else sx
    return sepFilter2D(src, CV_32F, _gaussian_kernel(sx), _gaussian_kernel(sy), borderType)

def Sobel(src, ddepth, dx, dy, ksize=3, borderType=BORDER_REFLECT_101):
    if ksize != 3 or (dx, dy) not in ((1, 0), (0, 1)):
        raise ValueError("Only 3x3 first-order Sobel derivatives are supported.")
    smooth = np.array([1.0, 2.0, 1.0], dtype=np.float32)
    deriv = np.array([-1.0, 0.0, 1.0], dtype=np.float32)
    if dx == 1:
        return sepFilter2D(src, CV_32F, deriv, smooth, borderType)
    return sepFilter2D(src, CV_32F, smooth, deriv, borderType)

def _area_weights(source_size, target_size):
    scale = float(source_size) / float(target_size)
    weights = np.zeros((target_size, source_size), dtype=np.float32)
    for out_index in range(target_size):
        start = out_index * scale
        end = (out_index + 1) * scale
        first = int(np.floor(start))
        last = min(source_size, int(np.ceil(end)))
        for in_index in range(first, last):
            overlap = max(0.0, min(end, in_index + 1.0) - max(start, float(in_index)))
            weights[out_index, in_index] = overlap / scale
    return weights

def resize(src, dsize, interpolation=INTER_AREA):
    arr = np.asarray(src)
    width, height = int(dsize[0]), int(dsize[1])
    if width <= 0 or height <= 0:
        raise ValueError("resize target dimensions must be positive.")
    if arr.dtype != np.uint8 or arr.ndim != 3 or arr.shape[2] not in (3, 4):
        raise ValueError("The RAIW resize path expects an RGB/RGBA uint8 image.")
    if interpolation == INTER_AREA and height <= arr.shape[0] and width <= arr.shape[1]:
        wy = _area_weights(arr.shape[0], height)
        wx = _area_weights(arr.shape[1], width)
        temp = np.einsum("yi,ixc->yxc", wy, arr.astype(np.float32), optimize=True)
        result = np.einsum("yxc,wx->ywc", temp, wx, optimize=True)
        return np.clip(np.rint(result), 0, 255).astype(np.uint8)
    image = Image.fromarray(arr)
    resampling = Image.Resampling.BILINEAR if interpolation == INTER_AREA else Image.Resampling.BILINEAR
    return np.asarray(image.resize((width, height), resampling))
