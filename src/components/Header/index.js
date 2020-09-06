import React from "react";
import styled from "styled-components";

const Container = styled.header`
  align-items: center;
  background: ${(props) => props.theme.colors.foreground};
  display: flex;
  /* TODO: Convert things away from solely viewport units */
  height: 100vh;
  padding: 12vw 6vw;
  justify-content: center;
`;

const Headline = styled.h1`
  color: ${(props) => props.theme.colors.background};
  font-size: 8vw;
  line-height: 1;
  margin: 0;
  max-width: 80rem;
`;

const Highlight = styled.span`
  color: ${(props) => props.theme.colors.highlight};
`;

const Header = () => {
  return (
    <Container>
      <Headline>
        Let's add a <Highlight>mission statement</Highlight> here.
      </Headline>
    </Container>
  );
};

export default Header;
