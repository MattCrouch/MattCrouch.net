import React from "react";
import { Link } from "gatsby";

import CodePenFeed from "../../components/CodePenFeed";
import Layout from "../../components/Layout";
// import Image from "../../components/Image";
import SEO from "../../components/SEO";

const IndexPage = () => (
  <Layout>
    <SEO title="Home" />
    <h1>Hi people</h1>
    <p>Welcome to your new Gatsby site.</p>
    <p>Now go build something great.</p>
    <div style={{ maxWidth: `300px`, marginBottom: `1.45rem` }}>
      {/* TODO: Find out why <Image> is failing */}
      {/* <Image /> */}
      <CodePenFeed />
    </div>
    <Link to="/page-2/">Go to page 2</Link>
  </Layout>
);

export default IndexPage;
