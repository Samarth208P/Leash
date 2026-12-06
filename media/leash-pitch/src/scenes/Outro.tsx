import { Img, staticFile, useCurrentFrame } from "remotion";
import { C, Frame, Logo, Pill, Title, ease } from "../Visual";
export const Outro = () => {
  const f = useCurrentFrame();
  return f < 210 ? (
    <Frame
      chapter="06 / INSPECT THE EVIDENCE"
      bg={C.mist}
      note="Recorded UI and public testnet receipts · source available on GitHub"
    >
      <Title size={93} style={{ position: "absolute", left: 90, top: 160 }}>
        BUILT IN THE OPEN.
      </Title>
      <div
        style={{
          position: "absolute",
          left: 90,
          right: 90,
          top: 310,
          display: "flex",
          gap: 28,
        }}
      >
        {[
          "owner-desktop",
          "hosted-research-result",
          "qualification-locked",
        ].map((name, i) => (
          <div
            key={name}
            style={{
              width: 560,
              height: 440,
              overflow: "hidden",
              border: "4px solid black",
              borderRadius: 24,
              background: "white",
              transform: `translateY(${(1 - ease(f, i * 12)) * 60}px) rotate(${i === 1 ? 0 : i === 0 ? -2 : 2}deg)`,
            }}
          >
            <Img
              src={staticFile(`assets/${name}.png`)}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                objectPosition: "top",
              }}
            />
          </div>
        ))}
      </div>
      <div
        style={{
          position: "absolute",
          left: 90,
          top: 790,
          display: "flex",
          gap: 20,
        }}
      >
        <Pill color={C.mint}>Sepolia proof</Pill>
        <Pill color={C.lavender}>Open source</Pill>
        <Pill color={C.sun}>0.0000497 test ETH · 10 qualification txs</Pill>
      </div>
    </Frame>
  ) : (
    <Frame chapter="LEASH / ONLEASH" bg="black" dark>
      <div
        style={{
          position: "absolute",
          left: 100,
          top: 185,
          display: "flex",
          gap: 60,
          alignItems: "center",
        }}
      >
        <Logo size={220} />
        <Title size={139}>
          KEEP IT ON A{" "}
          <span
            style={{
              color: C.sun,
              display: "inline-block",
              transform: "skewX(-11deg)",
            }}
          >
            LEASH.
          </span>
        </Title>
      </div>
      <div
        style={{
          position: "absolute",
          left: 110,
          top: 440,
          fontSize: 36,
          color: C.sky,
        }}
      >
        Give every agent one identity. Keep every permission in your control.
      </div>
      <div
        style={{
          position: "absolute",
          left: 110,
          right: 110,
          top: 570,
          borderTop: "2px solid #444",
          paddingTop: 38,
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 35,
        }}
      >
        <div>
          <div
            style={{
              fontSize: 19,
              color: C.mint,
              letterSpacing: 3,
              marginBottom: 12,
            }}
          >
            EXPLORE THE PRODUCT
          </div>
          <div style={{ fontSize: 32 }}>onleash-pearl.vercel.app</div>
        </div>
        <div>
          <div
            style={{
              fontSize: 19,
              color: C.lavender,
              letterSpacing: 3,
              marginBottom: 12,
            }}
          >
            OPEN THE PORTAL
          </div>
          <div style={{ fontSize: 32 }}>onleash-portal.vercel.app</div>
        </div>
        <div style={{ gridColumn: "1 / -1", fontSize: 32, marginTop: 20 }}>
          github.com/Samarth208P/Leash{" "}
          <span style={{ color: C.sun, marginLeft: 20 }}>↗</span>
        </div>
      </div>
    </Frame>
  );
};
