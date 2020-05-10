import React from "react";

const CodePen = ({ image, link, title }) => {
  return (
    <article>
      <h3>{title}</h3>
      <a href={link} target="_blank" rel="nofollow noopener">
        <img src={image} alt={title} />
      </a>
    </article>
  );
};

export default CodePen;
