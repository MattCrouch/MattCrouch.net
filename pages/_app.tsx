import "normalize.css";
import "@/styles/globals.css";
import type { AppProps } from "next/app";
import { DM_Sans, DM_Serif_Display } from "next/font/google";

const bodyFont = DM_Sans({ subsets: ["latin"], weight: "400" });
const headingFont = DM_Serif_Display({ subsets: ["latin"], weight: "400" });

export default function App({ Component, pageProps }: AppProps) {
  return (
    <>
      <style jsx global>{`
        html {
          font-family: ${bodyFont.style.fontFamily};
        }

        h1,
        h2,
        h3 {
          font-family: ${headingFont.style.fontFamily};
        }
      `}</style>
      <Component {...pageProps} />
    </>
  );
}
