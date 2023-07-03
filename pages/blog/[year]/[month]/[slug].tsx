import Head from "next/head";
import { getAllPostPaths, getPostData } from "../../../../utils/posts";
import styles from "./styles.module.css";
import Tags from "@/components/Tags/Tags";

export const BlogPost = ({ postData }: any) => {
  return (
    <>
      <Head>
        <title>{postData.meta.title}</title>
      </Head>
      <main>
        <article>
          <section className={styles.header}>
            <div className={styles.image}></div>
            <div className={styles.title}>
              <h1>{postData.meta.title}</h1>
              <Tags tags={postData.meta.tags} />
            </div>
          </section>

          {/* <div className={styles.wrapper}> */}
          <div
            className={styles.content}
            dangerouslySetInnerHTML={{ __html: postData.content }}
          />
          {/* </div> */}
        </article>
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
