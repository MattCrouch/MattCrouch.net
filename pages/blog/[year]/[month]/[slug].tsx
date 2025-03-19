import Grid from "@/components/Grid/Grid";
import Layout from "@/components/Layout/Layout";
import Tags from "@/components/Tags/Tags";
import styles from "@/styles/BlogPost.module.css";
import { getAllPostPaths, getPostData } from "@/utils/posts";
import Head from "next/head";

export const BlogPost = ({ postData }: any) => {
  console.log(postData.meta.summary);
  return (
    <>
      <Head>
        <title>{`${postData.meta.title} | Matt Crouch's Blog`}</title>
        <meta name="description" content={postData.meta.summary} key="desc" />
        <meta property="og:title" content={postData.meta.title} />
        <meta property="og:description" content={postData.meta.summary} />
        <meta
          property="og:image"
          content={`https://${process.env.NEXT_PUBLIC_VERCEL_URL}${postData.meta.featuredImage}`}
        />
        <meta property="og:site_name" content="Matt Crouch" />
        <meta
          property="og:url"
          content={`https://${process.env.NEXT_PUBLIC_VERCEL_URL}${postData.meta.path}`}
        />
        <meta property="twitter:card" content="summary_large_image" />
      </Head>

      <Layout>
        <article>
          <section className={styles.header}>
            <div className={styles.title}>
              <h1>{postData.meta.title}</h1>
              <Tags tags={postData.meta.tags} />
            </div>
          </section>

          <Grid
            className={styles.content}
            dangerouslySetInnerHTML={{ __html: postData.content }}
          />
        </article>
      </Layout>
    </>
  );
};

export const getStaticPaths = async () => {
  const paths = await getAllPostPaths();

  return {
    paths,
    fallback: false,
  };
};

export const getStaticProps = async ({ params }: any) => {
  const postData = await getPostData(params.year, params.month, params.slug);

  return {
    props: {
      postData,
    },
  };
};

export default BlogPost;
