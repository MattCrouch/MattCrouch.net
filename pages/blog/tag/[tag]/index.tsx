import TagPaginationPage from "@/components/TagPaginationPage";
import Layout from "@/components/Layout/Layout";
import {
  getTagFromSlug,
  getTagSlugMap,
  getPaginatedPostsByTag,
  getTagPageCount,
} from "@/utils/posts";

export const TagIndex = ({ posts, tag, totalPageCount }: any) => {
  return (
    <Layout>
      <TagPaginationPage
        pageNumber={1}
        posts={posts}
        tag={tag}
        totalPageCount={totalPageCount}
      />
    </Layout>
  );
};

export const getStaticProps = async ({ params }: any) => {
  const tag = await getTagFromSlug(params.tag);

  if (!tag) {
    return {
      notFound: true,
    };
  }
  const totalPageCount = await getTagPageCount(tag);

  if (!totalPageCount) {
    return {
      notFound: true,
    };
  }

  const posts = await getPaginatedPostsByTag(tag, 1);

  return {
    props: {
      posts,
      tag,
      totalPageCount,
    },
  };
};

export const getStaticPaths = async () => {
  const tagMap = await getTagSlugMap();

  return {
    fallback: false,
    paths: Array.from(tagMap.keys()).map((slug) => `/blog/tag/${slug}`),
  };
};

export default TagIndex;
