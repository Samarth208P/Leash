import { useCurrentFrame } from "remotion";
import { C, Card, Frame, In, Pill, Title, mono } from "../Visual";
import e from "../evidence.json";
export const Proof = () => {
  const f = useCurrentFrame();
  return (
    <Frame
      chapter="04 / PUBLIC PROOF"
      bg={f < 480 ? C.sky : C.paper}
      note="Ethereum Sepolia · chain 11155111 · recorded on-chain evidence · 05 Dec 2026"
    >
      {f < 280 ? (
        <>
          <Title size={94} style={{ position: "absolute", left: 90, top: 170 }}>
            ONE DISCOVERABLE IDENTITY.
          </Title>
          <div
            style={{
              position: "absolute",
              left: 90,
              right: 90,
              top: 330,
              display: "flex",
              alignItems: "center",
              gap: 25,
            }}
          >
            <Card bg={C.lavender} style={{ width: 580, height: 340 }}>
              <div style={{ fontSize: 25 }}>ENSv2 NAME</div>
              <Title size={64} style={{ marginTop: 35 }}>
                ONLEASH.ETH
              </Title>
              <div
                style={{
                  ...mono,
                  fontSize: 22,
                  overflowWrap: "anywhere",
                  marginTop: 25,
                }}
              >
                {e.live.ens_name}
              </div>
            </Card>
            <In at={40} style={{ fontSize: 70 }}>
              →
            </In>
            <In at={55} style={{ flex: 1 }}>
              <Card bg={C.paper} style={{ height: 340 }}>
                <div style={{ fontSize: 24 }}>ENSIP-26</div>
                <div style={{ ...mono, fontSize: 30, margin: "35px 0" }}>
                  agent-endpoint[a2a]
                </div>
                <Pill color={C.mint}>Resolvable agent endpoint</Pill>
              </Card>
            </In>
            <In at={100} style={{ fontSize: 70 }}>
              →
            </In>
            <In at={115}>
              <Card bg={C.sun} style={{ width: 300, height: 340 }}>
                <div style={{ fontSize: 23 }}>ERC-8004</div>
                <Title size={78} style={{ marginTop: 45 }}>
                  #11779
                </Title>
                <div style={{ fontSize: 24, marginTop: 20 }}>
                  Agent identity
                </div>
              </Card>
            </In>
          </div>
        </>
      ) : f < 480 ? (
        <>
          <Title size={88} style={{ position: "absolute", left: 90, top: 165 }}>
            FOUR ROLES. ONE GOVERNED ACCOUNT.
          </Title>
          <div
            style={{
              position: "absolute",
              left: 90,
              right: 90,
              top: 330,
              display: "flex",
              gap: 24,
            }}
          >
            {["Operator", "Executor", "Broadcaster", "Recovery"].map(
              (role, i) => (
                <Card
                  key={role}
                  bg={[C.lavender, C.mint, C.sun, C.paper][i]}
                  style={{
                    width: 420,
                    height: 210,
                    transform: `translateY(${Math.max(0, 1 - (f - 280 - i * 12) / 30) * 35}px)`,
                  }}
                >
                  <div style={{ fontSize: 23 }}>0{i + 1}</div>
                  <Title size={48} style={{ marginTop: 25 }}>
                    {role}
                  </Title>
                </Card>
              ),
            )}
          </div>
          <div
            style={{
              position: "absolute",
              top: 560,
              left: 180,
              right: 180,
              height: 55,
              borderLeft: "3px solid",
              borderRight: "3px solid",
              borderBottom: "3px solid",
            }}
          />
          <Card
            style={{
              position: "absolute",
              top: 650,
              left: 330,
              right: 330,
              textAlign: "center",
            }}
          >
            <span style={{ fontSize: 30, fontWeight: 700 }}>Bloxchain</span>
            <div style={{ ...mono, fontSize: 25, marginTop: 14 }}>
              0x2aB9A61374476420A5Af7b86FB0aFa5bF2CC6a81
            </div>
          </Card>
        </>
      ) : (
        <>
          <Title size={92} style={{ position: "absolute", left: 90, top: 160 }}>
            THE BOUNDARY IS ON-CHAIN.
          </Title>
          <div
            style={{
              position: "absolute",
              left: 90,
              right: 90,
              top: 310,
              display: "flex",
              gap: 32,
            }}
          >
            {[true, false].map((ok) => (
              <Card
                key={String(ok)}
                bg={ok ? C.mint : C.ember}
                style={{ flex: 1, height: 500 }}
              >
                <div
                  style={{ fontSize: 25, fontWeight: 700, letterSpacing: 2 }}
                >
                  {ok ? "✓ ALLOWED · MINED" : "× REJECTED · MINED"}
                </div>
                <Title size={64} style={{ marginTop: 40 }}>
                  {ok ? "RECEIPT COMPLETED" : "POLICY ENFORCED"}
                </Title>
                <div style={{ ...mono, fontSize: 28, marginTop: 28 }}>
                  Block{" "}
                  {ok
                    ? e.allowed.receipt.block_number
                    : e.rejected.block_number}
                </div>
                <div
                  style={{
                    ...mono,
                    fontSize: 23,
                    background: "rgba(255,255,255,.65)",
                    padding: 18,
                    borderRadius: 12,
                    marginTop: 22,
                  }}
                >
                  {ok ? "inner_execution: COMPLETED" : "TargetNotWhitelisted"}
                </div>
                <div
                  style={{
                    ...mono,
                    fontSize: 20,
                    overflowWrap: "anywhere",
                    lineHeight: 1.4,
                    marginTop: 25,
                  }}
                >
                  {ok
                    ? e.allowed.transaction_hash
                    : e.rejected.transaction_hash}
                </div>
                <div style={{ fontSize: 19, marginTop: 22 }}>
                  {ok
                    ? "ResearchReceipt.submitReceipt"
                    : "Scripted forbidden-target test · same executor"}
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </Frame>
  );
};
