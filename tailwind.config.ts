import type { Config } from "tailwindcss";

// Every colour is a variable set per look in globals.css, so components never
// need to know whether they are drawn as Campus or Orbit.
const token = (name: string) => `var(--${name})`;

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ground: token("ground"),
        panel: token("panel"),
        raised: token("raised"),
        ink: token("ink"),
        muted: token("muted"),
        line: token("line"),
        edge: token("edge"),
        hue: token("hue"),
        tint: token("tint"),
        "on-tint": token("on-tint"),
        accent: token("accent"),
        "accent-ink": token("accent-ink"),
        soft: token("soft"),
        "soft-ink": token("soft-ink"),
        pick: token("pick"),
        "pick-ink": token("pick-ink"),
        danger: token("danger"),
        "danger-ink": token("danger-ink"),
      },
      fontFamily: { display: token("display"), sans: token("body") },
      borderRadius: {
        panel: token("panel-radius"),
        control: token("control-radius"),
        field: "8px",
      },
    },
  },
  plugins: [],
};
export default config;
