import React from "react";
import PropTypes from "prop-types";
import { Helmet } from "react-helmet";

import GlobalStyle from "../../components/GlobalStyle";
import Navigation from "../../components/Navigation";
import ThemeProvider from "../../components/ThemeProvider";

const Layout = ({ children }) => {
  return (
    <ThemeProvider>
      <GlobalStyle />
      <Helmet>
        <link
          href="https://fonts.googleapis.com/css2?family=Raleway:wght@700&display=swap"
          rel="stylesheet"
        />
      </Helmet>
      <Navigation />
      <main>{children}</main>
    </ThemeProvider>
  );
};

Layout.propTypes = {
  children: PropTypes.node.isRequired,
};

export default Layout;
