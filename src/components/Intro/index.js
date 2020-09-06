import React from "react";
import styled from "styled-components";

const Container = styled.section`
  align-items: center;
  justify-content: center;
  display: flex;
  padding: 5rem 0;
`;

const Intro = () => {
  return <Container>This is an intro. Some intro text will go here.</Container>;
};

export default Intro;
