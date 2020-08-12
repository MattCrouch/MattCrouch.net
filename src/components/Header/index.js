import React from "react";
import styled from "styled-components";

const Container = styled.header`
  align-items: center;
  background: ${(props) => props.theme.colors.background};
  display: flex;
  height: 100vh;
  justify-content: center;
`;

const Headline = styled.h1`
  color: ${(props) => props.theme.colors.foreground};
  font-size: 12vw;
  line-height: 1;
  margin: 0;
`;

const Header = () => {
  return (
    <Container>
      <Headline>Matt.</Headline>
    </Container>
  );
};

export default Header;
