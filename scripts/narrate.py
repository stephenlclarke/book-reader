"""Render one 24 kHz mono PCM file per sentence with the previewed Bella voice."""

import hashlib
import json
import sys
from pathlib import Path

import numpy as np
from kokoro_onnx import Kokoro


def checked_file(folder, name, digest):
    path = folder / name
    with path.open("rb") as source:
        if hashlib.file_digest(source, "sha256").hexdigest() != digest:
            raise ValueError(f"Unexpected model file: {name}")
    return str(path)


def narrate(models, output, sentences):
    model = checked_file(
        models,
        "kokoro-v1.0.onnx",
        "7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5",
    )
    voices = checked_file(
        models,
        "voices-v1.0.bin",
        "bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d",
    )
    engine = Kokoro(model, voices)
    for index, sentence in enumerate(sentences):
        samples, rate = engine.create(
            sentence, voice="af_bella", speed=0.9, lang="en-us"
        )
        if rate != 24000 or not np.isfinite(samples).all() or not np.any(samples):
            raise ValueError(f"Invalid narration for sentence {index + 1}")
        np.clip(samples * 32768, -32768, 32767).astype("<i2").tofile(
            output / f"{index}.pcm"
        )


if __name__ == "__main__":
    narrate(Path(sys.argv[1]), Path(sys.argv[2]), json.load(sys.stdin))
