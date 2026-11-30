import json, subprocess, os
B='/tmp/film/build'; os.makedirs(B,exist_ok=True); R=lambda *a: subprocess.run(a,check=True)
files=json.load(open('/tmp/film/files.json')); dur=json.load(open('/tmp/film/durations.json'))
length=lambda p: float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',p]).decode())

def clip_audio(c,total):
    d=json.load(open(f'/tmp/film/events{c}.json')); rs=d['recStart']; ins=[]; filt=[]; n=0
    cancels={e['text']:e['at'] for e in d['events'] if e['kind']=='tts-cancel'}
    for e in d['events']:
        if e['kind'] not in ('tts','stt'): continue
        wav=files.get(e['kind']+':'+e['text'])
        if not wav: continue
        at=(e['at']-rs)/1000 if e['kind']=='tts' else (e['startsAt']-rs)/1000; src=wav
        if e['kind']=='tts' and e['text'] in cancels:
            keep=max(0.3,(cancels[e['text']]-e['at'])/1000); src=f'{B}/cut_{c}{n}.wav'; R('ffmpeg','-loglevel','error','-y','-i',wav,'-t',f'{keep}','-af',f'afade=t=out:st={max(0,keep-0.15)}:d=0.15',src)
        ins+=['-i',src]; filt.append(f'[{n}:a]adelay={int(at*1000)}|{int(at*1000)}[a{n}]'); n+=1
    g=';'.join(filt)+';'+''.join(f'[a{i}]' for i in range(n))+f'amix=inputs={n}:normalize=0:dropout_transition=0,apad=whole_dur={total}[o]'
    out=f'{B}/clip{c}_audio.wav'; R('ffmpeg','-loglevel','error','-y',*ins,'-filter_complex',g,'-map','[o]','-t',f'{total}',out); return out
def seg(video,audio,spans,out):
    ins=['-i',video,'-i',audio]; fv=[]; fa=[]
    for i,(a,b) in enumerate(spans):
        fv.append(f'[0:v]trim={a}:{b},setpts=PTS-STARTPTS[v{i}]'); fa.append(f'[1:a]atrim={a}:{b},asetpts=PTS-STARTPTS[a{i}]')
    n=len(spans); cat=''.join(f'[v{i}][a{i}]' for i in range(n))+f'concat=n={n}:v=1:a=1[v][a]'
    R('ffmpeg','-loglevel','error','-y',*ins,'-filter_complex',';'.join(fv+fa)+';'+cat,'-map','[v]','-map','[a]','-c:v','libx264','-crf','16','-preset','fast','-pix_fmt','yuv420p','-r','30','-c:a','aac','-b:a','192k',out)
M=lambda c: {m['n']:m['t']/1000 for m in json.load(open(f'/tmp/film/events{c}.json'))['marks']}
t={c:length(f'/tmp/film/clip{c}_cfr.mp4') for c in 'ABE'}; a={c:clip_audio(c,t[c]) for c in 'ABE'}; mA,mB,mE=M('A'),M('B'),M('E')
spE=[(1.6,t['E']-0.3)]; spA=[(mA['inbox']-0.2,mA['read']+1.8),(mA['home'],t['A']-0.2)]; spB=[(0.5,t['B']-0.2)]
seg('/tmp/film/clipE_cfr.mp4',a['E'],spE,f'{B}/demoE.mp4'); seg('/tmp/film/clipA_cfr.mp4',a['A'],spA,f'{B}/demoA.mp4'); seg('/tmp/film/clipB_cfr.mp4',a['B'],spB,f'{B}/demoB.mp4')
info={'E':length(f'{B}/demoE.mp4'),'A':length(f'{B}/demoA.mp4'),'B':length(f'{B}/demoB.mp4'),
 'E_marks':{k:round(v-1.6,2) for k,v in mE.items()},
 'A_marks':{'read':round(mA['read']-(mA['inbox']-0.2),2),'seg2':round((mA['read']+1.8)-(mA['inbox']-0.2),2),'tap1':round(mA['tap1']-mA['home']+(mA['read']+1.8)-(mA['inbox']-0.2),2),'tap2':round(mA['tap2']-mA['home']+(mA['read']+1.8)-(mA['inbox']-0.2),2)},
 'B_marks':{k:round(v-0.5,2) for k,v in mB.items()}}
json.dump(info,open(f'{B}/info.json','w'),indent=1); print(json.dumps(info))
