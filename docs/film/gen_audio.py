import json, subprocess, re, hashlib
lines={}
for c in "AEB":
    d=json.load(open(f'/tmp/film/events{c}.json'))
    for e in d['events']:
        if e['kind'] in ('tts','stt'): lines[e['kind']+':'+e['text']]=(c,e['kind'],e['text'],e.get('voice') if e['kind']=='stt' else None)
def spoken(c,kind,text):
    if kind!='tts': return text
    if text.startswith('Hey! I'): return None                         # greeting: shown, not voiced (keeps the demo tight)
    if text.startswith('Saved “'): return 'Saved “Graph traversal for interviews”. Concept: graphs, BFS and DFS.'
    if text.startswith('Yes, you saved one: the Google STEP'): return 'Yes, you saved one: the Google STEP Internship 2027 in Bengaluru. It closes tomorrow.'
    if text.startswith('Great job!'): return 'Great job! BFS uses a queue and explores level by level.'
    t=re.sub(r'\s*\((?:[^)]*\s){2,}[^)]*\)','',text)       # drop long parentheticals
    return t
def voice_of(text,voice,kind):
    if re.search('[ऀ-ॿ]',text): return ('Lekha','150')
    if kind=='tts': return ('Rishi','155') if re.search(r'\b(hai|ki|ke|aapke|nahi)\b',text) else ('Samantha','160')
    return ('Karen','158')
dur={}; files={}
for key,(c,kind,text,voice) in lines.items():
    sp=spoken(c,kind,text)
    if sp is None: dur[key]=400; files[key]=None; print('silent',text[:40]); continue
    h=hashlib.md5(key.encode()).hexdigest()[:10]; v,r=voice_of(sp,voice,kind)
    aiff=f'/tmp/film/audio/{h}.aiff'; wav=f'/tmp/film/audio/{h}.wav'
    subprocess.run(['say','-v',v,'-r',r,'-o',aiff,sp],check=True)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',aiff,'-ar','44100','-ac','1','-af','highpass=f=80,acompressor=threshold=-18dB:ratio=3,loudnorm=I=-18:TP=-2',wav],check=True)
    d=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',wav]).decode())
    dur[key]=int(d*1000)+(180 if kind=='tts' else 0); files[key]=wav; print(v,kind,dur[key],sp[:70])
json.dump(dur,open('/tmp/film/durations.json','w')); json.dump(files,open('/tmp/film/files.json','w'),ensure_ascii=False)
