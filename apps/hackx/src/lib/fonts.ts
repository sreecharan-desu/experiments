import { Instrument_Serif, Noto_Sans_Telugu } from "next/font/google";

export const instrumentSerif = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
});

export const notoTelugu = Noto_Sans_Telugu({
  weight: "400",
  subsets: ["telugu"],
  display: "swap",
});
