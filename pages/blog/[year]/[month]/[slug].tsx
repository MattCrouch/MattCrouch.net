import Head from "next/head";
import { getAllPostPaths, getPostData } from "../../../../utils/posts";
import styles from "./styles.module.css";

export const BlogPost = ({ postData }: any) => {
  return (
    <>
      <Head>
        <title>{postData.meta.title}</title>
      </Head>
      <main className={styles.main}>
        <h1 className={styles.title}>{postData.meta.title}</h1>
        <div dangerouslySetInnerHTML={{ __html: postData.content }} />
      </main>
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
