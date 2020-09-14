import React from "react";
import { ThemeProvider as SCThemeProvider } from "styled-components";

// TODO: Another pass on these colours for accessibility
const theme = {
  colors: {
    background: "#FDFFFC",
    // foreground: "#161925",
    foreground: "#11131C",
    // highlight: "#F96E46",
    highlight: "#F96339",
    highlightHover: "#c63006",
  },
};

export const ThemeProvider = ({ children }) => (
  <SCThemeProvider theme={theme}>{children}</SCThemeProvider>
);

export default ThemeProvider;
