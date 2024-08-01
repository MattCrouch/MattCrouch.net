import Head from "next/head";
import { Inter } from "next/font/google";
import styles from "@/styles/Home.module.css";
import Link from "next/link";

const inter = Inter({ subsets: ["latin"] });

export const Home = () => {
  return (
    <>
      <Head>
        <title>Matt Crouch - Front End</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
        <link rel="icon" href="/favicon.ico" />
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
              <a
                href="http://uk.linkedin.com/in/mattcrouchuk"
                rel="noopener noreferrer"
              >
                LinkedIn
              </a>
            </li>
            <li>
              <a href="https://github.com/MattCrouch" rel="noopener noreferrer">
                GitHub
              </a>
            </li>
          </ul>
        </div>
      </main>
    </>
  );
};

export default Home;
