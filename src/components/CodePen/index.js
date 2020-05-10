import React from "react";
import PropTypes from "prop-types";

const CodePen = ({ image, link, title }) => {
  return (
    <article>
      <h3>{title}</h3>
      <a href={link} target="_blank" rel="noopener noreferrer">
        <img src={image} alt={title} />
      </a>
    </article>
  );
};

CodePen.propTypes = {
  image: PropTypes.string.isRequired,
  link: PropTypes.string.isRequired,
  title: PropTypes.string.isRequired,
};

export default CodePen;
