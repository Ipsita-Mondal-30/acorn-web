import json, subprocess, re, hashlib, os
B='/tmp/film/build'; R=lambda *a: subprocess.run(a,check=True)
files=json.load(open('/tmp/film/files.json')); dur=json.load(open('/tmp/film/durations.json'))
def length(p): return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',p]).decode())

# ---- 1. per-clip audio track (full clip length) from recorded events
def clip_audio(c, total):
    d=json.load(open(f'/tmp/film/events{c}.json')); rs=d['recStart']; inputs=[]; filt=[]; n=0
    cancels={e['text']:e['at'] for e in d['events'] if e['kind']=='tts-cancel'}
    for e in d['events']:
        if e['kind'] not in ('tts','stt'): continue
        key=e['kind']+':'+e['text']; wav=files[key]; at=(e['at']-rs)/1000 if e['kind']=='tts' else (e['startsAt']-rs)/1000
        src=wav
        if e['kind']=='tts' and e['text'] in cancels:
            keep=max(0.3,(cancels[e['text']]-e['at'])/1000); src=f'{B}/cut_{n}.wav'; R('ffmpeg','-loglevel','error','-y','-i',wav,'-t',f'{keep}','-af',f'afade=t=out:st={max(0,keep-0.15)}:d=0.15',src)
        inputs+=['-i',src]; filt.append(f'[{n}:a]adelay={int(at*1000)}|{int(at*1000)},volume={1.0 if e["kind"]=="tts" else 1.15}[a{n}]'); n+=1
    graph=';'.join(filt)+';'+''.join(f'[a{i}]' for i in range(n))+f'amix=inputs={n}:normalize=0:dropout_transition=0,apad=whole_dur={total}[o]'
    out=f'{B}/clip{c}_audio.wav'; R('ffmpeg','-loglevel','error','-y',*inputs,'-filter_complex',graph,'-map','[o]','-t',f'{total}',out); return out
tA=length('/tmp/film/clipA_cfr.mp4'); tB=length('/tmp/film/clipB_cfr.mp4'); aA=clip_audio('A',tA); aB=clip_audio('B',tB)

# ---- 2. cut + speed-up the demo segments (video+audio together)
def seg(video, audio, spans, speed, out):
    parts=[]; ins=['-i',video,'-i',audio]; fv=[]; fa=[]
    for i,(a,b) in enumerate(spans):
        fv.append(f'[0:v]trim={a}:{b},setpts=(PTS-STARTPTS)/{speed}[v{i}]'); fa.append(f'[1:a]atrim={a}:{b},asetpts=PTS-STARTPTS,atempo={speed}[a{i}]')
    n=len(spans); cat=''.join(f'[v{i}][a{i}]' for i in range(n))+f'concat=n={n}:v=1:a=1[v][a]'
    R('ffmpeg','-loglevel','error','-y',*ins,'-filter_complex',';'.join(fv+fa)+';'+cat,'-map','[v]','-map','[a]','-c:v','libx264','-crf','16','-preset','fast','-pix_fmt','yuv420p','-r','30','-c:a','aac','-b:a','192k',out)
    return out
mA=json.load(open('/tmp/film/eventsA.json'))['marks']; mB=json.load(open('/tmp/film/eventsB.json'))['marks']
tm=lambda ms,n: next(m['t'] for m in ms if m['n']==n)/1000
spansA=[(tm(mA,'inbox')-0.2, tm(mA,'read')+3.4),(tm(mA,'home'), tA-0.2)]
rawA=sum(b-a for a,b in spansA); SA=round(rawA/31.6,3); dA=seg('/tmp/film/clipA_cfr.mp4',aA,spansA,SA,f'{B}/demoA.mp4')
spansB=[(0.3,tB-0.2)]
rawB=sum(b-a for a,b in spansB); SB=round(rawB/48.6,3); dB=seg('/tmp/film/clipB_cfr.mp4',aB,spansB,SB,f'{B}/demoB.mp4')
print('demoA',length(dA),'demoB',length(dB))
# remember where the interesting moments fall inside demoB (after speed-up) for caption timing
info={'demoA':length(dA),'demoB':length(dB),'B_marks':{m['n']:round((m['t']/1000-0.3)/SB,2) for m in mB},
      'speedA':SA,'speedB':SB,'A_marks':{'read':round((tm(mA,'read')-(tm(mA,'inbox')-0.2))/SA,2),'home_off':round(((tm(mA,'read')+3.4)-(tm(mA,'inbox')-0.2))/SA,2),'tap1':round(((tm(mA,'tap1')-tm(mA,'home'))+((tm(mA,'read')+3.4)-(tm(mA,'inbox')-0.2)))/SA,2),'tap2':round(((tm(mA,'tap2')-tm(mA,'home'))+((tm(mA,'read')+3.4)-(tm(mA,'inbox')-0.2)))/SA,2)}}
json.dump(info,open(f'{B}/info.json','w'),indent=1); print(info)
