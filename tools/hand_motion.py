"""Offline adapter for the 73-joint Hero skeleton. Requires numpy and scipy."""
from pathlib import Path
import sys
source,output=map(Path,sys.argv[1:])
if Path(__file__).resolve().parents[1] in output.resolve().parents:
 raise ValueError("Keep private motion outside the repository")
import struct as st,numpy as np
def read(path):
 f=open(source/path,'rb')
 d={}
 while buf:=f.read(32):
  k,t,s,n=st.unpack('<20siii',buf)
  k=k.split(b'\0')[0].decode()
  if (s<=0 and n) or n<0 or s*n>500_000_000: raise ValueError(k)
  d[k]=[f.read(s) for _ in range(n)]
 return d
a=read('a.psa')
psk=read('a.psk')
name=lambda x:x.split(b'\0')[0].decode('latin1')
bones=[name(i) for i in a['BONENAMES']]
anim={name(i):st.unpack_from('<4i3f3i',i,128) for i in a['ANIMINFO']}
from scipy.spatial.transform import Rotation as R
if len(bones)!=73 or bones[11]!="Hero-L-Hand" or bones[34]!="Hero-R-Hand": raise ValueError("Unexpected skeleton")
raw=np.frombuffer(b''.join(a['ANIMKEYS']),'<f4').reshape(-1,73,8)
def pose(k):
 n,_,_,_,_,_,fps,_,off,nf=anim['player_'+k];data=raw[off:off+nf];loc=[];rot=[]
 for i,b in enumerate(a['BONENAMES']):
  ref=psk['REFSKELT'];b=next(b for b in ref if name(b)==bones[i]);parent=bones.index(name(ref[st.unpack_from('<i',b,72)[0]]));q=R.from_quat(data[:,i,3:7]);pos=data[:,i,:3]
  if i:
   q=q.inv()
   pos=loc[parent]+rot[parent].apply(pos)
   q=rot[parent]*q
  loc.append(pos);rot.append(q)
 return np.stack(loc,axis=1),rot

import json
out={}
for key,src in dict(run='run_forward',walk='walk_forward',jump='jump_from_run',standing='jump_on_spot',open='door_open_push_left',close='door_close_right_front',raiseCam='camcorder_raise',lowerCam='camcorder_lower',hide='locker_hide',exit='locker_exit').items():
 loc,rots=pose(src)
 # Root-relative camera and relative limb tracks in camera coordinates.
 cam=loc[:,70]; eye=cam-cam.mean(axis=0)
 data=[eye[:,0]*-1,eye[:,2],eye[:,1]]
 for idx in (11,34):
  x,y,z=(loc[:,idx]-cam).T
  tip=(loc[:,idx+6]-loc[:,idx])
  curl=np.linalg.norm(loc[:,idx+9]-loc[:,idx],axis=1)
  data.extend([-x,z,y,np.arctan2(-tip[:,0],np.maximum(1,-tip[:,1])),curl])
 # Per hand: wrist axes relative to forearm, then three hinges per digit.
 # The GLB orders the thumb last. Source curls around local Z on both hands.
 for wrist in (11,34):
  angles=(rots[wrist-1].inv()*rots[wrist]).as_rotvec()
  data.extend(angles.T)
  for first in (4,7,10,13,1):
   for j in range(3):
    child=wrist+first+j
    parent=child-1 if j else wrist
    delta=(rots[parent].inv()*rots[child]).as_rotvec()
    data.append(abs(delta[:,0]) if first==1 and j==0 else delta[:,2])
 arr=np.array(data).T
 out[key]=arr.round(3).tolist()
 print(key,len(arr),arr[:,3:6].min(0).round(1),arr[:,3:6].max(0).round(1),arr[:,8:11].min(0).round(1),arr[:,8:11].max(0).round(1))

for key,src in dict(stride='walk_forward',dash='run_forward',low='crouch_forward',rise='crouch_to_stand').items():
 loc,_=pose(src)
 def angle(a,b):
  v=loc[:,b]-loc[:,a]
  return np.unwrap(np.arctan2(v[:,1],-v[:,2]))
 def joint(a):
  return (angle(a+1,a+2)-angle(a,a+1)+np.pi)%(2*np.pi)-np.pi
 vals=[loc[:,2,2]/100,-angle(2,7)]
 for leg,arm in [(58,9),(64,32)]:
  vals.extend([angle(leg,leg+1),joint(leg),angle(arm,arm+1),joint(arm)])
 mat=np.stack(vals,axis=1)
 print(key,mat.min(0).round(2),mat.max(0).round(2))
 out[key]=mat.round(4).tolist()
output.open('w').write(json.dumps(out,separators=(',',':'),allow_nan=False))
