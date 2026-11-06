"""Prepare the bundled Michelle resident with rest-pose-aware Mixamo idle/walk clips.
Requires numpy and scipy; source GLBs are fetched from the pinned three.js revision.
"""
import json, struct, urllib.request
from pathlib import Path
import numpy as np
from scipy.spatial.transform import Rotation as R, Slerp

BASE = 'https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/models/gltf/'
def load(name):
    b = urllib.request.urlopen(BASE + name + '.glb').read()
    n = struct.unpack_from('<I', b, 12)[0]
    return json.loads(b[20:20+n]), bytearray(b[28+n:])
target, data = load('Michelle')
source, binary = load('Soldier')
def accessor(doc, buf, i):
    a = doc['accessors'][i]; v = doc['bufferViews'][a['bufferView']]
    return np.frombuffer(buf, '<f4', count=a['count']*{'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']], offset=v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(a['count'],-1)
def parents(doc):
    return {c:i for i,n in enumerate(doc['nodes']) for c in n.get('children',[])}
sp, tp = parents(source), parents(target)
def rest_world(doc, p):
    cache = {}
    def world(i):
        if i not in cache:
            q = R.from_quat(doc['nodes'][i].get('rotation',[0,0,0,1]))
            cache[i] = world(p[i])*q if i in p else q
        return cache[i]
    for i in range(len(doc['nodes'])): world(i)
    return cache
sr, tr = rest_world(source,sp), rest_world(target,tp)
snames={n.get('name'):i for i,n in enumerate(source['nodes'])}
target['animations']=[]
# The two exports face opposite directions in bind pose. Align their world bases
# before applying motion deltas so lowered arms cannot become raised arms.
th=next(i for i,n in enumerate(target['nodes']) if n.get('name')=='mixamorig:Hips')
align=tr[th]*sr[snames['mixamorig:Hips']].inv()
def add(values, kind):
    values=np.asarray(values,dtype='<f4'); data.extend(b'\0'*((-len(data))%4)); offset=len(data); data.extend(values.tobytes())
    view=len(target['bufferViews']);target['bufferViews'].append({'buffer':0,'byteOffset':offset,'byteLength':values.nbytes})
    idx=len(target['accessors']); a={'bufferView':view,'componentType':5126,'count':len(values),'type':kind}
    if kind=='SCALAR': a.update(min=[float(values.min())],max=[float(values.max())])
    target['accessors'].append(a);return idx
for clip in source['animations']:
    if clip['name'] not in ['Idle','Walk']: continue
    tracks={}
    for c in clip['channels']:
        s=clip['samplers'][c['sampler']];times=accessor(source,binary,s['input']).ravel();values=accessor(source,binary,s['output'])
        tracks[(c['target']['node'],c['target']['path'])]=(times,values)
    duration=max(t[-1] for t,v in tracks.values());times=np.linspace(0,duration,int(duration*30)+1)
    samplers=[];channels=[];timeidx=add(times,'SCALAR');out={i:[] for i,n in enumerate(target['nodes']) if n.get('name') in snames and n.get('name','').startswith('mixamorig:')}
    for t in times:
        sw={};tw={}
        def sworld(i):
            if i not in sw:
                track=tracks.get((i,'rotation'));q=R.from_quat(source['nodes'][i].get('rotation',[0,0,0,1])) if track is None else Slerp(track[0],R.from_quat(track[1]))([np.clip(t,track[0][0],track[0][-1])])[0]
                sw[i]=sworld(sp[i])*q if i in sp else q
            return sw[i]
        def tworld(i):
            if i not in tw:
                if i in out:
                    si=snames[target['nodes'][i]['name']];tw[i]=align*sworld(si)*sr[si].inv()*align.inv()*tr[i]
                else:tw[i]=tr[i]
            return tw[i]
        for i in out:
            out[i].append(((tworld(tp[i]).inv() if i in tp else R.identity())*tworld(i)).as_quat())
    for i,values in out.items():
        samplers.append({'input':timeidx,'output':add(values,'VEC4'),'interpolation':'LINEAR'});channels.append({'sampler':len(samplers)-1,'target':{'node':i,'path':'rotation'}})
    target['animations'].append({'name':clip['name'],'samplers':samplers,'channels':channels})
target['buffers']=[{'byteLength':len(data)}]
j=json.dumps(target,separators=(',',':')).encode();j+=b' '*((-len(j))%4);data+=b'\0'*((-len(data))%4)
b=struct.pack('<III',0x46546c67,2,28+len(j)+len(data))+struct.pack('<II',len(j),0x4e4f534a)+j+struct.pack('<II',len(data),0x004e4942)+data
Path('public/assets/characters/resident.glb').write_bytes(b)
print('Wrote resident.glb',len(b))
