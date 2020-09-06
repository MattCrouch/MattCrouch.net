import React from "react";
// import { Link } from "gatsby";

// import CodePenFeed from "../../components/CodePenFeed";
import Header from "../../components/Header";
import Intro from "../../components/Intro";
import Link from "../../components/Link";
import Project from "../../components/Project";
import Layout from "../../components/Layout";
import SEO from "../../components/SEO";

const IndexPage = () => (
  <Layout>
    <SEO />
    <Header />

    <Intro />

    <div>
      <Project title="Vidsy">
        <p>
          Lorem ipsum dolor sit amet, consectetur adipiscing elit. Duis
          ultricies gravida feugiat. Nunc sem risus, maximus eget tempor at,
          bibendum interdum justo. Nam a enim quam. In ipsum mauris, feugiat a
          erat cursus, consectetur sagittis tellus. Vestibulum eros massa,
          pharetra ut ullamcorper vitae, dapibus non quam.
        </p>

        <Link href="https://www.vidsy.co" target="_blank" rel="noreferrer">
          Visit site
        </Link>
      </Project>

      <Project title="Cinolla">
        <p>
          Lorem ipsum dolor sit amet, consectetur adipiscing elit. Duis
          ultricies gravida feugiat. Nunc sem risus, maximus eget tempor at,
          bibendum interdum justo. Nam a enim quam. In ipsum mauris, feugiat a
          erat cursus, consectetur sagittis tellus. Vestibulum eros massa,
          pharetra ut ullamcorper vitae, dapibus non quam.
        </p>

        <Link href="https://www.cinolla.com" target="_blank" rel="noreferrer">
          Visit site
        </Link>
      </Project>
    </div>

    {/* <CodePenFeed /> */}
    {/* <Link to="/page-2/">Go to page 2</Link> */}
  </Layout>
);

export default IndexPage;
