import { createGlobalStyle } from "styled-components";
import { normalize } from "styled-normalize";

import Gilroy from "./gilroy-extrabold.otf";

export const GlobalStyle = createGlobalStyle`
  ${normalize};

  @font-face {
    font-family: "Gilroy Extrabold";
    src: url(${Gilroy}) format("opentype");
  } 

  html {
    font-size: 22px;
  }

  body {
    /* TODO: Add proper font */
    font-family: sans-serif;
    line-height: 1.5;
  }

  h1, h2, h3 {
    font-family: "Gilroy ExtraBold", sans-serif;
  }
`;

export default GlobalStyle;
