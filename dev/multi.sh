#!/bin/bash
# several places at once: dev/multi.sh <size> <out> 'query' 'query' ...
S=$1; O=$2; shift 2; i=0; A=(); for q in "$@"; do node dev/shot.mjs $S "dev/walk.html?$q" /tmp/m$i.png & A+=(/tmp/m$i.png); i=$((i+1)); (( i % 4 == 0 )) && wait; done; wait
/home/user/work/ext/mp/bin/python - $O "${A[@]}" <<'P'
import sys; from PIL import Image
f=[Image.open(x).convert('RGB') for x in sys.argv[2:]]; w,h=f[0].size; n=len(f); c=1 if n==1 else 2; r=(n+c-1)//c; o=Image.new('RGB',(w*c,h*r))
for i,m in enumerate(f): o.paste(m,(i%c*w,i//c*h))
o.save(sys.argv[1])
P
