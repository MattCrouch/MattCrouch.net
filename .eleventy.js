const dateFns = require("date-fns");

// 11ty configuration
module.exports = (config) => {
  // Format dates
  config.addFilter("date", (value) =>
    dateFns.format(new Date(value), "dd-MM-yyyy")
  );
  config.addFilter("prettyDate", (value) =>
    dateFns.format(new Date(value), "do MMMM yyyy")
  );

  // Pass through images for blog
  config.setTemplateFormats(["md", "njk", "gif", "jpg", "jpeg", "png"]);

  return {
    dir: {
      input: "src",
      output: "dist",
    },
  };
};
