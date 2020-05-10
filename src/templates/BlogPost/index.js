import React from "react";
import { graphql } from "gatsby";
import Img from "gatsby-image";

import Layout from "../../components/Layout";
import SEO from "../../components/SEO";

const BlogPost = ({ data }) => {
  const { markdownRemark: post } = data;

  let featuredImgFluid = post.frontmatter.featuredImage
    ? post.frontmatter.featuredImage.childImageSharp.fluid
    : undefined;

  return (
    <Layout>
      <div className="blog-post-container">
        <SEO title={post.frontmatter.title} />
        <div className="blog-post">
          <h1>{post.frontmatter.title}</h1>
          {featuredImgFluid && <Img fluid={featuredImgFluid} />}
          <div
            className="blog-post-content"
            dangerouslySetInnerHTML={{ __html: post.html }}
          />
        </div>
      </div>
    </Layout>
  );
};

export const pageQuery = graphql`
  query BlogPostByPath($path: String!) {
    markdownRemark(fields: { path: { eq: $path } }) {
      html
      frontmatter {
        date(formatString: "MMMM DD, YYYY")
        title
        featuredImage {
          childImageSharp {
            fluid(maxWidth: 800) {
              ...GatsbyImageSharpFluid
            }
          }
        }
      }
    }
  }
`;

export default BlogPost;
