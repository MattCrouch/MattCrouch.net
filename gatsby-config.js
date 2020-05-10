module.exports = {
  siteMetadata: {
    title: "Matt Crouch - Front-end Developer",
    description: "Front-end portfolio for Matt Crouch",
    author: "@mattcrouchuk",
  },
  plugins: [
    "gatsby-plugin-react-helmet",
    "gatsby-plugin-styled-components",
    {
      resolve: "gatsby-source-filesystem",
      options: {
        path: `${__dirname}/src/blog`,
        name: "blog",
      },
    },
    {
      resolve: "gatsby-source-filesystem",
      options: {
        name: "images",
        path: `${__dirname}/src/images`,
      },
    },
    {
      resolve: "gatsby-transformer-remark",
      options: {
        plugins: [
          // Put blog images in a lazy-loading container
          {
            resolve: "gatsby-remark-images",
            options: {
              maxWidth: 600,
            },
          },
          // Make anything else not supported by `gatsby-remark-images` (typically .gif) linked as a static asset
          {
            resolve: "gatsby-remark-copy-linked-files",
            options: {
              ignoreFileExtensions: ["png", "jpg", "jpeg"],
            },
          },
        ],
      },
    },
    "gatsby-transformer-sharp",
    "gatsby-plugin-sharp",
    // Pull CodePen data into GraphQL
    {
      resolve: "gatsby-source-rss-feed",
      options: {
        url: `https://codepen.io/MattCrouchUK/public/feed`,
        name: "CodePen",
      },
    },
    {
      resolve: "gatsby-plugin-manifest",
      options: {
        name: "Matt Crouch - Front-end Developer",
        short_name: "MattCrouch.net",
        start_url: "/",
        background_color: "#663399",
        theme_color: "#663399",
        display: "browser",
        icon: "src/images/gatsby-icon.png", // This path is relative to the root of the site. TODO: Source icon
      },
    },
    // this (optional) plugin enables Progressive Web App + Offline functionality
    // To learn more, visit: https://gatsby.dev/offline
    // `gatsby-plugin-offline`,
  ],
};
