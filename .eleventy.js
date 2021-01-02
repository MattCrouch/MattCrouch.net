// 11ty configuration
module.exports = (config) => {
  // Pass through images for blog
  config.setTemplateFormats(["md", "njk", "gif", "jpg", "jpeg", "png"]);

  return {
    dir: {
      input: "src",
      output: "dist",
    },
  };
};
