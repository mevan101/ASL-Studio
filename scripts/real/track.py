"""Run the app's own MediaPipe models over the clips from fetch.py and save the landmarks.

    pip install mediapipe pillow
    python scripts/real/track.py CLIP_DIR LANDMARK_DIR
"""
import glob, io, json, os, sys
from multiprocessing import Pool

import mediapipe as mp
import numpy as np
from mediapipe.tasks.python import BaseOptions, vision
from PIL import Image

MODELS = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/models/')
FPS, START = 15, b'\xff\xd8\xff'
FACE = (1, 10, 152, 234, 454)  # the only face points the app reads


def xyz(points):
    return [[round(p.x, 5), round(p.y, 5), round(p.z, 5)] for p in points]


def track(job):
    clip, out = job
    video = vision.RunningMode.VIDEO
    hand = vision.HandLandmarker.create_from_options(vision.HandLandmarkerOptions(
        base_options=BaseOptions(model_asset_path=MODELS + 'hand_landmarker.task'), running_mode=video, num_hands=2))
    face = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(
        base_options=BaseOptions(model_asset_path=MODELS + 'face_landmarker.task'), running_mode=video, output_face_blendshapes=True))
    frames, w, h = [], 0, 0
    for i, jpeg in enumerate(open(clip, 'rb').read().split(START)[1:]):
        picture = Image.open(io.BytesIO(START + jpeg)).convert('RGB')
        w, h = picture.size
        image, t = mp.Image(image_format=mp.ImageFormat.SRGB, data=np.asarray(picture)), int(i * 1000 / FPS)
        r = hand.detect_for_video(image, t)
        frame = {'h': [[c[0].category_name, xyz(p), xyz(q)] for c, p, q in zip(r.handedness, r.hand_landmarks, r.hand_world_landmarks)]}
        if i % 2 == 0:
            f = face.detect_for_video(image, t)
            frame['f'] = f.face_landmarks and [
                {k: xyz([f.face_landmarks[0][k]])[0] for k in FACE},
                {c.category_name: round(c.score, 4) for c in f.face_blendshapes[0] if c.category_name[:4] in ('brow', 'mout')}] or None
        frames.append(frame)
    json.dump({'w': w, 'h': h, 'fr': frames}, open(out, 'w'))


if __name__ == '__main__':
    src, dst = sys.argv[1:3]
    os.makedirs(dst, exist_ok=True)
    jobs = [(c, os.path.join(dst, os.path.basename(c).replace('.mjpeg', '.json'))) for c in sorted(glob.glob(src + '/*.mjpeg'))]
    with Pool() as pool:
        pool.map(track, [j for j in jobs if not os.path.exists(j[1])])
