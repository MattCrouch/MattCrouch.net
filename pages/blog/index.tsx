import Link from "next/link";
import { getSortedPostsData } from "../../utils/posts";

export const Index = ({ allPostsData }: any) => {
  return (
    <div>
      {allPostsData.map((post: any) => (
        <section key={post.path}>
          <h2>
            <Link href={post.path}>{post.title}</Link>
          </h2>
          <div>{post.date}</div>
          <div>{post.summary}</div>
        </section>
      ))}
    </div>
  );
};

export const getStaticProps = async () => {
  const allPostsData = await getSortedPostsData();

  return {
    props: {
      allPostsData,
    },
  };
};

export default Index;
