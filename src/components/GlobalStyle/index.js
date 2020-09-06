import { createGlobalStyle } from "styled-components";
import { normalize } from "styled-normalize";

export const GlobalStyle = createGlobalStyle`
  ${normalize};

  * {
    box-sizing: border-box;
  }

  html {
    background: ${(props) => props.theme.colors.background};
    font-size: 18px;
  }

  body {
    color: ${(props) => props.theme.colors.foreground};
    font-family: "Inter", sans-serif;
    line-height: 1.5;
  }

  h1, h2, h3 {
    font-weight: 800;
  }
`;

export default GlobalStyle;
