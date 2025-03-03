import DateOutput from "@/components/DateOutput";
import styles from "@/styles/Home.module.css";
import { Analytics } from "@vercel/analytics/react";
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
            <div className={styles.topPage}>P100</div>
            <div className={styles.topTime}>
              MEEFAX 100 <DateOutput />
            </div>
          </div>

          <header className={styles.header}>{/* TODO: Header */}</header>

          <section className={styles.left}>
            {/* TODO: Make a live feed */}
            <section>
              <div className={styles.feedHeading}>
                <h3 className={styles.yellow}>News</h3>
                <span aria-hidden="true">.............101</span>
              </div>

              <article className={styles.feedLink}>
                <Link className={styles.blue} href="/blog/2025/01/ai-10k-coach">
                  Using AI as a 10K Training Coach
                </Link>
              </article>

              <article className={styles.feedLink}>
                <Link className={styles.blue} href="/blog/2024/11/ffconf-2024">
                  FFConf 2024
                </Link>
              </article>

              <article className={styles.feedLink}>
                <Link
                  className={styles.blue}
                  href="/blog/2024/05/clean-up-test-data-with-playwright-fixture"
                >
                  Clean up test data with a Playwright fixture
                </Link>
              </article>
            </section>

            <section>
              <div className={styles.feedHeading}>
                <h3 className={styles.yellow}>Business</h3>
                <span aria-hidden="true">.........120</span>
              </div>

              <article className={styles.feedLink}>
                <a className={styles.blue} href="https://github.com/MattCrouch">
                  Pushed to a private repository
                </a>
              </article>
            </section>

            <section>
              <div className={styles.feedHeading}>
                <h3 className={styles.yellow}>Sport</h3>
                <span aria-hidden="true">............140</span>
              </div>

              <article className={styles.feedLink}>
                <a
                  className={styles.blue}
                  href="https://www.strava.com/activities/13642259558"
                >
                  Ran 10.85km on Sunday
                </a>
              </article>
            </section>

            <section>
              <div className={styles.feedHeading}>
                <h3 className={styles.yellow}>Music</h3>
                <span aria-hidden="true">............170</span>
              </div>

              <article className={styles.feedLink}>
                <a
                  className={styles.blue}
                  href="https://www.last.fm/user/stupler/library"
                >
                  Played Drop Dead Cynical by Amaranthe
                </a>
              </article>
            </section>
          </section>

          <section className={styles.right}>
            <h2 className={styles.subheading}>Front end developer</h2>
            Building the web
            <br />
            <span className={styles.blink}>block by block</span>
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
      <Analytics />
    </>
  );
};

export default Home;
