import "normalize.css";
import "prismjs/themes/prism.css";
import "@/styles/globals.css";
import type { AppProps } from "next/app";
import { DM_Sans, League_Spartan } from "next/font/google";

const bodyFont = DM_Sans({ subsets: ["latin"], weight: ["400", "500"] });
const headingFont = League_Spartan({ subsets: ["latin"] });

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
