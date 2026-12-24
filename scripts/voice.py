"""Records every line the app can say, with Kokoro (an open voice model, Apache-2.0).

Only needed when a sentence, sign or hint changes. The recordings live in public/voice/.

    pip install kokoro-onnx soundfile
    (get kokoro-v1.0.onnx and voices-v1.0.bin from github.com/thewh1teagle/kokoro-onnx/releases)
    npx tsx scripts/voice-lines.ts > lines.json
    python scripts/voice.py lines.json <folder with the two model files> [--all]

Without --all it records only what is missing. Needs ffmpeg for the MP3s.
"""
import json
import subprocess
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np

VOICE = 'af_heart'
SPEED = 0.92  # unhurried, but not slow motion
ALONE = 1.0  # one word gets slurred when it is slowed down (compared with a speech recogniser)
OUT = Path(__file__).parent.parent / 'public' / 'voice'
# Words that are read wrongly, or swallowed, when they stand alone.
SOUNDS = {
    'live': 'lˈɪv.', 'close': 'klˈoʊz.', 'you': 'jˈuː.', 'your': 'jˈʊɹ.', 'from': 'fɹˈʌm.', 'with': 'wˈɪð.', 'if': 'ˈɪff.',
    'what': 'wˈʌt.', 'when': 'wˈɛn.', 'boy': 'bˈY.', 'toy': 'tˈY.', 'touch': 'tˈʌʧ',
}
# Takes that came out clearer at another pace.
PACE = {
    **dict.fromkeys(['e', '6', 'fish', 'many', 'maybe'], 1.05),
    **dict.fromkeys(['f', 'm', 'n', 'which', 'love', 'drive', 'have', 'wife', 'bear', 'talk', 'movie', 'look', 'idea', 'emma'], 0.96),
}
kokoro = None


def setup(models):
    global kokoro
    import onnxruntime as ort
    from kokoro_onnx import Kokoro

    o = ort.SessionOptions()
    o.intra_op_num_threads = 1
    kokoro = Kokoro.from_session(ort.InferenceSession(f'{models}/kokoro-v1.0.onnx', o), f'{models}/voices-v1.0.bin')


def speak(text):
    voice, speed = VOICE, SPEED if ' ' in text else PACE.get(text.lower(), ALONE)
    if text in SOUNDS:
        audio, rate = kokoro.create(SOUNDS[text], voice=voice, speed=speed, is_phonemes=True)
    else:
        text = text[0].upper() + text[1:]
        audio, rate = kokoro.create(text if text[-1] in '.!?' else text + '.', voice=voice, speed=speed, lang='en-us')
    # Same loudness for every clip, measured where there is speech, and no dead air around it.
    hop = rate // 100
    level = np.array([np.sqrt(np.mean(audio[i:i + hop] ** 2)) for i in range(0, len(audio), hop)])
    loud = np.flatnonzero(level > level.max() * 0.02)
    audio = audio[max(0, (loud[0] - 3) * hop):(loud[-1] + 9) * hop].copy()
    audio *= 0.1 / np.sqrt(np.mean(level[level > level.max() * 0.1] ** 2))
    audio *= min(1, 0.89 / np.abs(audio).max())
    fade = np.linspace(0, 1, rate // 100)
    audio[:len(fade)] *= fade
    audio[-len(fade) * 3:] *= np.linspace(1, 0, len(fade) * 3)
    return audio, rate


def record(item):
    file, text = item
    audio, rate = speak(text)
    subprocess.run(
        ['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(rate), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '64k', '-map_metadata', '-1', str(OUT / file)],
        input=audio.astype(np.float32).tobytes(), check=True,
    )
    return file


if __name__ == '__main__':
    lines = json.loads(Path(sys.argv[1]).read_text())
    OUT.mkdir(parents=True, exist_ok=True)
    for old in OUT.glob('*.mp3'):
        if old.name not in lines:
            old.unlink()
    todo = [x for x in lines.items() if '--all' in sys.argv or not (OUT / x[0]).exists()]
    with ProcessPoolExecutor(4, initializer=setup, initargs=(sys.argv[2],)) as pool:
        for n, file in enumerate(pool.map(record, todo, chunksize=4), 1):
            print(f'{n}/{len(todo)} {file}', flush=True)
