import React from "react";
import styled from "styled-components";

const Container = styled.section`
  display: flex;
  margin: 0 auto;
  max-width: 80rem;

  &:nth-child(even) {
    flex-direction: row-reverse;
  }
`;

const Logo = styled.div`
  flex: 1;
  background: ${(props) => props.theme.colors.foreground};
`;

const Description = styled.div`
  flex: 1;
  margin: 5rem;
`;

const Title = styled.h2`
  font-size: 3rem;
  margin: 0;
`;

const Header = ({ children, title }) => {
  return (
    <Container>
      <Logo />

      <Description>
        <Title>{title}</Title>

        {children}
      </Description>
    </Container>
  );
};

export default Header;
