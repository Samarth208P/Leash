import { Composition } from "remotion";
import { Pitch } from "./Composition";
export const RemotionRoot = () => (
  <>
    <Composition
      id="LeashPitch"
      component={Pitch}
      durationInFrames={3600}
      fps={60}
      width={1920}
      height={1080}
      defaultProps={{ audio: true, subtitles: true }}
    />
    <Composition
      id="LeashClean"
      component={Pitch}
      durationInFrames={3600}
      fps={60}
      width={1920}
      height={1080}
      defaultProps={{ audio: false, subtitles: false }}
    />
  </>
);
