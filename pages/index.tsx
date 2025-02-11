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
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" sizes="any" />
      </Head>

      <main className={styles.main}>
        <div className={styles.screen}>
          <div className={styles.top}>
            The <span className={styles.blue}>quick</span>{" "}
            <span className={styles.green}>brown</span>{" "}
            <span className={styles.red}>fox</span>{" "}
            <span className={styles.yellow}>jumps</span> overthelazydog
          </div>
        </div>
      </main>
    </>
  );
};

export default Home;
