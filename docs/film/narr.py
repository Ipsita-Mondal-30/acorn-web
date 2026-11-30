import json, subprocess
R=lambda *a: subprocess.run(a,check=True)
N={
 "n1":"Eleven forty-seven at night. Priya, a third-year student in Lucknow, screenshots a Google internship. I'll apply tomorrow. Tomorrow never comes. Twelve days later, the deadline passes, and the screenshot is buried between a meme and a forward. Priya didn't lack talent. She lacked a memory.",
 "n2":"This is not just Priya. India has nearly a billion internet users, forty-four million in higher education, and roughly six million applications to just three exams, in a single cycle. Everything they save is scattered, and nothing remembers it for them.",
 "n3":"Typing is why nobody organises. But about a hundred and forty million Indians already use voice commands, speech is about three times faster than typing, and almost everyone goes online in an Indian language. So we built Acorn. Say it once.",
 "n4":"Drop a screenshot, and Claude reads it: the company, the deadline, the next step. Then just ask. Out loud. In English, Hindi, or Hinglish.",
 "n5":"But here is the real shift. Acorn doesn't wait for you. It calls.",
 "n6":"Priya hangs up. Acorn doesn't nag. It prepares one email: want to schedule a call for later? One tap, and it books a reminder.",
 "n7":"Notes apps store. Voice assistants answer from the open web. Acorn closes the loop: you speak, it reads the deadline, then it chases you. And it only answers from what you saved.",
 "n8":"Next, the call goes to your phone. Acorn rings you, quizzes you on the B F S post you saved, and if you hang up, it emails you to reschedule. We are building the voice layer for how India remembers.",
 "n9":"Acorn. Say it once. We'll remember it.",
}
out={}
for k,t in N.items():
    R('say','-v','Daniel','-r','178','-o',f'{k}.aiff',t); R('ffmpeg','-loglevel','error','-y','-i',f'{k}.aiff','-ar','44100','-ac','1',f'{k}.wav')
    out[k]=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f'{k}.wav']).decode()); print(k,round(out[k],1))
json.dump(out,open('narr.json','w'))
# sound effects
f=lambda *a: R('ffmpeg','-loglevel','error','-y',*a)
f('-f','lavfi','-i',"aevalsrc='0.5*(sin(2*PI*440*t)+sin(2*PI*480*t))*(lt(mod(t,1.6),0.4)+(gt(mod(t,1.6),0.6)*lt(mod(t,1.6),1.0)))':d=3.2:s=44100",'-af','volume=0.35,afade=t=out:st=2.9:d=0.3','ring.wav')
f('-f','lavfi','-i',"anoisesrc=d=0.7:c=pink:a=0.5",'-af','highpass=f=300,lowpass=f=4000,afade=t=in:d=0.25,afade=t=out:st=0.3:d=0.4,volume=0.5','whoosh.wav')
f('-f','lavfi','-i',"aevalsrc='0.6*sin(2*PI*880*t)*exp(-5*t)+0.4*sin(2*PI*1320*t)*exp(-6*t)':d=0.9:s=44100",'-af','volume=0.6','ding.wav')
f('-f','lavfi','-i',"aevalsrc='0.5*sin(2*PI*160*t)*exp(-9*t)':d=0.5:s=44100",'-af','volume=0.9','thump.wav')
f('-f','lavfi','-i',"aevalsrc='(0.16*sin(2*PI*220*t)+0.12*sin(2*PI*261.63*t)+0.12*sin(2*PI*329.63*t))*(lt(mod(t,32),8))+(0.16*sin(2*PI*174.61*t)+0.12*sin(2*PI*220*t)+0.12*sin(2*PI*261.63*t))*(gte(mod(t,32),8)*lt(mod(t,32),16))+(0.16*sin(2*PI*196*t)+0.12*sin(2*PI*246.94*t)+0.12*sin(2*PI*293.66*t))*(gte(mod(t,32),16)*lt(mod(t,32),24))+(0.16*sin(2*PI*130.81*t)+0.12*sin(2*PI*164.81*t)+0.12*sin(2*PI*196*t))*(gte(mod(t,32),24))':d=180:s=44100",'-af','tremolo=f=0.25:d=0.4,lowpass=f=1400,volume=0.55,afade=t=in:d=3,afade=t=out:st=172:d=8','music.wav')
print('sfx ok')
