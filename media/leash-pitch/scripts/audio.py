"""Local Kokoro narration, original synth score, Faster-Whisper captions, FFmpeg mix."""
import json, os, re, subprocess, sys
from pathlib import Path
import numpy as np
import soundfile as sf

P=Path(__file__).resolve().parent.parent
OUT=P/'out'; OUT.mkdir(exist_ok=True)
PUB=P/'public'; PUB.mkdir(exist_ok=True)
SR=48000
def run(*args):
    return subprocess.run([str(x) for x in args],check=True,capture_output=True,text=True)
def stamp(t):
    ms=round(t*1000);return f'{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}'

def narration():
    from kokoro_onnx import Kokoro
    import onnxruntime as ort
    cache=Path.home()/'.cache/kokoro'
    opts=ort.SessionOptions();opts.intra_op_num_threads=6
    session=ort.InferenceSession(str(cache/'kokoro-v1.0.onnx'),sess_options=opts,providers=['CPUExecutionProvider'])
    kokoro=Kokoro.from_session(session,str(cache/'voices-v1.0.bin'))
    segments=json.loads((P/'script.json').read_text())
    voice=np.zeros(SR*60,dtype=np.float32)
    for i,s in enumerate(segments):
        raw=OUT/f'vo-{i}.wav'; fitted=OUT/f'vo-{i}-timed.wav'
        if not raw.exists():
            samples,rate=kokoro.create(s.get('spoken',s['text']),voice='af_sarah',speed=1.02,lang='en-us')
            sf.write(raw,samples,rate)
        samples,rate=sf.read(raw)
        active=np.flatnonzero(np.abs(samples)>0.008)
        if len(active): samples=samples[max(0,active[0]-int(rate*.08)):min(len(samples),active[-1]+int(rate*.12))]
        sf.write(raw,samples,rate)
        target=s['end']-s['start']-.65
        ratio=len(samples)/rate/target
        # Tighten each chapter into its allocated time; do not stretch beyond 1.35x.
        if ratio>1.35: print(f'Note: chapter {i} uses {ratio:.2f}x pace',flush=True)
        run('ffmpeg','-y','-v','error','-i',raw,'-af',f'atempo={ratio:.6f},afade=t=in:d=0.015,afade=t=out:st={target-.07}:d=0.07','-ar',SR,'-ac',1,fitted)
        data,_=sf.read(fitted,dtype='float32');start=round((s['start']+.25)*SR)
        voice[start:start+len(data)]+=data[:len(voice)-start]
        print(f'Chapter {i+1}: {len(data)/SR:.2f}s, pace {ratio:.2f}',flush=True)
    sf.write(PUB/'voiceover.wav',voice,SR,subtype='PCM_24')

