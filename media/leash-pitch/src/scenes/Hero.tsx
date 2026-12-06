import { useCurrentFrame } from "remotion";
import { Art, C, Frame, In, Logo, Pill, Title, ease } from "../Visual";
export const Hero = () => {
  const f = useCurrentFrame();
  return (
    <Frame chapter="02 / THE CONTROL LAYER" bg={C.sky}>
      <div style={{ position: "absolute", left: 86, top: 160, width: 1110 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 24,
            marginBottom: 32,
          }}
        >
          <Logo size={150} draw={ease(f, 0, 65)} />
          <span style={{ fontSize: 34, fontWeight: 700 }}>Meet Leash.</span>
        </div>
        <In at={24}>
          <Title size={128}>
            LET AGENTS IN,
            <br />
            <span
              style={{
                display: "inline-block",
                transform: "skewX(-11deg)",
                background: C.sun,
                padding: "0 20px 12px",
                marginTop: 14,
              }}
            >
              ON YOUR TERMS.
            </span>
          </Title>
        </In>
        <In at={110} style={{ fontSize: 30, marginTop: 40 }}>
          One identity. Permissions you control.
        </In>
        <div style={{ display: "flex", gap: 14, marginTop: 50 }}>
          {["Identity", "Scoped consent", "Instant revocation"].map((s, i) => (
            <In key={s} at={160 + i * 40}>
              <Pill color={[C.mint, C.lavender, C.sun][i]}>{s}</Pill>
            </In>
          ))}
        </div>
      </div>
      <Art
        name="leash-hero"
        style={{
          position: "absolute",
          width: 690,
          right: 5,
          top: 190,
          transform: `rotate(${8 - 10 * ease(f)}deg) translateY(${Math.sin(f / 60) * 12}px)`,
        }}
      />
      <Art
        name="agent"
        style={{
          position: "absolute",
          height: 300,
          right: 160,
          top: 540,
          transform: `translateY(${70 * (1 - ease(f, 90))}px)`,
          opacity: ease(f, 90),
        }}
      />
    </Frame>
  );
};
