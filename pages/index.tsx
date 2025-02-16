import DateOutput from "@/components/DateOutput";
import styles from "@/styles/Home.module.css";
import localFont from "next/font/local";
import Head from "next/head";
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
            <div className={styles.topPage}>P123</div>
            <div className={styles.topTime}>
              MEEFAX 123 <DateOutput />
            </div>
          </div>

          <header className={styles.header}>{/* TODO: Header */}</header>

          <section className={styles.left}>{/* TODO: News updates */}</section>

          <section className={styles.right}>
            <h2 className={styles.subheading}>Front end developer</h2>
            Building the web
            <br />
            block by block
          </section>

          <nav className={styles.bottom}>
            <Link
              className={`${[styles.bottom1, styles.red].join(" ")}`}
              href="/blog"
            >
              Blog
            </Link>
            <Link
              className={`${[styles.bottom2, styles.green].join(" ")}`}
              href="/MattCrouchCV.pdf"
            >
              CV
            </Link>
            <a
              className={`${[styles.bottom3, styles.yellow].join(" ")}`}
              href="http://uk.linkedin.com/in/mattcrouchuk"
              rel="noopener noreferrer"
            >
              LinkedIn
            </a>
            <a
              className={`${[styles.bottom4, styles.blue].join(" ")}`}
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