def score():
    rng=np.random.default_rng(17);music=np.zeros((SR*60,2),np.float32)
    def add(t,mono,gain=1,pan=0):
        start=round(t*SR);n=min(len(mono),len(music)-start)
        if n<=0:return
        music[start:start+n,0]+=mono[:n]*gain*np.sqrt((1-pan)/2)
        music[start:start+n,1]+=mono[:n]*gain*np.sqrt((1+pan)/2)
    def tone(freq,dur,decay=4):
        t=np.arange(round(dur*SR))/SR
        return (np.sin(2*np.pi*freq*t)+.15*np.sin(2*np.pi*2*freq*t))*np.exp(-t*decay)*np.minimum(t/.008,1)
    # Original restrained 118 BPM score; no stock or licensed music.
    beat=60/118
    for n,t in enumerate(np.arange(9,58,beat)):
        x=np.arange(int(SR*.23))/SR
        kick=np.sin(2*np.pi*(48*x+75*.028*(1-np.exp(-x/.028))))*np.exp(-x*20)
        add(t,kick,.10 if n%2==0 else .045)
        if n%2==1:
            x=np.arange(int(SR*.08))/SR
            noise=rng.normal(0,1,len(x));noise=np.r_[0,np.diff(noise)]
            add(t,noise*np.exp(-x*65),.014,.15)
        add(t+beat/2,tone([220,329.63,440,293.66,220,392,329.63,293.66][n%8],.38,11),.018,(-1)**n*.35)
    for t in np.arange(9,57,beat*8):
        for f in [110,164.81,220]:add(t,tone(f,3.7,.8),.012)
    for t in [0,.6,1.2,1.8,2.4,3,4.7,6.4,9,13,18,22.2,23,28,33,36,39,42,47,49,52,56]:
        add(t,tone(780 if t not in [0,39,49] else 62,.18,25),.07)
    for t in [8.65,17.7,27.7,35.7,41.7,51.7,55.7]:
        x=np.arange(int(.28*SR))/SR;noise=rng.normal(0,1,len(x));noise=np.convolve(noise,np.ones(15)/15,mode='same')
        add(t,noise*np.sin(np.pi*x/.28)**2,.045)
    for f in [220,277.18,329.63]:add(58.1,tone(f,1.9,2),.025)
    music[-int(SR*1.1):]*=np.linspace(1,0,int(SR*1.1))[:,None]
    sf.write(OUT/'music-sfx.wav',music,SR,subtype='PCM_24')
    run('ffmpeg','-y','-v','error','-i',PUB/'voiceover.wav','-i',OUT/'music-sfx.wav','-filter_complex','[0:a]loudnorm=I=-16:TP=-2:LRA=7,pan=stereo|c0=c0|c1=c0[v];[v][1:a]amix=inputs=2:normalize=0:duration=longest[a]','-map','[a]','-ar',SR,'-t',60,OUT/'mix.wav')
    measure=run('ffmpeg','-hide_banner','-i',OUT/'mix.wav','-af','loudnorm=I=-14:TP=-1:LRA=7:print_format=json','-f','null','-')
    m=json.JSONDecoder().raw_decode(measure.stderr[measure.stderr.rfind('{'):])[0]
    filt=f"loudnorm=I=-14:TP=-1:LRA=7:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true:print_format=json"
    result=run('ffmpeg','-y','-i',OUT/'mix.wav','-af',filt,'-ar',SR,'-ac',2,PUB/'mix-master.wav')
    (OUT/'loudness.json').write_text(json.dumps({'firstPass':m,'secondPass':json.JSONDecoder().raw_decode(result.stderr[result.stderr.rfind('{'):])[0]},indent=2))

def captions():
    from faster_whisper import WhisperModel
    model=WhisperModel('base.en',device='cpu',compute_type='int8',cpu_threads=6)
    run('ffmpeg','-y','-v','error','-i',PUB/'voiceover.wav','-ar',16000,'-ac',1,OUT/'whisper-input.wav')
    pcm,_=sf.read(OUT/'whisper-input.wav',dtype='float32')
    segments,info=model.transcribe(pcm,language='en',word_timestamps=True,beam_size=5,vad_filter=True,initial_prompt='Leash. ENS version two. ERC eight thousand four. Bloxchain. Sepolia. Scoped permissions. Off-chain. Webhook.')
    words=[];raw=[]
    for s in segments:
        raw.append({'start':s.start,'end':s.end,'text':s.text})
        words.extend({'start':w.start,'end':w.end,'text':w.word.strip()} for w in s.words)
    (OUT/'whisper-raw.json').write_text(json.dumps({'segments':raw,'words':words},indent=2))
    cues=[];chunk=[]
    for w in words:
        if chunk and (len(' '.join(x['text'] for x in chunk+[w]))>58 or w['end']-chunk[0]['start']>3.1 or w['start']-chunk[-1]['end']>.55):
            cues.append({'start':chunk[0]['start'],'end':chunk[-1]['end'],'text':' '.join(x['text'] for x in chunk)});chunk=[]
        chunk.append(w)
    if chunk:cues.append({'start':chunk[0]['start'],'end':chunk[-1]['end'],'text':' '.join(x['text'] for x in chunk)})
    # Only correct named entities; cue boundaries come from actual ASR word timestamps.
    for c in cues:
        c['text']=re.sub(r'(?i)blocks?\s*chain','Bloxchain',c['text'])
        c['text']=re.sub(r'(?i)sepolia|sepulia|sapolia','Sepolia',c['text'])
        c['text']=re.sub(r'(?i)\bleash\b','Leash',c['text'])
    (P/'src/captions.json').write_text(json.dumps(cues,indent=2))
    (OUT/'leash-pitch.srt').write_text('\n\n'.join(f"{i+1}\n{stamp(c['start'])} --> {stamp(c['end'])}\n{c['text']}" for i,c in enumerate(cues))+'\n',encoding='utf-8')
    print(json.dumps(cues,indent=2),flush=True)

if __name__=='__main__':
    mode=sys.argv[1] if len(sys.argv)>1 else 'all'
    if mode in ['voice','all']:narration()
    if mode in ['score','all']:score()
    if mode in ['captions','all']:captions()
