import { createGlobalStyle } from "styled-components";
import { normalize } from "styled-normalize";

export const GlobalStyle = createGlobalStyle`
  ${normalize};

  html {
    font-size: 22px;
  }

  body {
    /* TODO: Add proper font */
    font-family: sans-serif;
    line-height: 1.5;
  }

  h1, h2, h3 {
    /* TODO: Import font */
    font-family: "Gilroy ExtraBold", sans-serif;
  }
`;

export default GlobalStyle;
