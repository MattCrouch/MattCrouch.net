import React from "react";
import { ThemeProvider as SCThemeProvider } from "styled-components";

const theme = {
  colors: {
    background: "#FDFFFC",
    foreground: "#161925",
    highlight: "#F96E46",
  },
};

export const ThemeProvider = ({ children }) => (
  <SCThemeProvider theme={theme}>{children}</SCThemeProvider>
);

export default ThemeProvider;
