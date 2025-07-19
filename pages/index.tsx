import DateOutput from "@/components/DateOutput";
import PageCounter from "@/components/PageCounter";
import styles from "@/styles/Home.module.css";
import { getSocials } from "@/utils/socials";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/next";
import type { GetStaticProps } from "next";
import localFont from "next/font/local";
import Head from "next/head";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

const modeSeven = localFont({ src: "./modeseven.ttf" });

interface Props {
  socials: Awaited<ReturnType<typeof getSocials>>;
}

export const Home = ({ socials }: Props) => {
  const [isRunning, setIsRunning] = useState(false);

  const startIncrementing = () => {
    if (!isRunning) {
      setIsRunning(true);
    }
  };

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
              ME-FAX{" "}
              <PageCounter isRunning={isRunning} setIsRunning={setIsRunning} />{" "}
              <DateOutput />
            </div>
          </div>

          <header className={styles.header}>
            <Image
              alt="MDC Me-Fax"
              className={styles.headerImage}
              height="214"
              priority={true}
              src="/me-fax.svg"
              width="1718"
            />
          </header>

          <section className={styles.left}>
            {socials.blog && (
              <section>
                <div className={styles.feedHeading}>
                  <h3 className={styles.yellow}>News</h3>
                  <span aria-hidden="true">.............101</span>
                </div>

                {socials.blog.map((post) => (
                  <article className={styles.feedLink} key={post.path}>
                    <Link
                      className={styles.blue}
                      href={post.path}
                      onClick={startIncrementing}
                    >
                      {post.title}
                    </Link>
                  </article>
                ))}
              </section>
            )}

            {socials.github && (
              <section>
                <div className={styles.feedHeading}>
                  <h3 className={styles.yellow}>Business</h3>
                  <span aria-hidden="true">.........120</span>
                </div>

                <article className={styles.feedLink}>
                  <a
                    className={styles.blue}
                    href={socials.github.path}
                    onClick={startIncrementing}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {socials.github.title}
                  </a>
                </article>
              </section>
            )}

            {socials.strava && (
              <section>
                <div className={styles.feedHeading}>
                  <h3 className={styles.yellow}>Sport</h3>
                  <span aria-hidden="true">............140</span>
                </div>

                <article className={styles.feedLink}>
                  <a
                    className={styles.blue}
                    href={socials.strava.path}
                    onClick={startIncrementing}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {socials.strava.title}
                  </a>
                </article>
              </section>
            )}

            {socials.lastfm && (
              <section>
                <div className={styles.feedHeading}>
                  <h3 className={styles.yellow}>Music</h3>
                  <span aria-hidden="true">............170</span>
                </div>

                <article className={styles.feedLink}>
                  <a
                    className={styles.blue}
                    href={socials.lastfm.path}
                    onClick={startIncrementing}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {socials.lastfm.title}
                  </a>
                </article>
              </section>
            )}
          </section>

          <section className={styles.right}>
            <h2 className={styles.subheading}>Front end developer</h2>
            <div className={styles.caption}>
              &nbsp;Building the web
              <br />
              &nbsp;&nbsp;
              <span className={styles.blink}>block by block</span>
            </div>

            <div className={styles.headshot}>
              <Image
                alt="Image of Matt"
                className={styles.headshotImage}
                height="496"
                priority={true}
                src="/ceefax-matt.svg"
                width="487"
              />
            </div>
          </section>

          <nav className={styles.bottom}>
            <Link
              className={`${[styles.bottom1, styles.red].join(" ")}`}
              href="/blog"
              onClick={startIncrementing}
            >
              Blog
            </Link>
            <Link
              className={`${[styles.bottom2, styles.green].join(" ")}`}
              href="/MattCrouchCV.pdf"
              onClick={startIncrementing}
            >
              CV
            </Link>
            <a
              className={`${[styles.bottom3, styles.yellow].join(" ")}`}
              href="http://uk.linkedin.com/in/mattcrouchuk"
              onClick={startIncrementing}
              rel="noopener noreferrer"
            >
              LinkedIn
            </a>
            <a
              className={`${[styles.bottom4, styles.blue].join(" ")}`}
              href="https://github.com/MattCrouch"
              onClick={startIncrementing}
              rel="noopener noreferrer"
            >
              GitHub
            </a>
          </nav>
        </div>
      </main>
      <Analytics />
      <SpeedInsights />
    </>
  );
};

export const getStaticProps: GetStaticProps<Props> = async () => {
  const socials = await getSocials();

  return { props: { socials }, revalidate: 600 };
};

export default Home;
