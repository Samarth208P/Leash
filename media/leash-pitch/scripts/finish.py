"""Burn audited Faster-Whisper captions and mux the normalized local mix."""
import json,subprocess
from pathlib import Path
from fontTools.ttLib import TTFont
P=Path(__file__).resolve().parent.parent
O=P/'out';fonts=O/'fonts';fonts.mkdir(exist_ok=True)
font=TTFont(P/'public/fonts/inter-latin-600-normal.woff2');font.flavor=None;font.save(fonts/'Inter-SemiBold.ttf')
cues=json.loads((P/'src/captions.json').read_text())
def ass_time(t):
 cs=round(t*100);return f'{cs//360000}:{cs//6000%60:02}:{cs//100%60:02}.{cs%100:02}'
header='''[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Caption,Inter SemiBold,40,&H00FFFFFF,&H00FFFFFF,&H20000000,&H20000000,0,0,0,0,100,100,0,0,3,12,0,2,100,100,42,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
'''
for c in cues:
 text=c['text'].replace('\n',r'\N');header+=f"Dialogue: 0,{ass_time(c['start'])},{ass_time(c['end'])},Caption,,0,0,0,,{text}\n"
(O/'leash-pitch.ass').write_text(header,encoding='utf-8')
cmd=['ffmpeg','-y','-hide_banner','-i','out/leash-clean.mp4','-i','public/mix-master.wav','-vf','ass=out/leash-pitch.ass:fontsdir=out/fonts,scale=in_color_matrix=bt601:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p','-map','0:v','-map','1:a','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-color_range','tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','320k','-ar','48000','-af','volume=0.01dB','-t','60','-movflags','+faststart','out/leash-pitch-1080p60.mp4']
with (O/'encode.log').open('w') as log:subprocess.run(cmd,cwd=P,stdout=log,stderr=log,check=True)
probe=subprocess.run(['ffprobe','-v','error','-show_format','-show_streams','-of','json',str(O/'leash-pitch-1080p60.mp4')],capture_output=True,text=True,check=True)
(O/'ffprobe.json').write_text(probe.stdout)
measure=subprocess.run(['ffmpeg','-hide_banner','-i',str(O/'leash-pitch-1080p60.mp4'),'-af','loudnorm=I=-14:TP=-1:LRA=7:print_format=json','-f','null','-'],capture_output=True,text=True,check=True)
m=json.JSONDecoder().raw_decode(measure.stderr[measure.stderr.rfind('{'):])[0]
(O/'final-loudness.json').write_text(json.dumps(m,indent=2))
print(json.dumps(m,indent=2))
print('Delivered:',O/'leash-pitch-1080p60.mp4')
