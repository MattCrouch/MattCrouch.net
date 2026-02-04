import Grid from "@/components/Grid";
import Head from "next/head";
import Link from "next/link";
import { slugifyTag } from "@/utils/tags";
import styles from "./styles.module.css";

export const TagPaginationPage = ({
  pageNumber,
  posts,
  tag,
  totalPageCount,
}: any) => {
  const basePath = `/blog/tag/${slugifyTag(tag)}`;

  return (
    <>
      <Head>
        <title>
          {`Tag: ${tag} — Page ${pageNumber} of ${totalPageCount} | Matt Crouch's Blog`}
        </title>
      </Head>

      <Grid>
        <h1 className={styles.heading}>{`Tag: ${tag}`}</h1>

        {posts.map((post: any) => (
          <section className={styles.blogPost} key={post.path}>
            <Link href={post.path}>
              <h2 className={styles.title}>{post.title}</h2>

              <time date-time={post.date}>
                {new Date(post.date).toLocaleDateString("en-GB", {
                  dateStyle: "long",
                })}
              </time>
            </Link>
          </section>
        ))}
        <nav className={styles.pagination}>
          {pageNumber > 1 && (
            <Link
              className={styles.prev}
              href={
                pageNumber === 2
                  ? basePath
                  : `${basePath}/page/${pageNumber - 1}`
              }
            >
              Previous
            </Link>
          )}
          {pageNumber < totalPageCount && (
            <Link
              className={styles.next}
              href={`${basePath}/page/${pageNumber + 1}`}
            >
              Next
            </Link>
          )}
        </nav>
      </Grid>
    </>
  );
};

export default TagPaginationPage;
