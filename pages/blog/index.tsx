import BlogPaginationPage from "@/components/BlogPaginationPage";
import Layout from "@/components/Layout/Layout";
import { getPaginatedPostData, getTotalPageCount } from "@/utils/posts";

export const BlogIndex = ({ posts, totalPageCount }: any) => {
  return (
    <Layout>
      <BlogPaginationPage
        pageNumber={1}
        posts={posts}
        totalPageCount={totalPageCount}
      />
    </Layout>
  );
};

export const getStaticProps = async () => {
  const posts = await getPaginatedPostData(1);
  const totalPageCount = await getTotalPageCount();

  return {
    props: {
      posts,
      totalPageCount,
    },
  };
};

export default BlogIndex;
