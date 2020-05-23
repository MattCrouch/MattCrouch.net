import React from "react";
import { Link } from "gatsby";

import CodePenFeed from "../../components/CodePenFeed";
import Header from "../../components/Header";
import Layout from "../../components/Layout";

const IndexPage = () => (
  <Layout>
    <Header />
    <CodePenFeed />
    <Link to="/page-2/">Go to page 2</Link>
  </Layout>
);

export default IndexPage;
