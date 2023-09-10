import Link from "next/link";
import styles from "./styles.module.css";
import Grid from "@/components/Grid";

export const Layout = ({ children }: any) => {
  return (
    <>
      <header className={styles.header}>
        <Grid>
          <Link href="/">Home</Link>
        </Grid>
      </header>
      <main>{children}</main>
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
          </ul>
        </Grid>
      </footer>
    </>
  );
};

export default Layout;
