import { useCurrentFrame } from "remotion";
import { C, Frame, Title, mono, ease } from "../Visual";
export const Problem = () => {
  const f = useCurrentFrame();
  const q = f < 378 ? 0 : f < 426 ? 1 : 2;
  const questions = [
    "WHOSE AGENT?",
    "WHAT CAN IT TOUCH?",
    "HOW DO WE CUT IT OFF?",
  ];
  return (
    <Frame
      chapter="01 / THE TRUST GAP"
      bg="#090B0E"
      dark
      note="Illustrative gateway traffic · masked demo credentials"
    >
      <div
        style={{
          position: "absolute",
          inset: "140px 72px 200px",
          display: "grid",
          gridTemplateColumns: "1.25fr 1fr",
          gap: 50,
        }}
      >
        <div
          style={{
            border: "2px solid #343B43",
            borderRadius: 24,
            padding: 36,
            overflow: "hidden",
            transform: `perspective(1400px) rotateY(${f < 180 ? -5 + (Math.floor(f / 45) % 2) * 3 : 0}deg)`,
          }}
        >
          <div style={{ display: "flex", gap: 12, marginBottom: 35 }}>
            {[C.ember, C.sun, C.mint].map((c) => (
              <i
                key={c}
                style={{
                  background: c,
                  width: 14,
                  height: 14,
                  borderRadius: 20,
                }}
              />
            ))}
          </div>
          <div
            style={{
              ...mono,
              fontSize: 25,
              lineHeight: 1.85,
              color: "#8B98A9",
            }}
          >
            {[
              "> agent.connect()",
              "POST /tools/repository.read",
              "Authorization: Bearer ••••••••",
              "GET /gateway/permissions",
              "scope: ???",
              "owner: unknown",
              "> awaiting authorization",
            ].map((x, i) => (
              <div
                key={x}
                style={{
                  opacity: ease(f, i * 15, 8),
                  color:
                    i === 4
                      ? C.sun
                      : i === 5
                        ? C.ember
                        : i === 6
                          ? C.mint
                          : undefined,
                }}
              >
                {x}
              </div>
            ))}
          </div>
          <div
            style={{
              marginTop: 48,
              fontSize: 18,
              letterSpacing: 4,
              color: C.blue,
            }}
          >
            AGENT → API → PRIVATE RESOURCE
          </div>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            gap: 32,
          }}
        >
          <div style={{ fontSize: 24, color: C.blue, letterSpacing: 4 }}>
            ACCESS IS EASY. TRUST ISN’T.
          </div>
          <Title size={100}>
            {f < 270 ? (
              <>
                {
                  [
                    "TOOL CALLS.",
                    "API KEYS.",
                    "GATEWAY TRAFFIC.",
                    "AGENTS ARE HERE.",
                  ][Math.min(3, Math.floor(f / 50))]
                }
              </>
            ) : (
              questions[q]
            )}
          </Title>
          <div style={{ display: "flex", gap: 12, marginTop: 30 }}>
            {questions.map((x, i) => (
              <div
                key={x}
                style={{
                  width: i === q ? 120 : 40,
                  height: 8,
                  background: i === q ? C.sun : "#35404D",
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </Frame>
  );
};
