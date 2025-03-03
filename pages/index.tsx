import styles from "@/styles/Home.module.css";
import { Analytics } from "@vercel/analytics/react";
import { Inter } from "next/font/google";
import Head from "next/head";
import Link from "next/link";

const inter = Inter({ subsets: ["latin"] });

export const Home = () => {
  return (
    <>
      <Head>
        <title>Matt Crouch - Front End</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" sizes="any" />
      </Head>

      <main className={styles.main}>
        <div className={styles.content}>
          <h1 className={styles.heading}>Matt Crouch</h1>

          <p>
            Hey 👋 I’m busy porting my site at the moment, but here’s some
            interesting places to visit in the mean time.
          </p>

          <ul>
            <li>
              <Link href="/blog">Blog</Link>
            </li>
            <li>
              <Link href="/MattCrouchCV.pdf">CV</Link>
            </li>
            <li>
              <a href="http://uk.linkedin.com/in/mattcrouchuk" rel="noreferrer">
                LinkedIn
              </a>
            </li>
            <li>
              <a href="https://github.com/MattCrouch" rel="noreferrer">
                GitHub
              </a>
            </li>
            <li>
              <a
                href="https://bsky.app/profile/mattcrouch.net"
                rel="noreferrer"
              >
                Bluesky
              </a>
            </li>
          </ul>
        </div>
      </main>
      <Analytics />
    </>
  );
};

export default Home;
