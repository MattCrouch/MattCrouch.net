import BlogPaginationPage from "@/components/BlogPaginationPage";
import Layout from "@/components/Layout/Layout";
import { getPaginatedPostData, getTotalPageCount } from "@/utils/posts";

export const BlogPage = ({ pageNumber, posts, totalPageCount }: any) => {
  return (
    <Layout>
      <BlogPaginationPage
        pageNumber={pageNumber}
        posts={posts}
        totalPageCount={totalPageCount}
      />
    </Layout>
  );
};

export const getStaticProps = async ({ params }: any) => {
  const pageNumber = parseInt(params.page, 10);

  // Redirect the first page to `/blog` to avoid duplicated content
  if (pageNumber === 1) {
    return {
      redirect: {
        destination: "/blog",
        permanent: false,
      },
    };
  }

  const posts = await getPaginatedPostData(pageNumber);
  const totalPageCount = await getTotalPageCount();

  return {
    props: {
      pageNumber,
      posts,
      totalPageCount,
    },
  };
};

export const getStaticPaths = async () => {
  // Calculate how many pages we have in this blog
  const totalPageCount = await getTotalPageCount();

  return {
    fallback: false,
    // Render paths 2 to total page count
    paths: Array.from({ length: totalPageCount - 1 }).map(
      (_, i) => `/blog/page/${i + 1}`,
    ),
  };
};

export default BlogPage;
