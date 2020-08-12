import React from "react";
import { graphql } from "gatsby";
import Img from "gatsby-image";
import styled from "styled-components";

import Grid from "../../components/Grid";
import Layout from "../../components/Layout";
import SEO from "../../components/SEO";

export const Header = styled.header`
  grid-column: 2 / span 10;

  @media screen and (max-width: 960px) {
    grid-column: 1 / span 12;
  }
`;

export const Heading = styled.h1`
  font-size: 6.5rem;
  line-height: 1.05;
  font-weight: normal;

  @media screen and (max-width: 720px) {
    font-size: 1.75rem;
  }
`;

export const MainImage = styled.div`
  grid-column: 2 / span 10;

  @media screen and (max-width: 960px) {
    grid-column: 1 / span 12;
  }
`;

export const Content = styled.div`
  grid-column: 3 / span 8;
  line-height: 1.8;

  @media screen and (max-width: 960px) {
    grid-column: 2 / span 10;
  }
`;

export const BlogPost = ({ data }) => {
  const { markdownRemark: post } = data;

  let featuredImgFluid = post.frontmatter.featuredImage
    ? post.frontmatter.featuredImage.childImageSharp.fluid
    : undefined;

  return (
    <Layout>
      <SEO title={post.frontmatter.title} />
      <article>
        <Grid>
          <Header>
            <Heading>{post.frontmatter.title}</Heading>
          </Header>

          {featuredImgFluid && (
            <MainImage>
              <Img fluid={featuredImgFluid} />
            </MainImage>
          )}

          <Content dangerouslySetInnerHTML={{ __html: post.html }} />
        </Grid>
      </article>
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
