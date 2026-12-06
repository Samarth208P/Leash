import {
  AbsoluteFill,
  Audio,
  Sequence,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Problem } from "./scenes/Problem";
import { Hero } from "./scenes/Hero";
import { Connect } from "./scenes/Connect";
import { Proof } from "./scenes/Proof";
import { Control } from "./scenes/Control";
import { Outro } from "./scenes/Outro";
import captions from "./captions.json";
import "./style.css";
import "./fonts";
export const Pitch = ({
  audio = true,
  subtitles = true,
}: {
  audio?: boolean;
  subtitles?: boolean;
}) => {
  const { fps } = useVideoConfig();
  const f = useCurrentFrame();
  const cue = (captions as { start: number; end: number; text: string }[]).find(
    (c) => f / fps >= c.start && f / fps < c.end,
  );
  return (
    <AbsoluteFill>
      <Sequence name="Trust gap" durationInFrames={9 * fps}>
        <Problem />
      </Sequence>
      <Sequence
        name="Meet Leash"
        from={9 * fps}
        durationInFrames={9 * fps}
        premountFor={fps}
      >
        <Hero />
      </Sequence>
      <Sequence
        name="Scoped consent"
        from={18 * fps}
        durationInFrames={10 * fps}
        premountFor={fps}
      >
        <Connect />
      </Sequence>
      <Sequence
        name="Public proof"
        from={28 * fps}
        durationInFrames={14 * fps}
        premountFor={fps}
      >
        <Proof />
      </Sequence>
      <Sequence
        name="Qualify and revoke"
        from={42 * fps}
        durationInFrames={10 * fps}
        premountFor={fps}
      >
        <Control />
      </Sequence>
      <Sequence
        name="Evidence and CTA"
        from={52 * fps}
        durationInFrames={8 * fps}
        premountFor={fps}
      >
        <Outro />
      </Sequence>
      {audio && <Audio src={staticFile("mix-master.wav")} />}{" "}
      {subtitles && cue && (
        <div
          style={{
            position: "absolute",
            bottom: 40,
            left: 80,
            right: 80,
            textAlign: "center",
            fontFamily: "Inter",
            fontSize: 40,
            fontWeight: 600,
          }}
        >
          <span
            style={{
              background: "rgba(0,0,0,.87)",
              color: "white",
              padding: "10px 24px",
              borderRadius: 10,
              display: "inline-block",
              whiteSpace: "pre-line",
            }}
          >
            {cue.text}
          </span>
        </div>
      )}
    </AbsoluteFill>
  );
};
