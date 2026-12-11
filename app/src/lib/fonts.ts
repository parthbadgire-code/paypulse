import { Gabarito, Onest } from "next/font/google";

/** Display face: headlines, the wordmark and large amounts. */
export const gabarito = Gabarito({
  subsets: ["latin"],
  variable: "--font-gabarito",
});

/** Text face: messages, labels and controls. */
export const onest = Onest({
  subsets: ["latin"],
  variable: "--font-onest",
});
