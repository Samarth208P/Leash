import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import e from "./evidence.json";
export const C = {
  ink: "#000",
  paper: "#fff",
  sky: "#DCEEFF",
  mist: "#E9E9E9",
  mint: "#55DB9C",
  lavender: "#E9CCFF",
  sun: "#FFD731",
  ember: "#FB4903",
  blue: "#4DA2FF",
};
export const mono: React.CSSProperties = { fontFamily: "Consolas,monospace" };
export const ease = (f: number, s = 0, d = 30) =>
  1 -
  Math.pow(
    1 -
      interpolate(f, [s, s + d], [0, 1], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      }),
    3,
  );
export const Logo = ({
  size = 110,
  draw = 1,
}: {
  size?: number;
  draw?: number;
}) => (
  <svg width={size} height={(size * 61) / 101} viewBox="5 27 101 61">
    <path
      d={e.logo}
      fill="none"
      stroke="currentColor"
      strokeWidth="14"
      strokeLinecap="round"
      pathLength="1"
      strokeDasharray="1"
      strokeDashoffset={1 - draw}
    />
    <circle cx="96" cy="78" r="10" fill="currentColor" opacity={draw} />
  </svg>
);
export const Pill = ({
  children,
  color = C.paper,
}: {
  children: React.ReactNode;
  color?: string;
}) => (
  <span
    style={{
      display: "inline-flex",
      background: color,
      color: "black",
      border: "3px solid black",
      borderRadius: 40,
      padding: "14px 25px",
      fontSize: 25,
      fontWeight: 700,
      whiteSpace: "nowrap",
    }}
  >
    {children}
  </span>
);
export const Title = ({
  children,
  size = 108,
  style = {},
}: {
  children: React.ReactNode;
  size?: number;
  style?: React.CSSProperties;
}) => (
  <div
    style={{
      fontFamily: "Anton",
      fontSize: size,
      lineHeight: 1.04,
      letterSpacing: -1.5,
      textTransform: "uppercase",
      ...style,
    }}
  >
    {children}
  </div>
);
export const In = ({
  children,
  at = 0,
  style = {},
}: {
  children: React.ReactNode;
  at?: number;
  style?: React.CSSProperties;
}) => {
  const p = ease(useCurrentFrame(), at);
  return (
    <div
      style={{
        opacity: p,
        transform: `translateY(${(1 - p) * 45}px)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};
export const Art = ({
  name,
  style = {},
}: {
  name: string;
  style?: React.CSSProperties;
}) => (
  <Img
    src={staticFile(`assets/${name}.webp`)}
    style={{ objectFit: "contain", ...style }}
  />
);
export const Frame = ({
  children,
  chapter,
  bg = C.paper,
  dark = false,
  note,
}: {
  children: React.ReactNode;
  chapter: string;
  bg?: string;
  dark?: boolean;
  note?: string;
}) => (
  <AbsoluteFill
    style={{
      background: bg,
      color: dark ? "white" : "black",
      fontFamily: "Inter",
      overflow: "hidden",
    }}
  >
    <div
      style={{
        position: "absolute",
        left: 64,
        right: 64,
        top: 38,
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        fontSize: 20,
        fontWeight: 700,
        letterSpacing: 2,
      }}
    >
      <div style={{ display: "flex", gap: 18, alignItems: "center" }}>
        <Logo size={65} /> LEASH / ONLEASH
      </div>
      <div>{chapter}</div>
    </div>
    {children}
    <div
      style={{
        position: "absolute",
        left: 72,
        bottom: 135,
        fontSize: 18,
        opacity: 0.65,
      }}
    >
      {note}
    </div>
  </AbsoluteFill>
);
export const Card = ({
  children,
  bg = C.paper,
  style = {},
}: {
  children: React.ReactNode;
  bg?: string;
  style?: React.CSSProperties;
}) => (
  <div
    style={{
      background: bg,
      color: "black",
      border: "4px solid black",
      borderRadius: 32,
      padding: 32,
      ...style,
    }}
  >
    {children}
  </div>
);
