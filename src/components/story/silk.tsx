import { useId } from "react";

// The two edges cross at each half turn, exposing the darker reverse of the silk.
export function Silk() {
  const id = useId().replaceAll(":", "");
  const thread = "M-50 28 C115 60 193 277 411 245 S726 214 897 256 S1260 293 1500 69";
  return (
    <svg className="hp-silk" aria-hidden="true" viewBox="0 0 1440 360" preserveAspectRatio="none">
      <defs>
        <linearGradient id={id}>
          {[
            "#50300c",
            "#bc852b",
            "#ffe6a2",
            "#a16b1a",
            "#684111",
            "#eec06a",
            "#fff0b8",
            "#aa751b",
            "#5d390b",
            "#bc8c37",
            "#ffe6a6",
            "#875015",
            "#f8c760",
          ].map((color, i) => (
            <stop key={i} offset={i / 12} stopColor={color} />
          ))}
        </linearGradient>
        <linearGradient id={id + "gloss"} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#fff7c2" stopOpacity=".75" />
          <stop offset=".6" stopColor="#e2a527" stopOpacity="0" />
          <stop offset="1" stopColor="#502600" stopOpacity=".5" />
        </linearGradient>
        <path id={id + "body"} d={thread + " C1280 211 1116 326 897 256 S611 242 411 245 S80 105 -50 117Z"} />
      </defs>
      <use href={"#" + id + "body"} fill={"url(#" + id + ")"} />
      <use href={"#" + id + "body"} fill={"url(#" + id + "gloss)"} />
      <path d={thread} fill="none" stroke="#ffe8a8" strokeWidth="1.3" />
      <path d={thread} className="hp-glint" fill="none" stroke="#fffadc" strokeWidth="2.6" pathLength={100} />
      <path d="M-10 158 Q165 310 400 258 T900 265 T1470 95" stroke="#edca7b" opacity=".67" fill="none" />
    </svg>
  );
}
