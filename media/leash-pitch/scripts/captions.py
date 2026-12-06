"""Editorial cleanup of Faster-Whisper cues, retaining measured word boundaries."""
import json
from pathlib import Path
P=Path(__file__).resolve().parent.parent
# Audited against script.json and out/whisper-raw.json. Remove trailing zero-duration ASR hallucination.
cues=[
(0.25,3.82,'Agents cross company boundaries,\nreading repositories and calling APIs.'),
(4.82,5.76,'Whose agent is this?'),
(6.38,7.12,'What can it touch?'),
(7.12,8.3,'How do we cut access?'),
(9.25,9.9,'Meet Leash.'),
(10.38,11.9,'One identity for every agent.'),
(12.4,14.72,'Owners approve scoped permissions\nfor each organization'),
(14.72,17.45,'and revoke a connection\nwhenever they need to.'),
(18.25,20.68,'Connect with Leash: approve the research task,'),
(20.68,22.15,'repository, and twenty-call cap.'),
(22.7,25.4,'Before each protected action,\nthe receiving server checks permission.'),
(26.0,27.5,'Private data stays off-chain.'),
(28.25,32.98,'Discover agents through ENS version two\nand ERC eight thousand four.'),
(33.66,36.1,'Bloxchain separates four account roles.'),
(36.1,38.05,'The approved receipt completes.'),
(38.56,41.35,'A scripted forbidden-target test\nreverts on-chain.'),
(42.25,45.55,'Eight recorded checks and a signed webhook\nqualified this agent.'),
(46.1,47.45,'Qualification expires.'),
(48.14,51.4,'Revoke the connection, and\nthe next protected request is denied.'),
(52.25,53.85,'Public proof on Sepolia.'),
(54.32,55.05,'Open source.'),
(55.58,57.15,'Give every agent one identity.'),
(57.15,59.55,'Keep every permission on a Leash.')]
def stamp(t):
 ms=round(t*1000);return f'{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}'
items=[dict(start=s,end=e,text=t) for s,e,t in cues]
(P/'src/captions.json').write_text(json.dumps(items,indent=2)+'\n')
(P/'out/leash-pitch.srt').write_text('\n\n'.join(f'{i+1}\n{stamp(s)} --> {stamp(e)}\n{t}' for i,(s,e,t) in enumerate(cues))+'\n',encoding='utf-8')
