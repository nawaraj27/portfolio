"""Finds the character in each pose of the sheet with a background-removal model that runs on this computer (pip install "rembg[cpu]").
   python make_masks.py <sheet.png> <output folder>"""
BOXES = dict(hero=(60, 10, 500, 1035), hello=(430, 165, 705, 470), think=(690, 165, 930, 470), wink=(915, 165, 1135, 470), excited=(1120, 165, 1380, 470), code=(432, 485, 715, 820), you=(715, 485, 910, 820),
             peek=(960, 515, 1125, 820), magic=(1125, 485, 1380, 820), walk=(515, 835, 675, 1080), run=(685, 840, 850, 1080), jump=(865, 830, 1010, 1060), celebrate=(1015, 840, 1195, 1080), relax=(1180, 885, 1330, 1080))
SHOES = (100, 860, 480, 1035)                              # the main pose stands on a glowing platform, so its shoes get a closer look
if __name__ == '__main__':
    import sys, os
    from PIL import Image
    from rembg import remove, new_session
    im = Image.open(sys.argv[1]).convert('RGB'); s = new_session('isnet-general-use')
    for k, b in [*BOXES.items(), ('shoes', SHOES)]:
        c = im.crop(b); f = 1 if k == 'hero' else 3
        if len(sys.argv) > 3 and k not in sys.argv[3:]: continue
        remove(c.resize((c.width * f, c.height * f), Image.BICUBIC), session=s, only_mask=True).resize(c.size, Image.LANCZOS).save(os.path.join(sys.argv[2], f'mask_isnet-general-use_{k}.png'))
