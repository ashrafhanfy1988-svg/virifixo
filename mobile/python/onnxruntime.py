"""Chaquopy adapter exposing the small ONNX Runtime Python surface used by RAIW.

Inference executes through Microsoft's ONNX Runtime Android Java AAR. No network
calls or user-media uploads are performed by this adapter.
"""
from __future__ import annotations
import hashlib
import os
import tempfile
from pathlib import Path

import numpy as np
from java import jarray, jclass, jfloat, jlong
from java.nio import ByteOrder, ByteBuffer
from java.util import HashMap, HashSet

OrtEnvironment = jclass("ai.onnxruntime.OrtEnvironment")
OrtSession = jclass("ai.onnxruntime.OrtSession")
OnnxTensor = jclass("ai.onnxruntime.OnnxTensor")

class GraphOptimizationLevel:
    ORT_ENABLE_ALL = "ORT_ENABLE_ALL"

class SessionOptions:
    def __init__(self):
        self._options = OrtSession.SessionOptions()
        self._graph_optimization_level = None
        self._closed = False

    @property
    def graph_optimization_level(self):
        return self._graph_optimization_level

    @graph_optimization_level.setter
    def graph_optimization_level(self, value):
        self._graph_optimization_level = value
        if value == GraphOptimizationLevel.ORT_ENABLE_ALL:
            self._options.setOptimizationLevel(OrtSession.SessionOptions.OptLevel.ALL_OPT)

    @property
    def intra_op_num_threads(self):
        return None

    @intra_op_num_threads.setter
    def intra_op_num_threads(self, value):
        self._options.setIntraOpNumThreads(int(value))

    @property
    def inter_op_num_threads(self):
        return None

    @inter_op_num_threads.setter
    def inter_op_num_threads(self, value):
        self._options.setInterOpNumThreads(int(value))

    @property
    def enable_mem_pattern(self):
        return True

    @enable_mem_pattern.setter
    def enable_mem_pattern(self, value):
        self._options.setMemoryPatternOptimization(bool(value))

    @property
    def enable_cpu_mem_arena(self):
        return True

    @enable_cpu_mem_arena.setter
    def enable_cpu_mem_arena(self, value):
        self._options.setCPUArenaAllocator(bool(value))

    def close(self):
        if not self._closed:
            self._options.close()
            self._closed = True

class InferenceSession:
    def __init__(self, model, sess_options=None, providers=None):
        if isinstance(model, (bytes, bytearray, memoryview)):
            raw = bytes(model)
            digest = hashlib.sha256(raw).hexdigest()
            path = Path(tempfile.gettempdir()) / ("virifixo-raiw-" + digest + ".onnx")
            if not path.exists() or path.stat().st_size != len(raw):
                tmp = path.with_suffix(".tmp")
                tmp.write_bytes(raw)
                os.replace(str(tmp), str(path))
            self._model_path = path
        else:
            self._model_path = Path(str(model))
        self._env = OrtEnvironment.getEnvironment()
        self._options = sess_options or SessionOptions()
        self._session = self._env.createSession(str(self._model_path), self._options._options)
        self._closed = False

    def run(self, output_names, inputs):
        if self._closed:
            raise RuntimeError("ONNX session is closed")
        feed = HashMap()
        tensors = []
        result = None
        try:
            for name, value in inputs.items():
                arr = np.ascontiguousarray(value, dtype=np.float32)
                data = jarray(jfloat)(arr.reshape(-1).tolist())
                byte_buffer = ByteBuffer.allocateDirect(len(data) * 4)
                byte_buffer.order(ByteOrder.nativeOrder())
                buffer = byte_buffer.asFloatBuffer()
                buffer.put(data)
                buffer.rewind()
                shape = jarray(jlong)([int(x) for x in arr.shape])
                tensor = OnnxTensor.createTensor(self._env, buffer, shape)
                feed.put(str(name), tensor)
                tensors.append(tensor)
            requested = HashSet()
            for name in output_names:
                requested.add(str(name))
            result = self._session.run(feed, requested)
            outputs = []
            for name in output_names:
                value = result.get(str(name)).get().getValue()
                outputs.append(np.asarray(_to_python(value), dtype=np.float32))
            return outputs
        finally:
            if result is not None:
                result.close()
            for tensor in tensors:
                tensor.close()

    def close(self):
        if not self._closed:
            self._session.close()
            self._options.close()
            self._closed = True

def _to_python(value):
    try:
        return [_to_python(item) for item in value]
    except TypeError:
        return float(value)

def runtime_probe():
    env = OrtEnvironment.getEnvironment()
    options = SessionOptions()
    options.graph_optimization_level = GraphOptimizationLevel.ORT_ENABLE_ALL
    options.close()
    return {"ok": True, "runtime": "onnxruntime-android", "environment": str(env)}
