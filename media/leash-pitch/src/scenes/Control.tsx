import { useCurrentFrame } from "remotion";
import { C, Card, Frame, Pill, Title, ease } from "../Visual";
export const Control = () => {
  const f = useCurrentFrame();
  const checks = [
    "Operator consent",
    "GitHub access",
    "Wallet control",
    "ENS binding",
    "ENS resolution",
    "Account policy",
    "Runtime reachable",
    "Sample task",
  ];
  return (
    <Frame
      chapter="05 / QUALIFY. REVOKE."
      bg={f < 300 ? C.mint : C.sun}
      note={
        f < 300
          ? "Recorded qualification · 05 Dec 2026 · expires; requalification required"
          : "Revocation reenactment · this connection · next protected request"
      }
    >
      {f < 300 ? (
        <>
          <div style={{ position: "absolute", left: 90, top: 165 }}>
            <Title size={104}>EVIDENCE, NOT ASSUMPTIONS.</Title>
          </div>
          <div style={{ position: "absolute", left: 90, top: 320, width: 450 }}>
            <Title size={190}>{Math.min(8, Math.floor(f / 18))}/8</Title>
            <div style={{ fontSize: 32, marginTop: 22 }}>
              qualification checks
            </div>
            <div style={{ marginTop: 40 }}>
              <Pill>Signed webhook · HTTP 200</Pill>
            </div>
          </div>
          <div
            style={{
              position: "absolute",
              left: 670,
              right: 90,
              top: 320,
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 18,
            }}
          >
            {checks.map((s, i) => (
              <Card
                key={s}
                style={{
                  fontSize: 25,
                  padding: 24,
                  opacity: 0.25 + 0.75 * ease(f, i * 18, 12),
                }}
              >
                <b style={{ marginRight: 18 }}>✓</b>
                {s}
              </Card>
            ))}
          </div>
          {f > 160 && (
            <div
              style={{
                position: "absolute",
                left: 90,
                right: 90,
                top: 720,
                background: "black",
                color: C.mint,
                padding: "26px 35px",
                borderRadius: 24,
                fontSize: 42,
                fontWeight: 700,
                textAlign: "center",
              }}
            >
              YOUR AGENT QUALIFIED
            </div>
          )}
        </>
      ) : (
        <>
          <Title
            size={101}
            style={{ position: "absolute", left: 90, top: 170 }}
          >
            CONTROL DOESN’T END AT CONSENT.
          </Title>
          <Card
            style={{
              position: "absolute",
              left: 90,
              top: 340,
              width: 790,
              height: 420,
            }}
          >
            <div style={{ fontSize: 24 }}>OWNER WORKSPACE</div>
            <Title size={57} style={{ marginTop: 35 }}>
              Research connection
            </Title>
            <div style={{ fontSize: 26, marginTop: 26 }}>
              Samarth208P/Leash · research:run
            </div>
            <div
              style={{
                marginTop: 36,
                padding: 24,
                borderRadius: 18,
                background: f > 415 ? C.mist : "black",
                color: f > 415 ? "black" : "white",
                fontWeight: 700,
                fontSize: 29,
                textAlign: "center",
              }}
            >
              {f > 415 ? "Connection revoked" : "Revoke connection"}
            </div>
          </Card>
          <div
            style={{ position: "absolute", left: 910, top: 500, fontSize: 80 }}
          >
            →
          </div>
          <Card
            bg={f > 425 ? C.ember : C.paper}
            style={{
              position: "absolute",
              left: 1050,
              right: 90,
              top: 340,
              height: 420,
            }}
          >
            <div style={{ fontSize: 24 }}>NEXT PROTECTED REQUEST</div>
            <Title size={115} style={{ marginTop: 55 }}>
              {f > 425 ? "403" : "CHECK"}
            </Title>
            <div style={{ fontSize: 34, fontWeight: 700, marginTop: 20 }}>
              {f > 425
                ? "DENIED · access revoked"
                : "Authorize before execution"}
            </div>
          </Card>
          {f > 380 && f < 440 && (
            <div
              style={{
                position: "absolute",
                left: 660,
                top: 650,
                fontSize: 65,
                transform: "rotate(-25deg)",
                color: C.sun,
                WebkitTextStroke: "3px black",
              }}
            >
              ➤
            </div>
          )}
        </>
      )}
    </Frame>
  );
};
