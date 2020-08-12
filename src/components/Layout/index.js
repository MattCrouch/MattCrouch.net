import React from "react";
import PropTypes from "prop-types";

import GlobalStyle from "../../components/GlobalStyle";
import Navigation from "../../components/Navigation";
import ThemeProvider from "../../components/ThemeProvider";

const Layout = ({ children }) => {
  return (
    <ThemeProvider>
      <GlobalStyle />
      <Navigation />
      <main>{children}</main>
    </ThemeProvider>
  );
};

Layout.propTypes = {
  children: PropTypes.node.isRequired,
};

export default Layout;
