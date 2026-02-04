import TagPaginationPage from "@/components/TagPaginationPage";
import Layout from "@/components/Layout/Layout";
import {
  getTagFromSlug,
  getTagSlugMap,
  getPaginatedPostsByTag,
  getTagPageCount,
} from "@/utils/posts";

export const TagPage = ({ pageNumber, posts, tag, totalPageCount }: any) => {
  return (
    <Layout>
      <TagPaginationPage
        pageNumber={pageNumber}
        posts={posts}
        tag={tag}
        totalPageCount={totalPageCount}
      />
    </Layout>
  );
};

export const getStaticProps = async ({ params }: any) => {
  const pageNumber = parseInt(params.page, 10);
  const tag = await getTagFromSlug(params.tag);

  if (!tag) {
    return {
      notFound: true,
    };
  }

  if (pageNumber === 1) {
    return {
      redirect: {
        destination: `/blog/tag/${params.tag}`,
        permanent: false,
      },
    };
  }

  const totalPageCount = await getTagPageCount(tag);

  if (!totalPageCount || pageNumber > totalPageCount) {
    return {
      notFound: true,
    };
  }

  const posts = await getPaginatedPostsByTag(tag, pageNumber);

  return {
    props: {
      pageNumber,
      posts,
      tag,
      totalPageCount,
    },
  };
};

export const getStaticPaths = async () => {
  const tagMap = await getTagSlugMap();
  const paths = await Promise.all(
    Array.from(tagMap.entries()).map(async ([slug, tag]) => {
      const totalPageCount = await getTagPageCount(tag);

      if (totalPageCount <= 1) {
        return [];
      }

      return Array.from({ length: totalPageCount - 1 }).map(
        (_, i) => `/blog/tag/${slug}/page/${i + 2}`,
      );
    }),
  );

  return {
    fallback: false,
    paths: paths.flat(),
  };
};

export default TagPage;
