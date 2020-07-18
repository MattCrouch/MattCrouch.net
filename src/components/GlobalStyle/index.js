import { createGlobalStyle } from "styled-components";
import { normalize } from "styled-normalize";

export const GlobalStyle = createGlobalStyle`
  ${normalize};

  * {
    box-sizing: border-box;
  }

  html {
    font-size: 18px;
  }

  body {
    /* TODO: Add proper font */
    font-family: sans-serif;
    line-height: 1.5;
  }

  h1, h2, h3 {
    font-family: "Raleway", sans-serif;
    font-weight: 700;
  }
`;

export default GlobalStyle;
