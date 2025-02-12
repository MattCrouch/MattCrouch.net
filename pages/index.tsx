import Head from "next/head";
import localFont from "next/font/local";
import styles from "@/styles/Home.module.css";
import Link from "next/link";

const modeSeven = localFont({ src: "./modeseven.ttf" });

export const Home = () => {
  return (
    <>
      <Head>
        <title>Matt Crouch - Front End</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" sizes="any" />
      </Head>

      <main className={[styles.main, modeSeven.className].join(" ")}>
        <div className={styles.screen}>
          <div className={styles.top}>
            The <span className={styles.blue}>quick</span>{" "}
            <span className={styles.green}>brown</span>{" "}
            <span className={styles.red}>fox</span>{" "}
            <span className={styles.yellow}>jumps</span> overthelazydog
          </div>

          <nav className={styles.bottom}>
            <Link className={styles.bottom1} href="/blog">
              Blog
            </Link>
            <Link className={styles.bottom2} href="/MattCrouchCV.pdf">
              CV
            </Link>
            <a
              className={styles.bottom3}
              href="http://uk.linkedin.com/in/mattcrouchuk"
              rel="noopener noreferrer"
            >
              LinkedIn
            </a>
            <a
              className={styles.bottom4}
              href="https://github.com/MattCrouch"
              rel="noopener noreferrer"
            >
              GitHub
            </a>
          </nav>
        </div>
      </main>
    </>
  );
};

export default Home;
