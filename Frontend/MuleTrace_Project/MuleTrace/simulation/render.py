from PIL import Image,ImageDraw,ImageFont
import math,subprocess,functools
from pathlib import Path
import csv
folder=Path(__file__).resolve().parent
W,H=1600,900
out=subprocess.Popen('ffmpeg -loglevel error -y -f rawvideo -pix_fmt rgb24 -s 1600x900 -r 20 -i - -vcodec libx264 -threads 5 -preset veryfast -crf 16 -pix_fmt yuv420p -movflags faststart Network.mp4'.split(),cwd=folder,stdin=subprocess.PIPE)

bg='#060e1b'; white='#f1f7ff';blue='#63c9ff';red='#ff6577';grey='#a2b7cf'
@functools.cache
def font(s,b):return ImageFont.truetype(str(folder / 'fonts' / ('DejaVuSans'+('-Bold' if b else '')+'.ttf')),s)
def label(x,y,v,s,c=white,b=False,a='lm'):d.text((x,y),v,font=font(s,b),fill=c,anchor=a)
def box(x,y,w,h,c='#244263',f='#0b1b2e'):d.rounded_rectangle((x,y,x+w,y+h),14,f,c,2)
def clamp(x):return min(1,max(x,0))
def ease(x):x=clamp(x);return x*x*(3-2*x)
import random
random.seed(42)
cols=[blue,'#76dfc5','#ffba65',red]
P=[(130+46*(i%2),225+22*(i//2)+8*(i%2)) for i in range(50)]+[(565,220+i*18.8) for i in range(30)]+[(1000,228+i*38) for i in range(15)]+[(1440,260+i*120) for i in range(5)]
edges=[]
for i in range(50):
 for j in range(3):edges.append((i,50+(3*i+10*j)%30,10000,0,8+random.random()*4))
for i in range(30):
 for j in range(3):edges.append((50+i,80+(i+4*j)%15,16000,1,14+random.random()*3.2))
for i in range(15):
 for j in range(2):edges.append((80+i,95+(i+j)%5,47000,2,19+random.random()*2))
assert len(set((a,b) for a,b,*_ in edges))==270
focus=87
ins=sorted(a for a,b,*_ in edges if b==focus)
outs=sorted(b for a,b,*_ in edges if a==focus)
assert len(ins)==6 and len(outs)==2
for i in range(50,95):assert sum(v for a,b,v,*_ in edges if b==i)>=sum(v for a,b,v,*_ in edges if a==i)
with (folder / 'transfers.csv').open('w', newline='', encoding='utf-8') as f:
 writer=csv.writer(f)
 writer.writerow(['from_account','to_account','amount_inr','stage','animation_start_seconds'])
 for a,b,v,g,start in sorted(edges,key=lambda e:e[4]):
  writer.writerow([f'ACC-{a+1:03d}',f'ACC-{b+1:03d}',v,g+1,round(start,4)])
def dot(x,y,r,c):d.ellipse((x-r,y-r,x+r,y+r),fill=c)
def mix(a,b,u):return a+(b-a)*u
def point(a,b,u):
 x,y=pos[a];X,Y=pos[b];return mix(x,X,u),mix(y,Y,ease(u))
for frame in range(800):
 t=frame/20
 im=Image.new('RGB',(W,H),bg);d=ImageDraw.Draw(im)
 label(60,43,'MuleTrace',31,white,1);label(282,43,'/    DISTRIBUTED TRANSFERS',18,blue,1)
 label(1540,43,'SIMULATION     /     100 ACCOUNTS',17,grey,1,'rm')
 d.line((60,84,1540,84),'#24374f',2)
 z=ease((t-24)/1.4) if t<35.5 else 1-ease((t-35.5)/1.6)
 pos=P.copy()
 for k,x,y in [(focus,800,493)]+[(a,340,245+j*98) for j,a in enumerate(ins)]+[(a,1245,373+j*240) for j,a in enumerate(outs)]:
  pos[k]=tuple(mix(q,r,z) for q,r in zip(P[k],(x,y)))
 if z==0:
  for x,name,c in zip([155,565,1000,1440],['50 senders','30 relays','15 collectors','5 exits'],cols):
   label(x,149,name,25,c,1,'mm')
  for x in [355,780,1210]:label(x,148,'→',35,grey,1,'mm')
 elif z==1:
  for x,title,c in [(257,'6 incoming payments',cols[1]),(800,'Collector  /  ACC-088',cols[2]),(1320,'2 outgoing payments',red)]:label(x,145,title,24,c,1,'mm')
 count=0
 for a,b,v,g,start in edges:
  if t>=start+1.65:count+=1
  active=focus in (a,b)
  if z and not active:continue
  if t<start:continue
  u=clamp((t-start)/1.65)
  path=[point(a,b,u*k/24) for k in range(25)]
  color=['#224965','#286861','#925332'][g] if not z else cols[g+1]
  d.line(path,fill=color,width=2 if not z else 4)
  if u<1:dot(*path[-1],4,white)
  elif z or (t-start)%4<1.5:
   phase=((t-start)/2)%1 if z else ((t-start)%4)/1.5
   dot(*point(a,b,phase),6 if z else 2.5,white if z else cols[g])
 for i,(x,y) in enumerate(pos):
  g=int(i>=50)+int(i>=80)+int(i>=95)
  if z and i not in ins+outs+[focus]:continue
  r=[6,7,11,17][g]*ease((t+.4-i*.018)/.65)+z*(13 if i!=focus else 45)
  if r<1:continue
  dot(x,y,r+3,'#0c1d2c');dot(x,y,r,cols[g]);dot(x,y,r*.57,bg)
  if z==1 and i!=focus:
   X=x-42 if i in ins else x+42
   anchor='rm' if i in ins else 'lm'
   label(X,y-12,'ACC-%03d'%(i+1),21,white,1,anchor);label(X,y+15,'₹16,000' if i in ins else '₹47,000',18,cols[g],1,anchor)
  if i==focus and t>22 and z==0:
   rr=20+6*math.sin(t*4);d.ellipse((x-rr,y-rr,x+rr,y+rr),outline=white,width=2)
 if z==1:
  label(800,493,'088',21,white,1,'mm')
  label(800,635,'₹96,000 in    /    ₹94,000 out',23,white,1,'mm')
 d.line((60,804,1540,804),'#24374f',2)
 msg='100 accounts across four stages' if t<8 else 'Each sender splits ₹30,000 across three accounts' if t<14 else 'The relays send funds to shared collectors' if t<19 else 'Five exit accounts receive ₹14.1 lakh in total' if t<24 else 'One collector forwards 97.9% of the funds it receives' if t<36 else 'The full network reveals how the payments converge'
 label(60,850,msg,25,white,1)
 label(1540,850,f'{count} / 270 transfers',23,blue,1,'rm')
 d.rectangle((0,895,40*t,899),blue)
 out.stdin.write(im.tobytes())
out.stdin.close();assert out.wait()==0
