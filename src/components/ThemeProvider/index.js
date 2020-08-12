import React from "react";
import { ThemeProvider as SCThemeProvider } from "styled-components";

const theme = {
  colors: {
    background: "#FDCA40",
    foreground: "#F1EBBB",
    shadow: "#5C2A9D",
  },
};

export const ThemeProvider = ({ children }) => (
  <SCThemeProvider theme={theme}>{children}</SCThemeProvider>
);

export default ThemeProvider;
