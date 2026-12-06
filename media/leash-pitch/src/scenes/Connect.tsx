import { useCurrentFrame } from "remotion";
import { C, Card, Frame, In, Pill, Title, ease, mono } from "../Visual";
export const Connect = () => {
  const f = useCurrentFrame();
  const approved = f > 250;
  return (
    <Frame
      chapter="03 / SCOPED CONSENT"
      bg={C.lavender}
      note="Product flow reenactment · S256 PKCE · server-side enforcement"
    >
      <div style={{ position: "absolute", left: 90, top: 190, width: 800 }}>
        <Title size={110}>
          {approved ? (
            <>
              CHECK.
              <br />
              THEN ACT.
            </>
          ) : (
            <>
              EXACT TASK.
              <br />
              EXACT SCOPE.
            </>
          )}
        </Title>
        <In at={30} style={{ fontSize: 30, lineHeight: 1.55, marginTop: 35 }}>
          The owner decides.
          <br />
          The receiving server enforces.
        </In>
        <In at={95} style={{ marginTop: 45 }}>
          <Pill color={C.paper}>Private data stays off-chain</Pill>
        </In>
        {approved && (
          <In at={260} style={{ ...mono, marginTop: 42, fontSize: 25 }}>
            POST /v1/platform/authorize
            <br />
            <span
              style={{
                display: "inline-block",
                background: C.mint,
                padding: 14,
                marginTop: 15,
                fontWeight: 700,
              }}
            >
              200 · ALLOWED
            </span>
          </In>
        )}
      </div>
      <div style={{ position: "absolute", right: 90, top: 160, width: 820 }}>
        <Card style={{ boxShadow: "14px 14px 0 black" }}>
          <div style={{ fontSize: 20, letterSpacing: 3, marginBottom: 20 }}>
            OWNER APPROVAL
          </div>
          <Title size={52}>Connect with Leash</Title>
          <div style={{ margin: "30px 0", borderTop: "2px solid black" }} />
          {[
            ["Permission", "research:run"],
            ["Repository", "github:Samarth208P/Leash"],
            ["Usage limit", "20 protected calls"],
          ].map(([k, v], i) => (
            <In key={k} at={40 + i * 40} style={{ marginBottom: 26 }}>
              <div style={{ fontSize: 20, opacity: 0.6, marginBottom: 8 }}>
                {k}
              </div>
              <div style={{ ...mono, fontSize: 26, fontWeight: 700 }}>{v}</div>
            </In>
          ))}
          <div
            style={{
              background: approved ? C.mint : C.ink,
              color: approved ? "black" : "white",
              padding: 22,
              borderRadius: 18,
              textAlign: "center",
              fontSize: 28,
              fontWeight: 700,
              transform: `scale(${f > 240 && f < 255 ? 0.97 : 1})`,
            }}
          >
            {approved ? "✓ Connection approved" : "Approve connection"}
          </div>
        </Card>
        {approved && (
          <In at={310}>
            <Card bg={C.sky} style={{ marginTop: 25, padding: 24 }}>
              <div style={{ fontSize: 21, fontWeight: 700 }}>
                RESEARCH RESULT · PINNED SOURCE
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 22,
                  marginTop: 14,
                }}
              >
                <span
                  style={{
                    ...mono,
                    background: C.sun,
                    padding: 12,
                    fontSize: 28,
                  }}
                >
                  c0a508e
                </span>
                <span style={{ fontSize: 24 }}>
                  Repository summary + evidence
                </span>
              </div>
            </Card>
          </In>
        )}
      </div>
      <div
        style={{
          position: "absolute",
          left: 1500,
          top: 570 + 100 * ease(f, 200, 40),
          opacity: f > 195 && f < 280 ? 1 : 0,
          fontSize: 65,
          transform: "rotate(-25deg)",
          color: C.sun,
          WebkitTextStroke: "3px black",
        }}
      >
        ➤
      </div>
    </Frame>
  );
};
