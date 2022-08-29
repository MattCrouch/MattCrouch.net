const dateFns = require("date-fns");

// 11ty configuration
module.exports = (config) => {
  // Format dates
  config.addFilter("date", (value) => {
    let date = "";

    try {
      date = dateFns.format(new Date(value), "dd-MM-yyyy");
    } catch {}

    return date;
  });
  config.addFilter("prettyDate", (value) => {
    let date = "";

    try {
      date = dateFns.format(new Date(value), "do MMMM yyyy");
    } catch {}

    return date;
  });

  config.addPassthroughCopy("src/styles/**/*.css");
  config.addPassthroughCopy("src/**/*.{gif,jpg,jpeg,png}");

  return {
    dir: {
      input: "src",
      output: "dist",
    },
  };
};
