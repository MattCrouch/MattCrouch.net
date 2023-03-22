import { getAllPostPaths, getPostData } from "../../../../utils/posts";

export const BlogPost = ({ postData }: any) => {
  return <div>{postData.meta.title}</div>;
};

export const getStaticPaths = async () => {
  const paths = getAllPostPaths();

  return {
    paths,
    fallback: false,
  };
};

export const getStaticProps = async ({ params }: any) => {
  const postData = getPostData(params.year, params.month, params.slug);

  return {
    props: {
      postData,
    },
  };
};

export default BlogPost;
