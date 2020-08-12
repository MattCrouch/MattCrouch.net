import { createGlobalStyle } from "styled-components";
import { normalize } from "styled-normalize";

import GilroyExtraBold from "../../fonts/gilroy-extrabold.otf";

export const GlobalStyle = createGlobalStyle`
  ${normalize};

  @font-face {
    font-family: "Gilroy Extrabold";
    font-style: normal;
    font-weight: normal;
    src: local("Gilroy Extra Bold"), local("Gilroy Extrabold"), url(${GilroyExtraBold}) format("ttf");
  }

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
    font-family: "Gilroy Extrabold", sans-serif;
    font-weight: normal;
  }
`;

export default GlobalStyle;
