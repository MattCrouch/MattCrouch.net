import { getAllPostPaths, getPostData } from "../../../../utils/posts";
import Head from "next/head";

export const BlogPost = ({ postData }: any) => {
  return (
    <>
      <Head>
        <title>{postData.meta.title}</title>
      </Head>
      <div>
        {postData.meta.title}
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
