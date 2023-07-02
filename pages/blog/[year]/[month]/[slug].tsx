import Head from "next/head";
import styles from "./styles.module.css";
import { getAllPostPaths, getPostData } from "../../../../utils/posts";

export const BlogPost = ({ postData }: any) => {
  return (
    <>
      <Head>
        <title>{postData.meta.title}</title>
      </Head>
      <div>
        <h1 className={styles.title}>{postData.meta.title}</h1>
        <div dangerouslySetInnerHTML={{ __html: postData.content }} />
      </div>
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
