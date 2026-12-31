"""Enlarges the poses 4x on this computer with Real-ESRGAN (pip install ncnn; models from the Real-ESRGAN v0.2.5.0 release).
   It restores edges and does not redraw. A quarter of the original is mixed back in to keep his look.
   python sharpen.py <sheet.png> <models folder> <output folder>"""
import sys, os, numpy as np, ncnn
from PIL import Image
from make_masks import BOXES
def run(net, im, tile=128, pad=12):
    a = np.asarray(im).astype('f') / 255; h, w = a.shape[:2]; o = np.zeros((h * 4, w * 4, 3), 'f'); p = np.pad(a, ((pad, pad), (pad, pad), (0, 0)), 'reflect')
    for y in range(0, h, tile):
        for x in range(0, w, tile):
            th, tw = min(tile, h - y), min(tile, w - x); e = net.create_extractor()
            t = np.ascontiguousarray(p[y:y + th + 2 * pad, x:x + tw + 2 * pad].transpose(2, 0, 1)); m = ncnn.Mat(t).clone(); e.input('data', m); r = np.array(e.extract('output')[1]).transpose(1, 2, 0)
            o[y * 4:(y + th) * 4, x * 4:(x + tw) * 4] = r[pad * 4:(pad + th) * 4, pad * 4:(pad + tw) * 4]
    big = np.asarray(im.resize((w * 4, h * 4), Image.LANCZOS)).astype('f') / 255
    return Image.fromarray(((o * .78 + big * .22).clip(0, 1) * 255).round().astype('uint8'))
if __name__ == '__main__':
    sheet = Image.open(sys.argv[1]).convert('RGB'); os.makedirs(sys.argv[3], exist_ok=True); net = ncnn.Net(); net.opt.use_vulkan_compute = False; net.opt.num_threads = 4
    net.load_param(os.path.join(sys.argv[2], 'realesrgan-x4plus.param')); net.load_model(os.path.join(sys.argv[2], 'realesrgan-x4plus.bin'))
    for k, b in BOXES.items():
        if k != 'hero': run(net, sheet.crop(b)).save(os.path.join(sys.argv[3], k + '.png')); print(k, flush=True)
