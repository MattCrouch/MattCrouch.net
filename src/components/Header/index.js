import React from "react";
import { useStaticQuery, graphql } from "gatsby";
import Image from "gatsby-image";
import styled from "styled-components";

const Container = styled.header`
  display: flex;
  height: 100vh;
`;

const LeftSide = styled.div`
  background: ${(props) => props.theme.colors.background};
  color: #ffffff;
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: center;
`;

const RightSide = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: flex-end;

  > * {
    /* Image */
    flex: 1;
    filter: grayscale(1);
  }
`;

const Centralised = styled.div`
  margin: 0 3vw 0 3vw;
`;

const Headline = styled.h1`
  font-size: 8vw;
  line-height: 1;
  margin: 0;
  margin-bottom: 1rem;

  ::after {
    content: "";
  }
`;

const Subtitle = styled.h2`
  font-weight: normal;
  font-size: 2vw;
  line-height: 1;
  margin: 0;
`;

const Header = () => {
  const data = useStaticQuery(graphql`
    query {
      placeholderImage: file(relativePath: { eq: "header-headshot.png" }) {
        childImageSharp {
          fluid(maxWidth: 300) {
            ...GatsbyImageSharpFluid_tracedSVG
          }
        }
      }
    }
  `);

  return (
    <Container>
      <LeftSide>
        <Centralised>
          <Headline>Front-end Developer</Headline>
          <Subtitle>
            Hi, I'm Matt Crouch{" "}
            <span role="img" aria-label="Hello!">
              👋🏻
            </span>
          </Subtitle>
        </Centralised>
      </LeftSide>
      <RightSide>
        <Image fluid={data.placeholderImage.childImageSharp.fluid} />
      </RightSide>
    </Container>
  );
};

export default Header;
