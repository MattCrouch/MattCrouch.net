import React from "react";
import { useStaticQuery, graphql } from "gatsby";

import CodePen from "../CodePen";

const CodePenFeed = () => {
  const data = useStaticQuery(graphql`
    query {
      allFeedCodePen(limit: 3) {
        edges {
          node {
            link
            title
          }
        }
      }
    }
  `);

  const pens = data.allFeedCodePen.edges.map((pen) => {
    const { title, link } = pen.node;

    const id = link.split("/").pop();

    return {
      id,
      image: `https://codepen.io/MattCrouchUK/pen/${id}/image/large.png`, // TODO: Get different sizes and display appropriately?
      link,
      title,
    };
  });

  return (
    <div>
      <h2>CodePen</h2>
      {pens.map((pen) => (
        <CodePen key={pen.id} {...pen} />
      ))}
    </div>
  );
};

export default CodePenFeed;
