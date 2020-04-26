/**
 * Implement Gatsby's Node APIs in this file.
 *
 * See: https://www.gatsbyjs.org/docs/node-apis/
 */

// You can delete this file if you're not using it
const path = require("path")
const { createFilePath } = require(`gatsby-source-filesystem`)

exports.onCreateNode = ({ actions, node, getNode }) => {
  if (node.internal.type === "MarkdownRemark") {
    // Generate a path based on filename and publish date
    const { createNodeField } = actions
    const { date: postDate, slug: postSlug } = node.frontmatter
    const date = new Date(postDate)

    console.log(postDate, postSlug)

    // Create `year/month` prefix
    const prefix = `blog/${date.getFullYear()}/${(date.getMonth() + 1)
      .toString()
      .padStart(2, "0")}`

    // Use defined slug if one was supplied
    let title = postSlug

    if (!title) {
      // Pull post slug title from filename
      const generatedSlug = createFilePath({ node, getNode, basePath: "blog" })

      title = generatedSlug.match(/^\/([\d]{4}-[\d]{2}-[\d]{2})-{1}(.+)\/$/)[2]
    }

    const path = `/${prefix}/${title}`

    // Add slug field to query later
    createNodeField({
      node: node,
      name: "path",
      value: path,
    })
  }
}

exports.createPages = async ({ actions, graphql }) => {
  const { createPage } = actions
  const blogPostTemplate = path.resolve(`src/templates/blog-post.js`)

  const result = await graphql(`
    {
      allMarkdownRemark(
        sort: { order: DESC, fields: [frontmatter___date] }
        limit: 1000
      ) {
        edges {
          node {
            fields {
              path
            }
          }
        }
      }
    }
  `)
  if (result.errors) {
    reporter.panicOnBuild(`Error while running GraphQL query.`)
    return
  }

  result.data.allMarkdownRemark.edges.forEach(({ node }) => {
    createPage({
      path: node.fields.path,
      component: blogPostTemplate,
      context: {}, // additional data can be passed via context
    })
  })
}
