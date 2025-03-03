import Grid from "@/components/Grid";
import { Analytics } from "@vercel/analytics/react";
import Head from "next/head";
import Image from "next/image";
import Link from "next/link";
import styles from "./styles.module.css";

// TODO: Import these as inline SVGs to allow them to colour correctly based on light/dark mode
import Logo from "../../public/logo.svg";
// import Menu from "../../public/menu.svg";

export const Layout = ({ children }: any) => {
  return (
    <>
      <Head>
        <link rel="icon" href="/favicon.svg" type="image/svg+xml" sizes="any" />
      </Head>
      <header className={styles.header}>
        <Grid>
          <Link className={styles.homeLink} href="/">
            <Image src={Logo} width={300} height={300} alt="Home" />
          </Link>
          {/* <Link className={styles.navLink} href="/">
            <Image src={Menu} width={300} height={300} alt="Nav" />
          </Link> */}
        </Grid>
      </header>
      <main>
        {children}
        <Analytics />
      </main>
      <footer className={styles.footer}>
        <Grid>
          <ul className={styles.footerLinks}>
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
            <li>
              <a
                href="https://bsky.app/profile/mattcrouch.net"
                rel="noreferrer"
              >
                Bluesky
              </a>
            </li>
          </ul>
        </Grid>
      </footer>
    </>
  );
};

export default Layout;
